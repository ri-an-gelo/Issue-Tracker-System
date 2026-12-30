import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Menu, Search, UserCircle, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/formatters';
import { RoleBadge } from './Badges';

export default function Navbar({ pageTitle, onMenuClick, onLogout }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [globalSearch, setGlobalSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = globalSearch.trim();
    if (query) {
      navigate(`/issues?search=${encodeURIComponent(query)}`);
    } else {
      navigate('/issues');
    }
  };

  return (
    <header className="topbar">
      <div className="d-flex align-items-center gap-3 min-w-0">
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary d-lg-none p-1 px-2"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <div className="d-flex align-items-center gap-2 text-truncate">
          <span className="fw-semibold text-dark text-truncate" style={{ fontSize: '0.96rem' }}>
            {pageTitle}
          </span>
        </div>
      </div>

      <form
        onSubmit={handleSearchSubmit}
        className="topbar-search d-none d-md-block"
        role="search"
      >
        <Search size={15} className="topbar-search-icon" />
        <input
          type="search"
          className="form-control form-control-sm"
          placeholder="Search issues by title, description, or ID..."
          aria-label="Global issue search"
          value={globalSearch}
          onChange={(e) => setGlobalSearch(e.target.value)}
        />
      </form>

      <div className="d-flex align-items-center gap-2 position-relative">
        <div className="d-none d-sm-block">
          <RoleBadge role={user?.role} />
        </div>

        <button
          type="button"
          className="btn btn-link text-decoration-none p-0 d-flex align-items-center gap-2 text-dark"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
        >
          <span className="avatar-circle">{getInitials(user?.name)}</span>
          <span className="d-none d-lg-inline small fw-medium">{user?.name}</span>
        </button>

        {menuOpen && (
          <>
            <div
              className="position-fixed top-0 start-0 w-100 h-100"
              style={{ zIndex: 1025 }}
              onClick={() => setMenuOpen(false)}
            />
            <div
              className="dropdown-menu dropdown-menu-end show shadow border mt-2 p-1"
              style={{
                position: 'absolute',
                right: 0,
                top: '100%',
                minWidth: 210,
                zIndex: 1030,
                borderRadius: 10,
              }}
              role="menu"
            >
              <div className="px-3 py-2 border-bottom mb-1">
                <div className="small fw-semibold text-dark text-truncate">{user?.name}</div>
                <div className="text-muted text-truncate" style={{ fontSize: '0.76rem' }}>
                  {user?.email}
                </div>
              </div>
              <Link
                to="/profile"
                className="dropdown-item rounded d-flex align-items-center gap-2 small py-2"
                onClick={() => setMenuOpen(false)}
              >
                <UserCircle size={15} />
                Profile & Settings
              </Link>
              <button
                type="button"
                className="dropdown-item rounded d-flex align-items-center gap-2 small py-2 text-danger"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout();
                }}
              >
                <LogOut size={15} />
                Logout
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
