import Brand from "../components/common/Brand.jsx";
import Icon from "../components/common/Icon.jsx";
import Avatar from "../components/common/Avatar.jsx";
import Button from "../components/common/Button.jsx";
import { useState } from "react";
import { api, send } from "../services/api.js";
export default function Login({ onLogin }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await api(
        "/auth/login",
        send("POST", { email, password }),
      );
      sessionStorage.setItem("worklane_token", result.token);
      onLogin(result.user);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login">
      <div className="login-story">
        <Brand />
        <div>
          <span className="eyebrow">GREAT WORK STARTS HERE</span>
          <h1>
            Good people.
            <br />
            Clear goals.
            <br />
            <em>Better together.</em>
          </h1>
          <p>
            A little less managing.
            <br />A lot more moving forward.
          </p>
          <div className="login-art">
            <div className="art-orbit" />
            <div className="art-card">
              <span className="stat-icon green">
                <Icon name="checkCircle" />
              </span>
              <div>
                <strong>Making progress, together.</strong>
                <p>Your team’s next chapter starts here.</p>
              </div>
            </div>
            <div className="art-avatars">
              {[
                "Olivia Rhye",
                "Phoenix Baker",
                "Lana Steiner",
                "Demi Wilkinson",
              ].map((n, i) => (
                <Avatar key={n} name={n} id={i} />
              ))}
              <span>One team. Endless possibilities.</span>
            </div>
          </div>
        </div>
        <small>
          © {new Date().getFullYear()} Worklane. Made for better work.
        </small>
      </div>
      <div className="login-form-wrap">
        <form className="login-form" onSubmit={submit}>
          <span className="login-wave">
            <Icon name="sun" size={30} />
          </span>
          <h2>Welcome back</h2>
          <p>Sign in to your workspace. Let’s get things moving.</p>
          {error && (
            <div role="alert" className="error-box">
              {error}
            </div>
          )}
          <label>
            Email address
            <input
              type="email"
              autoComplete="username"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={190}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              maxLength={128}
            />
          </label>
          <Button type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in to Worklane"}
            <Icon name="arrow" size={18} />
          </Button>
          <div className="secure-note">
            <Icon name="shield" size={16} /> A secure space for your team to do
            great work.
          </div>
          {import.meta.env.VITE_DEMO_MODE === "true" && (
            <div className="demo-access">
              <strong>Explore the local demo</strong>
              <p>Choose an account, then click sign in.</p>
              <div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setEmail("admin@worklane.co");
                    setPassword("WorklaneDemo!2026");
                  }}
                >
                  Admin account
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setEmail("olivia@worklane.co");
                    setPassword("WorklaneDemo!2026");
                  }}
                >
                  Employee account
                </Button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
