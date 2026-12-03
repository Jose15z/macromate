import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import AppShell from "./components/AppShell";
import Loading from "./components/Loading";
import { FeedbackProvider } from "./components/ui/Feedback";
import { I18nProvider, useT } from "./i18n";
import AddFood from "./pages/AddFood";
import Dashboard from "./pages/Dashboard";
import Diary from "./pages/Diary";
import Forgot from "./pages/Forgot";
import Login from "./pages/Login";
import ManualFood from "./pages/ManualFood";
import Nutrition from "./pages/Nutrition";
import Photo from "./pages/Photo";
import Product from "./pages/Product";
import Recipes from "./pages/Recipes";
import Register from "./pages/Register";
import Reset from "./pages/Reset";
import Settings from "./pages/Settings";
import Trends from "./pages/Trends";
import { ThemeProvider } from "./theme";

// the barcode-scanning library is heavy — load it only when scanning
const Scan = lazy(() => import("./pages/Scan"));

function SkipLink() {
  const { t } = useT();
  return (
    <a href="#main" className="skip-link">
      {t("nav.skip")}
    </a>
  );
}

/* Signed-in area: auth gate + sidebar / tab bar shell. */
function ProtectedShell() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

/* Signed-out pages bounce signed-in users to the dashboard. */
function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <FeedbackProvider>
          <AuthProvider>
            <BrowserRouter>
              <SkipLink />
              <Routes>
                <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
                <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
                <Route path="/forgot" element={<Forgot />} />
                <Route path="/reset" element={<Reset />} />

                <Route element={<ProtectedShell />}>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/diary" element={<Diary />} />
                  <Route path="/nutrition" element={<Nutrition />} />
                  <Route path="/add" element={<AddFood />} />
                  <Route path="/trends" element={<Trends />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/recipes" element={<Recipes />} />
                  <Route
                    path="/scan"
                    element={
                      <Suspense fallback={<Loading />}>
                        <Scan />
                      </Suspense>
                    }
                  />
                  <Route path="/product/:barcode" element={<Product />} />
                  <Route path="/manual" element={<ManualFood />} />
                  <Route path="/photo" element={<Photo />} />
                  <Route path="/goals" element={<Navigate to="/settings#targets" replace />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </FeedbackProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
