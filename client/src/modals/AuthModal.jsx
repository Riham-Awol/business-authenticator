import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth, useUI } from "../state";
import BusinessRequestModal from "./BusinessRequestModal";

export default function AuthModal({ mode: initial = "signin" }) {
  const [mode, setMode] = useState(initial);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "user" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const { closeModal, openModal, toast } = useUI();
  const nav = useNavigate();

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const signup = mode === "signup";

  async function submit() {
    setErr(""); setBusy(true);
    try {
      if (signup) {
        const d = await api("/auth/signup", { method: "POST", body: form });
        login(d.token, d.user);
        if (d.needsAuthentication) { openModal(<BusinessRequestModal />, { sticky: true }); }
        else { closeModal(); toast(`Welcome to Terra, ${d.user.name.split(" ")[0]}`); }
      } else {
        const d = await api("/auth/verify", { method: "POST", body: { email: form.email, password: form.password } });
        login(d.token, d.user);
        if (d.user.role === "admin") { closeModal(); toast("Admin signed in"); nav("/admin"); }
        else if (d.needsAuthentication) { openModal(<BusinessRequestModal />, { sticky: true }); }
        else if (d.pendingAuthentication) { closeModal(); toast("Your verification is still under review"); }
        else { closeModal(); toast("Signed in"); }
      }
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  return (
    <>
      <div className="modal-head">
        <h2>{signup ? "Join Terra" : "Welcome back"}</h2>
        <button className="x" onClick={closeModal}>×</button>
      </div>
      <div className="modal-body">
        <div className="tabs">
          <button className={!signup ? "on" : ""} onClick={() => { setMode("signin"); setErr(""); }}>Sign in</button>
          <button className={signup ? "on" : ""} onClick={() => { setMode("signup"); setErr(""); }}>Create account</button>
        </div>

        {err && <div className="err">{err}</div>}

        {signup && (
          <>
            <label className="field"><span>Account type</span>
              <select value={form.role} onChange={set("role")}>
                <option value="user">User — browse & save</option>
                <option value="business">Business — list & get verified</option>
              </select>
            </label>
            <label className="field"><span>Name</span>
              <input value={form.name} onChange={set("name")} placeholder="Your name" />
            </label>
          </>
        )}
        <label className="field"><span>Email</span>
          <input type="email" value={form.email} onChange={set("email")} placeholder="you@email.com" />
        </label>
        <label className="field"><span>Password</span>
          <input type="password" value={form.password} onChange={set("password")}
            placeholder="••••••••" onKeyDown={(e) => e.key === "Enter" && submit()} />
        </label>

        <button className="btn pri block mt-s" disabled={busy} onClick={submit}>
          {busy ? "…" : signup ? "Create account" : "Continue"}
        </button>

        {!signup && (
          <div className="hint mt">Demo · admin@terra.local / admin123 · mara@studio.local / owner123</div>
        )}
        {signup && (
          <p className="tiny muted mt-s tc">Business accounts complete a quick verification step next.</p>
        )}
      </div>
    </>
  );
}
