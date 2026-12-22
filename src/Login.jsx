import { useState } from "react";
import { sb } from "./supabase";
export default function Login() {
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  async function login(e) {
    e.preventDefault();
    wait(true);
    fail("");
    const fields = new FormData(e.currentTarget);
    try {
      const { error } = await sb.auth.signInWithPassword({
        email: fields.get("email").trim(),
        password: fields.get("password"),
      });
      if (error) fail("Check your email and password.");
    } catch {
      fail("Connection failed. Try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="login">
      <span className="tag">COUNTER ACCESS</span>
      <h1>Dinner scanner</h1>
      <p>Sign in with your mess operator account.</p>
      <form onSubmit={login}>
        <label>
          Email address
          <input
            type="email"
            name="email"
            required
            autoComplete="username"
            placeholder="you@saumess.in"
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
          />
        </label>
        <button disabled={busy || !sb}>
          {busy ? "Signing in…" : "Sign in →"}
        </button>
        <p role="alert">{sb ? error : "Scanner configuration is missing."}</p>
      </form>
    </section>
  );
}
