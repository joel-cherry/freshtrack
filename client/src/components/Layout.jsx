import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

export default function Layout() {
  const { user, logout } = useAuth();
  const linkClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand">
            <Logo /> FreshTrack
          </NavLink>
          <nav className="nav" aria-label="Main">
            <NavLink to="/" end className={linkClass}>Dashboard</NavLink>
            <NavLink to="/pantry" className={linkClass}>Pantry</NavLink>
            <NavLink to="/history" className={linkClass}>History</NavLink>
          </nav>
          <div className="user-menu">
            <span className="user-name" title={user.email}>{user.name}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>Log out</button>
          </div>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}
