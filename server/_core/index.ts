import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { allowAuthAttempt, normalizeKenyanPhone, supabaseAdmin } from "./supabase";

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
