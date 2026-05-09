import { useEffect, useState } from "react";
import { api } from "./lib/api";
import { AuthScreen } from "./components/AuthScreen";
import { Workspace } from "./components/Workspace";
import type { User } from "./types";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    async function verifySession() {
      try {
        const payload = await api.me();
        setUser(payload.user);
      } catch {
        setUser(null);
      } finally {
        setIsCheckingSession(false);
      }
    }

    void verifySession();
  }, []);

  if (isCheckingSession) {
    return <div className="loading-screen">Checking session...</div>;
  }

  if (!user) {
    return <AuthScreen onAuthenticated={setUser} />;
  }

  return <Workspace user={user} onLogout={() => setUser(null)} />;
}

