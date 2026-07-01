import { useState } from "react";
import { signInUser, signUpAdmin } from "./gameEngine.js";
import { Logo, Field, TextInput, PrimaryButton } from "./ui.jsx";

export default function SignIn() {
  const [mode, setMode] = useState("signin"); // signin | adminSignup
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      await signInUser(email.trim(), password);
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally { setBusy(false); }
  };

  const handleAdminSignup = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      await signUpAdmin(email.trim(), password, name.trim(), code.trim());
    } catch (err) {
      setError(err.message || friendlyAuthError(err));
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-6">
      <div className="w-full max-w-sm reveal">
        <div className="mb-10 flex justify-center"><Logo /></div>

        {mode === "signin" ? (
          <form onSubmit={handleSignIn} className="space-y-4">
            <h1 className="font-display text-2xl text-paper text-center mb-1">Sign in</h1>
            <p className="text-paper/50 text-sm text-center mb-6">
              Teams: use the email and password your instructor gave you.
            </p>
            <Field label="Email">
              <TextInput type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Password">
              <TextInput type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            {error && <p className="text-crimson text-sm">{error}</p>}
            <PrimaryButton type="submit" disabled={busy} className="w-full">
              {busy ? "Signing in…" : "Sign in"}
            </PrimaryButton>
            <button type="button" onClick={() => { setMode("adminSignup"); setError(""); }}
              className="block w-full text-center text-xs text-paper/40 hover:text-paper/70 transition-colors mt-4">
              Instructor / admin? Create the admin account →
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminSignup} className="space-y-4">
            <h1 className="font-display text-2xl text-paper text-center mb-1">Create admin account</h1>
            <p className="text-paper/50 text-sm text-center mb-6">
              One-time setup for the instructor/moderator running this session.
            </p>
            <Field label="Your name">
              <TextInput required value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Email">
              <TextInput type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Password">
              <TextInput type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Field label="Admin invite code">
              <TextInput required value={code} onChange={(e) => setCode(e.target.value)} />
            </Field>
            {error && <p className="text-crimson text-sm">{error}</p>}
            <PrimaryButton type="submit" disabled={busy} className="w-full">
              {busy ? "Creating…" : "Create admin account"}
            </PrimaryButton>
            <button type="button" onClick={() => { setMode("signin"); setError(""); }}
              className="block w-full text-center text-xs text-paper/40 hover:text-paper/70 transition-colors mt-4">
              ← Back to sign in
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function friendlyAuthError(err) {
  const code = err?.code || "";
  if (code.includes("user-not-found") || code.includes("wrong-password") || code.includes("invalid-credential")) {
    return "Email or password is incorrect.";
  }
  if (code.includes("email-already-in-use")) return "An account with that email already exists.";
  if (code.includes("weak-password")) return "Password should be at least 6 characters.";
  if (code.includes("invalid-email")) return "That doesn't look like a valid email address.";
  if (code.includes("network")) return "Network error — check your connection and try again.";
  return "Something went wrong. Please try again.";
}
