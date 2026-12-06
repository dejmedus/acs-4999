import { useState } from "react";
import { useApolloClient, useMutation, useQuery } from "@apollo/client/react";
import { LOGIN, REGISTER, ME } from "../queries";

export default function Auth({ onSessionChange }) {
  const client = useApolloClient();
  const { data, loading, error: meError } = useQuery(ME);
  const [registering, setRegistering] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [login] = useMutation(LOGIN);
  const [register] = useMutation(REGISTER);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await (registering ? register : login)({
        variables: { email, password }
      });
      const payload = registering ? result.data.register : result.data.login;
      localStorage.setItem("token", payload.token);
      setPassword("");
      setExpanded(false);
      onSessionChange();
      await client.resetStore();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setError("");
    localStorage.removeItem("token");
    onSessionChange();
    try {
      await client.resetStore();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="status">Checking login...</p>;

  return (
    <section className="auth-panel" aria-label="Account">
      {data?.me ? (
        <p className="auth-links">
          <span>{data.me.email}</span>
          <button className="auth-link" disabled={busy} onClick={handleLogout}>Log out</button>
        </p>
      ) : (
        <>
        <nav className="auth-links" aria-label="Account options">
          <button className="auth-link" type="button" disabled={busy}
            aria-expanded={expanded && registering}
            onClick={() => { setRegistering(true); setExpanded(true); setError(""); }}>
            Create account
          </button>
          <button className="auth-link" type="button" disabled={busy}
            aria-expanded={expanded && !registering}
            onClick={() => { setRegistering(false); setExpanded(true); setError(""); }}>
            Log in
          </button>
        </nav>
        {expanded && <form className="auth-form" onSubmit={handleSubmit}>
          <h2>{registering ? "Create account" : "Log in"}</h2>
          <label>
            Email{" "}
            <input type="email" autoComplete="username" required
              value={email} onChange={e => setEmail(e.target.value)} />
          </label>{" "}
          <label>
            Password{" "}
            <input type="password" required minLength={registering ? 8 : undefined}
              autoComplete={registering ? "new-password" : "current-password"}
              value={password} onChange={e => setPassword(e.target.value)} />
          </label>{" "}
          <button className="auth-submit" disabled={busy}>
            {busy ? "Please wait..." : registering ? "Register" : "Log in"}
          </button>{" "}
          <button className="auth-link" type="button" disabled={busy} onClick={() => setExpanded(false)}>
            Cancel
          </button>
        </form>}
        </>
      )}
      {(error || meError) && <p role="alert">{error || meError.message}</p>}
    </section>
  );
}
