import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ListTodo,
  FilePlus2,
  UserCheck,
  Users,
  UserCircle,
  LogOut,
  Bug,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ isOpen, onClose, onLogout }) {
  const { isAdmin } = useAuth();

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/issues', label: 'All Issues', icon: ListTodo, end: true },
    { to: '/my-issues', label: 'My Issues', icon: FilePlus2 },
    { to: '/assigned', label: 'Assigned to Me', icon: UserCheck },
  ];

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Main Navigation">
        <div className="sidebar-brand justify-content-between">
          <NavLink
            to="/dashboard"
            className="d-flex align-items-center gap-2 text-decoration-none text-dark"
            onClick={onClose}
          >
            <span className="sidebar-brand-icon">
              <Bug size={18} />
            </span>
            <div className="lh-sm">
              <div className="fw-bold" style={{ fontSize: '0.95rem', letterSpacing: '-0.02em' }}>
                Issue Tracker
              </div>
              <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                Team Workspace
              </div>
            </div>
          </NavLink>
          <button
            type="button"
            className="btn btn-sm btn-link text-muted d-lg-none p-1"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Workspace</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {isAdmin && (
            <>
              <div className="sidebar-section-label mt-3">Administration</div>
              <NavLink
                to="/users"
                onClick={onClose}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <Users size={17} />
                <span>User Management</span>
              </NavLink>
            </>
          )}

          <div className="sidebar-section-label mt-3">Account</div>
          <NavLink
            to="/profile"
            onClick={onClose}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <UserCircle size={17} />
            <span>Profile</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-link text-danger"
            onClick={onLogout}
          >
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
