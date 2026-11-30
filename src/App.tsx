import React, { Suspense, lazy, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  Navigate,
  useLocation,
} from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AppContextProvider } from "./context/AppContext";
import { LuxuryAlertProvider } from "./context/LuxuryAlertContext";
import NavBar from "./components/navbar/NavBar";
import Home from "./components/home/Home";
import Footer from "./components/footer/Footer";
import { EleanoreConcierge } from "./components/chat/EleanoreConcierge";
import { AuthService } from "./services/auth.service";

// Lazy-loaded Storefront & Client Subpages (Code Splitting for Fast Initial Load)
const Shop = lazy(() => import("./components/shop/Shop"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const CheckoutSuccess = lazy(() => import("./pages/CheckoutSuccess"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Brands = lazy(() => import("./pages/Brands"));
const BrandDetail = lazy(() => import("./pages/BrandDetail"));
const Login = lazy(() => import("./pages/Login"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));
const TermsPage = lazy(() => import("./pages/TermsPage"));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));

// Lazy-loaded Dedicated Portals
const Account = lazy(() => import("./pages/Account"));
const Admin = lazy(() => import("./pages/Admin"));

// ─── Global Scroll Restoration on Navigation ──────────────────────────────────
const ScrollToTop: React.FC = () => {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash]);

  // If navigating within the same path via footer/header link while scrolled down
  useEffect(() => {
    if (!hash && window.scrollY > 450) {
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    }
  }, [search, hash]);

  return null;
};

// ─── Luxury Route Transition Loader ───────────────────────────────────────────
const PageLoader: React.FC = () => (
  <div className="min-h-screen bg-[#070708] flex flex-col items-center justify-center gap-3 text-center px-4">
    <span className="font-serif text-lg tracking-[0.35em] text-brand-gold uppercase animate-pulse">
      Aurevilux
    </span>
    <div className="w-24 h-[1px] bg-gradient-to-r from-transparent via-brand-gold/60 to-transparent" />
  </div>
);

// ─── Route Guard ──────────────────────────────────────────────────────────────
const ProtectedRoute: React.FC<{
  allowedRoles?: string[];
  children: React.ReactNode;
}> = ({ allowedRoles, children }) => {
  const user = AuthService.getStoredUser();

  if (!user || !AuthService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const userRoles: string[] = user.roles || [];
    const hasRole = allowedRoles.some((r) => userRoles.includes(r));
    if (!hasRole) {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
};

// Standard Storefront Layout with Luxury Header and Footer
const StorefrontLayout = () => {
  return (
    <div className="min-h-screen bg-brand-black text-zinc-100 flex flex-col selection:bg-brand-burgundy selection:text-white">
      <NavBar />
      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      {/* Éléanore AI Concierge — Storefront Only (never rendered on /admin) */}
      <EleanoreConcierge />
    </div>
  );
};

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  "997178440277-12np226o5k54cvq6ie9ajvs5ql90e171.apps.googleusercontent.com";

function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <LuxuryAlertProvider>
        <AppContextProvider>
          <Router>
            <ScrollToTop />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Consumer Storefront Routes */}
                <Route element={<StorefrontLayout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/shop" element={<Shop />} />
                  <Route path="/product/:id" element={<ProductDetails />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route
                    path="/checkout"
                    element={
                      <ProtectedRoute>
                        <Checkout />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/checkout/success" element={<CheckoutSuccess />} />
                  <Route path="/wishlist" element={<Wishlist />} />
                  <Route path="/brands" element={<Brands />} />
                  <Route path="/brands/:id" element={<BrandDetail />} />
                  <Route path="/login" element={<Login />} />
                  <Route
                    path="/register"
                    element={<Login initialTab="register" />}
                  />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/unsubscribe" element={<Unsubscribe />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>

                {/* Dedicated Customer Dashboard Portal */}
                <Route
                  path="/account"
                  element={
                    <ProtectedRoute>
                      <Account />
                    </ProtectedRoute>
                  }
                />

                {/* Dedicated Admin Portal (SUPERADMIN, ADMIN, STAFF only) */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute
                      allowedRoles={["SUPERADMIN", "ADMIN", "STAFF"]}
                    >
                      <Admin />
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </Suspense>
          </Router>
        </AppContextProvider>
      </LuxuryAlertProvider>
    </GoogleOAuthProvider>
  );
}

export default App;
