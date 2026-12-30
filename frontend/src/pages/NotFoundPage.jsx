import { Link } from 'react-router-dom';
import { Home, FileQuestion } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="auth-page">
      <div className="text-center" style={{ maxWidth: 440 }}>
        <div
          className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
          style={{ width: 68, height: 68, backgroundColor: '#eef2ff', color: '#4f46e5' }}
        >
          <FileQuestion size={32} />
        </div>
        <h1 className="display-5 fw-bold mb-1" style={{ color: '#0f172a' }}>
          404
        </h1>
        <h2 className="h5 fw-semibold mb-2">Page not found</h2>
        <p className="text-muted small mb-4">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link to="/dashboard" className="btn btn-primary d-inline-flex align-items-center gap-2">
          <Home size={16} />
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
