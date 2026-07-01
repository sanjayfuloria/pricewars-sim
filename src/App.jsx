import { useEffect, useState } from "react";
import { watchAuth, watchRole } from "./gameEngine.js";
import SignIn from "./SignIn.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import TeamDashboard from "./TeamDashboard.jsx";

function LoadingScreen({ msg }) {
  return (
    <div className="min-h-screen bg-ink flex items-center justify-center flex-col gap-4">
      <span className="text-paper/30 font-mono text-sm">Loading PriceWars...</span>
      <span className="text-amber font-mono text-xs">{msg}</span>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [role, setRole] = useState(null);
  const [roleChecked, setRoleChecked] = useState(false);
  const [debugMsg, setDebugMsg] = useState("Waiting for auth...");

  useEffect(() => {
    console.log("App mounted");
    return watchAuth((u) => {
      console.log("Auth state:", u ? u.email : "null");
      setDebugMsg(u ? "Auth OK: " + u.email + " - fetching role..." : "Not signed in");
      setUser(u);
    });
  }, []);

  useEffect(() => {
    if (user === undefined) return;
    if (!user) { setRole(null); setRoleChecked(false); return; }
    setRoleChecked(false);
    console.log("Fetching role for uid:", user.uid);
    return watchRole(user.uid, (r) => {
      console.log("Role received:", JSON.stringify(r));
      setDebugMsg(r ? "Role: " + r.role : "No role document found!");
      setRole(r);
      setRoleChecked(true);
    });
  }, [user]);

  if (user === undefined) return <LoadingScreen msg={debugMsg} />;
  if (!user) return <SignIn />;
  if (!roleChecked) return <LoadingScreen msg={debugMsg} />;
  if (role?.role === "admin") return <AdminDashboard user={user} />;
  if (role?.role === "team") return <TeamDashboard user={user} role={role} />;

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-6 text-center">
      <div className="max-w-sm">
        <p className="text-paper/70 text-sm mb-4">
          Signed in as <span className="text-paper">{user.email}</span> but no role found.
        </p>
        <button onClick={() => window.location.reload()}
          className="text-xs text-paper/40 hover:text-paper/70 underline">Reload</button>
      </div>
    </div>
  );
}
