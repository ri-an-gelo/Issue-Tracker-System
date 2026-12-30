import { useState } from 'react';
import { UserCircle, Lock, Calendar } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { RoleBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { updateProfile, changePassword } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { formatDate, getInitials } from '../utils/formatters';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await updateProfile({
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
      });
      setUser(res.data.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (passwordForm.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword(passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully.');
    } catch (err) {
      setPasswordError(getErrorMessage(err, 'Failed to change password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div style={{ maxWidth: 880 }}>
      <PageHeader
        title="Profile & Security"
        description="View your account details, update your profile information, and change your password."
      />

      {/* Profile Summary Banner */}
      <div className="its-card p-3 p-md-4 mb-3 d-flex flex-column flex-sm-row align-items-sm-center gap-3">
        <span className="avatar-circle" style={{ width: 58, height: 58, fontSize: '1.25rem' }}>
          {getInitials(user?.name)}
        </span>
        <div className="flex-grow-1">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            <h2 className="h5 fw-bold mb-0">{user?.name}</h2>
            <RoleBadge role={user?.role} />
          </div>
          <div className="small text-muted">{user?.email}</div>
          <div className="small text-muted mt-1 d-inline-flex align-items-center gap-1">
            <Calendar size={13} />
            Member since {formatDate(user?.created_at)}
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-md-6">
          <div className="its-card p-3 p-md-4 h-100">
            <h3 className="h6 fw-semibold mb-3 d-flex align-items-center gap-2">
              <UserCircle size={17} className="text-primary" />
              Account Information
            </h3>
            <form onSubmit={handleProfileSubmit}>
              <div className="mb-3">
                <label htmlFor="profile-name" className="form-label">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  className="form-control"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="mb-3">
                <label htmlFor="profile-email" className="form-label">
                  Email Address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  className="form-control"
                  required
                  value={profileForm.email}
                  onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div className="mb-4">
                <label className="form-label">Role</label>
                <input
                  type="text"
                  className="form-control text-capitalize bg-light"
                  value={user?.role || ''}
                  disabled
                  readOnly
                />
                <div className="form-text small">Roles can only be changed by an administrator.</div>
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          </div>
        </div>

        <div className="col-12 col-md-6">
          <div className="its-card p-3 p-md-4 h-100">
            <h3 className="h6 fw-semibold mb-3 d-flex align-items-center gap-2">
              <Lock size={17} className="text-primary" />
              Change Password
            </h3>
            {passwordError && (
              <div className="alert alert-danger py-2 px-3 small" role="alert">
                {passwordError}
              </div>
            )}
            <form onSubmit={handlePasswordSubmit}>
              <div className="mb-3">
                <label htmlFor="current-password" className="form-label">
                  Current Password
                </label>
                <input
                  id="current-password"
                  type="password"
                  className="form-control"
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))
                  }
                />
              </div>
              <div className="mb-3">
                <label htmlFor="new-password" className="form-label">
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  className="form-control"
                  required
                  placeholder="Min 8 chars, upper, lower & number"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
                  }
                />
              </div>
              <div className="mb-4">
                <label htmlFor="confirm-new-password" className="form-label">
                  Confirm New Password
                </label>
                <input
                  id="confirm-new-password"
                  type="password"
                  className="form-control"
                  required
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))
                  }
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingPassword}>
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
