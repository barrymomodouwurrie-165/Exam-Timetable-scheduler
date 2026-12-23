import { useCallback, useEffect, useState } from "react";
import {
  getCurrentSchool,
  setAccessDeniedHandler,
  setUnauthorizedHandler,
  signOut,
} from "./api/client.js";
import AccessScreen from "./components/AccessScreen.jsx";
import AuthScreen from "./components/AuthScreen.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import SettingsPage from "./pages/SettingsPage";

// Signed-out screens live in the URL hash ("", "#signin", "#register") so the
// browser's Back button works without any server rewrite rules.
const readView = () => window.location.hash.replace(/^#\/?/, "");

function useHashView() {
  const [view, setView] = useState(readView);

  useEffect(() => {
    const sync = () => setView(readView());
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  const navigate = useCallback((nextView, { replace = false } = {}) => {
    const url = `${window.location.pathname}${window.location.search}${
      nextView ? `#${nextView}` : ""
    }`;
    window.history[replace ? "replaceState" : "pushState"](null, "", url);
    setView(nextView);
    window.scrollTo(0, 0);
  }, []);

  return [view, navigate];
}

function SchoolApp({ view, navigate }) {
  const [school, setSchool] = useState(null);
  const [status, setStatus] = useState("loading");
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getCurrentSchool()
      .then((currentSchool) => {
        if (!active) return;
        setSchool(currentSchool);
        setStatus(currentSchool ? "signedIn" : "signedOut");
      })
      .catch((error) => {
        if (active) setLoadError(error.message);
      });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSchool(null);
      setStatus("signedOut");
      setNotice("Your session has ended. Sign in again to continue.");
      navigate("signin", { replace: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate]);

  useEffect(() => {
    setAccessDeniedHandler(({ accessState, message }) => {
      setSchool((current) =>
        current ? { ...current, accessState, accessMessage: message } : current,
      );
    });
    return () => setAccessDeniedHandler(null);
  }, []);

  const handleSignedIn = useCallback(
    (signedInSchool) => {
      setNotice("");
      setSchool(signedInSchool);
      setStatus("signedIn");
      navigate("", { replace: true });
    },
    [navigate],
  );

  const handleSignOut = useCallback(async () => {
    await signOut();
    setSchool(null);
    setStatus("signedOut");
    navigate("signin", { replace: true });
  }, [navigate]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-light-background px-4 font-body text-body-md text-light-on-surface-variant">
        {loadError ? (
          <p role="alert">
            {loadError}{" "}
            <button
              type="button"
              className="font-label text-light-primary underline"
              onClick={() => {
                setLoadError("");
                setLoadAttempt((attempt) => attempt + 1);
              }}
            >
              Retry
            </button>
          </p>
        ) : (
          <p role="status">Loading…</p>
        )}
      </div>
    );
  }

  if (status === "signedOut") {
    if (view !== "signin" && view !== "register") {
      return (
        <LandingPage
          onSignIn={() => navigate("signin")}
          onRegister={() => navigate("register")}
        />
      );
    }
    return (
      <AuthScreen
        mode={view === "register" ? "register" : "signIn"}
        onModeChange={(mode) =>
          navigate(mode === "register" ? "register" : "signin", {
            replace: true,
          })
        }
        onBack={() => navigate("")}
        notice={notice}
        onSignedIn={handleSignedIn}
      />
    );
  }

  if (school.accessState !== "active") {
    return (
      <AccessScreen
        school={school}
        onSchoolChange={setSchool}
        onSignOut={handleSignOut}
      />
    );
  }

  // Keyed by school so a different account always starts from fresh state.
  return (
    <SettingsPage key={school._id} school={school} onSignOut={handleSignOut} />
  );
}

function App() {
  const [view, navigate] = useHashView();

  if (view === "admin") {
    return <AdminPage onExit={() => navigate("")} />;
  }
  return <SchoolApp view={view} navigate={navigate} />;
}

export default App;
