import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import IssuesListPage from './pages/IssuesListPage';
import CreateIssuePage from './pages/CreateIssuePage';
import EditIssuePage from './pages/EditIssuePage';
import IssueDetailsPage from './pages/IssueDetailsPage';
import UserManagementPage from './pages/UserManagementPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected workspace routes */}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />

              <Route
                path="/issues"
                element={
                  <IssuesListPage
                    scope="all"
                    title="All Issues"
                    description="Search, filter, sort, and manage all issues you have permission to view."
                  />
                }
              />
              <Route
                path="/my-issues"
                element={
                  <IssuesListPage
                    scope="mine"
                    title="My Issues"
                    description="Issues created by your account."
                  />
                }
              />
              <Route
                path="/assigned"
                element={
                  <IssuesListPage
                    scope="assigned"
                    title="Assigned to Me"
                    description="Issues assigned to you. Update status directly from the table or issue details."
                    allowQuickStatus
                  />
                }
              />

              <Route path="/issues/new" element={<CreateIssuePage />} />
              <Route path="/issues/:id/edit" element={<EditIssuePage />} />
              <Route path="/issues/:id" element={<IssueDetailsPage />} />

              <Route
                path="/users"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <UserManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            {/* 404 fallback */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
