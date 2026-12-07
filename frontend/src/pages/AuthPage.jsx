import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "", email: "", password: "", role: "CUSTOMER",
    category: "REGULAR", adminKey: ""
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
      const destination = form.role === "ADMIN" && isRegister ? "/admin" :
        (isRegister ? "/customer" : null);
      if (destination) navigate(destination);
      else {
        // Login role is taken from the authenticated server response.
        window.location.href = "/";
      }
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally { setBusy(false); }
  }

  return <div className="auth-wrap">
    <form className="panel auth-panel" onSubmit={submit}>
      <p className="eyebrow">DEALWISE · FSD-49</p>
      <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
      <p className="muted">{isRegister ? "Register to access the discount platform." : "Sign in to continue."}</p>
      {error && <div className="alert error">{error}</div>}
      {isRegister && <>
        <label>Full name<input name="name" value={form.name} onChange={change} required /></label>
      </>}
      <label>Email<input name="email" type="email" value={form.email} onChange={change} required /></label>
      <label>Password<input name="password" type="password" minLength="8" value={form.password} onChange={change} required /></label>
      {isRegister && <>
        <label>Account role<select name="role" value={form.role} onChange={change}>
          <option value="CUSTOMER">Customer</option><option value="ADMIN">Admin</option>
        </select></label>
        {form.role === "CUSTOMER" ?
          <label>Customer category<select name="category" value={form.category} onChange={change}>
            {["REGULAR", "SILVER", "GOLD", "PLATINUM"].map(x => <option key={x}>{x}</option>)}
          </select></label> :
          <label>Admin registration key<input name="adminKey" type="password" value={form.adminKey} onChange={change} required /></label>}
      </>}
      <button className="button full" disabled={busy}>{busy ? "Please wait..." : isRegister ? "Create account" : "Login"}</button>
      <p className="muted center">{isRegister ? "Already registered?" : "New here?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Login" : "Create an account"}</Link></p>
    </form>
  </div>;
}
