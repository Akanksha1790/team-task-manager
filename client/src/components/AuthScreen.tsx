import { useState, type FormEvent } from "react";
import { ArrowRight, LockKeyhole, UserRound } from "lucide-react";
import { api } from "../lib/api";
import type { User } from "../types";

type AuthScreenProps = {
  onAuthenticated: (user: User) => void;
};

type Mode = "login" | "signup";

const initialForm = {
  name: "",
  email: "",
  password: ""
};

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<Mode>("login");
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const payload =
        mode === "signup"
          ? await api.signup(form)
          : await api.login({ email: form.email, password: form.password });
      onAuthenticated(payload.user);
      setForm(initialForm);
    } catch (submissionError) {
      setError(
        submissionError instanceof Error ? submissionError.message : "Unable to continue right now."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel auth-panel-primary">
        <div className="brand-badge">Task Harbor</div>
        <h1>Give your team a cleaner way to move work forward.</h1>
        <p>
          Create project rooms, assign ownership, and keep delivery pressure visible without turning
          the workspace into noise.
        </p>
        <div className="hero-metrics">
          <article>
            <span>Admin control</span>
            <strong>Project-level roles</strong>
          </article>
          <article>
            <span>Task rhythm</span>
            <strong>Overdue signals</strong>
          </article>
          <article>
            <span>Fast updates</span>
            <strong>Status in one click</strong>
          </article>
        </div>
      </section>

      <section className="auth-panel auth-panel-form">
        <div className="form-header">
          <div>
            <span className="eyebrow">{mode === "login" ? "Welcome back" : "Create account"}</span>
            <h2>{mode === "login" ? "Sign in to your workspace" : "Open a new workspace"}</h2>
          </div>
          <div className="mode-toggle">
            <button
              type="button"
              className={mode === "login" ? "is-active" : ""}
              onClick={() => setMode("login")}
            >
              Login
            </button>
            <button
              type="button"
              className={mode === "signup" ? "is-active" : ""}
              onClick={() => setMode("signup")}
            >
              Signup
            </button>
          </div>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <label>
              <span>Name</span>
              <div className="input-shell">
                <UserRound size={18} />
                <input
                  required
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Akanksha Chauhan"
                />
              </div>
            </label>
          )}

          <label>
            <span>Email</span>
            <div className="input-shell">
              <UserRound size={18} />
              <input
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                placeholder="you@company.com"
              />
            </div>
          </label>

          <label>
            <span>Password</span>
            <div className="input-shell">
              <LockKeyhole size={18} />
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(event) =>
                  setForm((current) => ({ ...current, password: event.target.value }))
                }
                placeholder="Minimum 6 characters"
              />
            </div>
          </label>

          {error ? <p className="form-error">{error}</p> : null}

          <button className="primary-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
            <ArrowRight size={18} />
          </button>
        </form>
      </section>
    </main>
  );
}
