import { useEffect, useState } from "react";
import { sb } from "./supabase";
import Login from "./Login";
import Scan from "./Scan";
import "./scan.css";

import { Icon } from "./Icon";
export default function App() {
  const [user, set] = useState(null);
  useEffect(() => {
    const sub = sb?.auth.onAuthStateChange((_, s) => set(s?.user || null));
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  return (
    <main>
      <header>
        <div className="mark">
          <Icon />
        </div>
        <div>
          <strong>SAU Mess</strong>
          <small>Special dinner · 30 Dec 2026</small>
        </div>
        {user && (
          <button
            className="quiet"
            onClick={() => sb.auth.signOut({ scope: "local" })}
          >
            Sign out
          </button>
        )}
      </header>
      {user ? <Scan key={user.id} /> : <Login />}
    </main>
  );
}
