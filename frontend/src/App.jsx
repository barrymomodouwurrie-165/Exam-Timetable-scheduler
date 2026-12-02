import { useCallback, useEffect, useState } from "react";
import {
  getCurrentSchool,
  setUnauthorizedHandler,
  signOut,
} from "./api/client.js";
import AuthScreen from "./components/AuthScreen.jsx";
import SettingsPage from "./pages/SettingsPage";

function App() {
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
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const handleSignedIn = useCallback((signedInSchool) => {
    setNotice("");
    setSchool(signedInSchool);
    setStatus("signedIn");
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut();
    setSchool(null);
    setStatus("signedOut");
  }, []);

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
    return <AuthScreen notice={notice} onSignedIn={handleSignedIn} />;
  }

  // Keyed by school so a different account always starts from fresh state.
  return (
    <SettingsPage key={school._id} school={school} onSignOut={handleSignOut} />
  );
}

export default App;
