import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const leave = () => { logout(); navigate("/login"); };
  return <div className="app-shell">
    <header className="topbar">
      <Link className="brand" to={user?.role === "ADMIN" ? "/admin" : "/customer"}>DealWise</Link>
      <div className="nav-user">
        <span>{user?.name} · {user?.role}</span>
        <button className="button secondary small" onClick={leave}>Logout</button>
      </div>
    </header>
    <main className="container">{children}</main>
  </div>;
}
