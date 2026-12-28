import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { useEffect, useLayoutEffect } from "react";
import { toast } from "sonner";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { loginErrorMessage } from "./const";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Admin from "./pages/Admin";
import Portal from "./pages/Portal";
import { ForgotPassword, Login, Signup } from "./pages/Auth";
import Apply from "./pages/Apply";
import Password from "./pages/Password";
import PartsRequest from "./pages/PartsRequest";
import PartThread from "./pages/PartThread";
import Shop from "./pages/Shop";
import Cart from "./pages/Cart";
import ProductDetails from "./pages/ProductDetails";
import type { ProductCategory } from "@/lib/financingEngine";

function RouteLanding({ section, category }: { section?: string; category?: "all" | ProductCategory }) {
  useLayoutEffect(() => {
    if (!section) return;
    const target = document.getElementById(section);
    target?.scrollIntoView({ block: "start" });
  }, [section]);
  return <Home initialCategory={category} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/"><Home /></Route>
      <Route path="/shop"><Shop /></Route>
      <Route path="/cart"><Cart /></Route>
      <Route path="/product/:slug"><ProductDetails /></Route>
      <Route path="/bikes"><RouteLanding section="catalog" category="ebike" /></Route>
      <Route path="/catalog"><RouteLanding section="catalog" /></Route>
      <Route path="/laptops"><RouteLanding section="catalog" category="laptop" /></Route>
      <Route path="/iphones"><RouteLanding section="catalog" category="iphone" /></Route>
      <Route path="/galaxy"><RouteLanding section="catalog" category="galaxy" /></Route>
      <Route path="/playstations"><RouteLanding section="catalog" category="playstation" /></Route>
      <Route path="/parts-request"><PartsRequest /></Route>
      <Route path="/portal/parts/:id"><PartThread /></Route>
      <Route path="/financing"><RouteLanding section="plan-builder" /></Route>
      <Route path="/delivery"><RouteLanding section="trust" /></Route>
      <Route path="/trust"><RouteLanding section="trust" /></Route>
      <Route path="/apply"><Apply /></Route>
      <Route path="/signup"><Signup /></Route>
      <Route path="/login"><Login /></Route>
      <Route path="/forgot-password"><ForgotPassword /></Route>
      <Route path="/account/password"><Password /></Route>
      <Route path="/admin"><Admin /></Route>
      <Route path="/portal"><Portal /></Route>
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  useEffect(() => {
    const message = loginErrorMessage();
    if (message) toast.error(message);
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
