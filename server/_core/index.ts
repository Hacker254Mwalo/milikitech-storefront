import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { isIP } from "node:net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { allowAuthAttempt, normalizeKenyanPhone, supabaseAdmin } from "./supabase";

function requestIp(req: express.Request): string | null {
  const forwarded = req.headers["x-forwarded-for"];
  const candidate = typeof forwarded === "string" ? forwarded.split(",")[0].trim() : req.ip;
  if (!candidate) return null;
  const normalized = candidate.replace(/^::ffff:/, "");
  return isIP(normalized) ? normalized : null;
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    if (process.env.NODE_ENV === "production") {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    next();
  });
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.post("/api/auth/phone-login", async (req, res) => {
    const phone = normalizeKenyanPhone(typeof req.body?.phone === "string" ? req.body.phone : "");
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const key = `${req.ip ?? "unknown"}:${phone ?? String(req.body?.phone ?? "").slice(0, 80)}`;
    if (!allowAuthAttempt(key) || !phone || !password || !supabaseAdmin) {
      return res.status(401).json({ error: "Invalid login credentials" });
    }
    try {
      const { data: profile } = await supabaseAdmin.from("profiles").select("id").eq("phone_e164", phone).maybeSingle();
      if (!profile?.id) return res.status(401).json({ error: "Invalid login credentials" });
      const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(profile.id);
      const email = authUser.user?.email;
      if (!email) return res.status(401).json({ error: "Invalid login credentials" });
      const { data, error } = await supabaseAdmin.auth.signInWithPassword({ email, password });
      if (error || !data.session) return res.status(401).json({ error: "Invalid login credentials" });
      return res.json({ session: data.session });
    } catch {
      return res.status(401).json({ error: "Invalid login credentials" });
    }
  });
  app.post("/api/checkout", async (req, res) => {
    if (!supabaseAdmin) return res.status(503).json({ error: "Checkout is not configured on this deployment." });
    const authorization = req.headers.authorization;
    const accessToken = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!accessToken) return res.status(401).json({ error: "Sign in before checkout." });
    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(accessToken);
    if (authError || !authData.user) return res.status(401).json({ error: "Your session expired. Sign in again." });
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const deliveryCounty = typeof req.body?.delivery_county === "string" ? req.body.delivery_county.trim() : "";
    const deliveryHub = typeof req.body?.delivery_hub === "string" ? req.body.delivery_hub.trim() : "";
    const deliveryCarrier = req.body?.delivery_carrier === "g4s" || req.body?.delivery_carrier === "fargo" ? req.body.delivery_carrier : "";
    const deliveryAddress = typeof req.body?.delivery_address === "string" ? req.body.delivery_address.trim().slice(0, 500) : null;
    if (!rawItems.length || rawItems.length > 20 || !deliveryCounty || !deliveryHub || !deliveryCarrier) return res.status(400).json({ error: "Complete your cart and delivery selection." });
    const requested = rawItems.map((item: unknown) => ({ id: typeof (item as { product_id?: unknown })?.product_id === "string" ? (item as { product_id: string }).product_id : "", quantity: Number((item as { quantity?: unknown })?.quantity) })).filter((item: { id: string; quantity: number }) => item.id && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 20);
    if (requested.length !== rawItems.length || new Set(requested.map((item: { id: string }) => item.id)).size !== requested.length) return res.status(400).json({ error: "Invalid cart items." });
    const productIds = requested.map((item: { id: string }) => item.id);
    const { data: products, error: productError } = await supabaseAdmin.from("products").select("id,slug,name,cash_price_kes,stock_status,stock_quantity,active").in("id", productIds);
    if (productError || !products || products.length !== productIds.length) return res.status(400).json({ error: "One or more products are no longer available." });
    const productMap = new Map(products.map((product) => [product.id, product]));
    let lineItems: Array<{ product_id: string; product_slug: string; product_name: string; unit_price_kes: number; quantity: number }>;
    try {
      lineItems = requested.map((item: { id: string; quantity: number }) => {
        const product = productMap.get(item.id)!;
        if (!product.active || product.stock_status === "out_of_stock") throw new Error(`${product.name} is currently unavailable.`);
        if (product.stock_status === "ready_to_dispatch" && product.stock_quantity < item.quantity) throw new Error(`${product.name} has only ${product.stock_quantity} available.`);
        return { product_id: product.id, product_slug: product.slug, product_name: product.name, unit_price_kes: product.cash_price_kes, quantity: item.quantity };
      });
    } catch (error) {
      return res.status(400).json({ error: error instanceof Error ? error.message : "One or more products are unavailable." });
    }
    const subtotal = lineItems.reduce((total, item) => total + item.unit_price_kes * item.quantity, 0);
    const { data: hub, error: hubError } = await supabaseAdmin.from("delivery_hubs").select("county,pickup_town,available_carrier,active").eq("county", deliveryCounty).eq("pickup_town", deliveryHub).eq("active", true).maybeSingle();
    if (hubError || !hub || (hub.available_carrier !== "both" && hub.available_carrier !== deliveryCarrier)) return res.status(400).json({ error: "That carrier is not available at the selected pickup hub." });
    const { data: order, error: orderError } = await supabaseAdmin.from("orders").insert({ user_id: authData.user.id, subtotal_kes: subtotal, delivery_county: deliveryCounty, delivery_hub: deliveryHub, delivery_carrier: deliveryCarrier, delivery_address: deliveryAddress, client_ip: requestIp(req), user_agent: String(req.headers["user-agent"] ?? "").slice(0, 500) || null }).select("id").single();
    if (orderError || !order) return res.status(500).json({ error: "The order could not be created." });
    const { error: itemError } = await supabaseAdmin.from("order_items").insert(lineItems.map((item) => ({ ...item, order_id: order.id })));
    if (itemError) {
      await supabaseAdmin.from("orders").delete().eq("id", order.id);
      return res.status(500).json({ error: "The order items could not be saved." });
    }
    return res.status(201).json({ order_id: order.id, order_ref: `MT-ORD-${order.id.slice(0, 8).toUpperCase()}`, subtotal_kes: subtotal, payment_status: "unpaid" });
  });
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => console.log(`Server listening on port ${port}`));
}

startServer().catch(error => { console.error(error); process.exit(1); });
