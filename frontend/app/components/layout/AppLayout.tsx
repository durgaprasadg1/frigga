import { useState } from "react";
import { BookOpen, LayoutDashboard, Menu, Users, X } from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { Button } from "../ui";

const links = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/loans", label: "Loans", Icon: BookOpen },
  { to: "/borrowers", label: "Borrowers", Icon: Users },
];

export function AppLayout({ user, onLogout }: {
  user: { name: string } | null;
  onLogout: () => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="app-shell">
      <Button className="drawer-toggle" variant="secondary" aria-label={drawerOpen ? "Close menu" : "Open menu"} onClick={() => setDrawerOpen(!drawerOpen)}>
        {drawerOpen ? <X size={20} /> : <Menu size={20} />}
      </Button>
      {drawerOpen && <button className="drawer-backdrop" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} />}
      <aside className={`sidebar ${drawerOpen ? "sidebar-open" : ""}`}>
        <NavLink className="brand" to="/dashboard" onClick={() => setDrawerOpen(false)}>Lendbook</NavLink>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {links.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `sidebar-link${isActive ? " sidebar-link-active" : ""}`} onClick={() => setDrawerOpen(false)}>
              <Icon size={19} aria-hidden="true" /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <NavLink className="profile-link" to="/profile" onClick={() => setDrawerOpen(false)}>
            <span className="avatar">{user?.name?.slice(0, 1).toUpperCase() || "U"}</span>
            <span>{user?.name || "Your profile"}</span>
          </NavLink>
          <Button variant="ghost" className="logout-button" onClick={onLogout}>Log out</Button>
        </div>
      </aside>
      <main className="main-content"><Outlet /></main>
    </div>
  );
}
