import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import AppShell from "./components/AppShell";
import Loading from "./components/Loading";
import ErrorBoundary from "./components/ErrorBoundary";
import { FeedbackProvider } from "./components/ui/Feedback";
import { GameProvider, useGame } from "./game/GameContext";
import Camp from "./game/pages/Camp";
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
const Insights = lazy(() => import("./pages/Insights"));
const Scan = lazy(() => import("./pages/Scan"));

// game screens beyond the camp load on demand
const GAME_PAGES = {
  "/collection": lazy(() => import("./game/pages/Collection")),
  "/collection/:id": lazy(() => import("./game/pages/CreaturePage")),
  "/week": lazy(() => import("./game/pages/Week")),
  "/album": lazy(() => import("./game/pages/Album")),
  "/team": lazy(() => import("./game/pages/Team")),
  "/kitchen": lazy(() => import("./game/pages/Kitchen")),
  "/shop": lazy(() => import("./game/pages/Shop")),
  "/decorate": lazy(() => import("./game/pages/Decorate")),
  "/quests": lazy(() => import("./game/pages/Quests")),
  "/travel": lazy(() => import("./game/pages/Travel")),
  "/games": lazy(() => import("./game/pages/Games")),
  "/profile": lazy(() => import("./game/pages/Profile")),
  "/learn": lazy(() => import("./game/pages/Learn")),
};
const Menu = lazy(() => import("./game/pages/Menu"));

/* The camp is home; people who turned the game off get the plain dashboard. */
function Home() {
  return useGame().enabled ? <Camp /> : <Dashboard />;
}

/* Game screens need a camp: without one, go home (onboarding or dashboard). */
function NeedsCamp() {
  const { enabled, state } = useGame();
  if (!enabled || (state && !state.started)) return <Navigate to="/" replace />;
  return <Outlet />;
}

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
    <GameProvider>
      <AppShell>
        <ErrorBoundary key={location.pathname}>
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </AppShell>
    </GameProvider>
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
                  <Route path="/" element={<Home />} />
                  <Route path="/today" element={<Dashboard />} />
                  <Route path="/menu" element={<Menu />} />
                  <Route element={<NeedsCamp />}>
                    {Object.entries(GAME_PAGES).map(([path, Page]) => (
                      <Route key={path} path={path} element={<Page />} />
                    ))}
                  </Route>
                  <Route path="/diary" element={<Diary />} />
                  <Route path="/nutrition" element={<Nutrition />} />
                  <Route path="/add" element={<AddFood />} />
                  <Route path="/trends" element={<Trends />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/insights" element={<Insights />} />
                  <Route path="/recipes" element={<Recipes />} />
                  <Route
                    path="/scan"
                    element={<Scan />}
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
