import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

function resolvePageTitle(pathname) {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/issues') return 'All Issues';
  if (pathname === '/issues/new') return 'Create Issue';
  if (pathname.endsWith('/edit')) return 'Edit Issue';
  if (pathname.startsWith('/issues/')) return 'Issue Details';
  if (pathname === '/my-issues') return 'My Issues';
  if (pathname === '/assigned') return 'Assigned to Me';
  if (pathname === '/users') return 'User Management';
  if (pathname === '/profile') return 'Profile';
  return 'Issue Tracker';
}

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const toast = useToast();

  const handleLogout = async () => {
    await logout();
    toast.success('You have been logged out.');
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />
      <div className="app-main">
        <Navbar
          pageTitle={resolvePageTitle(pathname)}
          onMenuClick={() => setSidebarOpen(true)}
          onLogout={handleLogout}
        />
        <main className="content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
