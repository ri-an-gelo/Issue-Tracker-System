export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  if (fullScreen) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center min-vh-100 bg-light">
        <div className="spinner-border text-primary mb-3" role="status">
          <span className="visually-hidden">{label}</span>
        </div>
        <p className="text-muted small mb-0">{label}</p>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5">
      <div className="spinner-border text-primary mb-2" role="status">
        <span className="visually-hidden">{label}</span>
      </div>
      <span className="text-muted small">{label}</span>
    </div>
  );
}
