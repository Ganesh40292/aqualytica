import { useState, useEffect, lazy, Suspense } from "react";
import { Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import Layout from "./components/layout/Layout";
import InitialLoader from "./components/common/InitialLoader";
import AuthPage from "./pages/Auth/AuthPage";

const Dashboard = lazy(() => import("./pages/Dashboard/Dashboard"));
const BisStandards = lazy(() => import("./pages/BisStandards/BisStandards"));
const Prediction = lazy(() => import("./pages/Prediction/Prediction"));
const Telemetry = lazy(() => import("./pages/Telemetry/Telemetry"));
const History = lazy(() => import("./pages/History/History"));
const Analytics = lazy(() => import("./pages/Analytics/Analytics"));
const Errors = lazy(() => import("./pages/Errors/Errors"));
const About = lazy(() => import("./pages/About/About"));
const Profile = lazy(() => import("./pages/Profile/Profile"));
const Settings = lazy(() => import("./pages/Settings/Settings"));
const Handbook = lazy(() => import("./pages/Handbook/Handbook"));
const NotFound = lazy(() => import("./pages/NotFound/NotFound"));

const RouteFallback = () => (
  <div className="flex items-center justify-center min-h-[40vh] text-xs font-mono uppercase tracking-widest text-slate-400">
    Loading module...
  </div>
);

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [initializing, setInitializing] = useState(() => {
    return sessionStorage.getItem("wqms-intro-seen") !== "true";
  });
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem("wqms-logged-in") === "true";
  });

  const handleIntroComplete = () => {
    sessionStorage.setItem("wqms-intro-seen", "true");
    setInitializing(false);
  };

  useEffect(() => {
    if (!initializing && isLoggedIn && (location.pathname === "/login" || location.pathname === "/auth")) {
      navigate("/");
    }
  }, [initializing, isLoggedIn, location.pathname, navigate]);

  const handleLoginSuccess = (userData) => {
    setIsLoggedIn(true);
    localStorage.setItem("wqms-logged-in", "true");
    if (userData) {
      localStorage.setItem("wqms-username", userData.username || userData.fullName || "Analyst");
      localStorage.setItem("wqms-email", userData.email || "");
      if (userData.authProvider) {
        localStorage.setItem("wqms-auth-provider", userData.authProvider);
      } else {
        localStorage.removeItem("wqms-auth-provider");
      }
    }
    navigate("/");
  };

  return (
    <>
      {/* Initial Boot Loader */}
      <AnimatePresence mode="wait">
        {initializing && (
          <InitialLoader
            key="boot-loader"
            isLoggedIn={isLoggedIn}
            onComplete={handleIntroComplete}
          />
        )}
      </AnimatePresence>

      {/* Main App Routes */}
      {!initializing && (
        <Routes location={location} key={location.pathname}>
          <Route path="/login" element={<AuthPage onComplete={handleLoginSuccess} />} />
          <Route path="/auth" element={<AuthPage onComplete={handleLoginSuccess} />} />
          {isLoggedIn ? (
            <Route
              path="/*"
              element={
                <Layout>
                  <Suspense fallback={<RouteFallback />}>
                    <AnimatePresence mode="wait">
                      <Routes location={location} key={location.pathname}>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/bis-standards" element={<BisStandards />} />
                        <Route path="/prediction" element={<Prediction />} />
                        <Route path="/telemetry" element={<Telemetry />} />
                        <Route path="/history" element={<History />} />
                        <Route path="/analytics" element={<Analytics />} />
                        <Route path="/errors" element={<Errors />} />
                        <Route path="/about" element={<About />} />
                        <Route path="/profile" element={<Profile />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="/handbook" element={<Handbook />} />
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </AnimatePresence>
                  </Suspense>
                </Layout>
              }
            />
          ) : (
            <Route path="*" element={<AuthPage onComplete={handleLoginSuccess} />} />
          )}
        </Routes>
      )}
    </>
  );
}

export default App;