import { useEffect } from 'react';

export default function Modal({ isOpen, onClose, title, children, footer = null, maxWidth = 520 }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      role="dialog"
      aria-modal="true"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)', zIndex: 1060 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth }}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 14 }}>
          <div className="modal-header border-bottom px-4 py-3">
            <h5 className="modal-title h6 fw-semibold mb-0">{title}</h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close modal"
              onClick={onClose}
            />
          </div>
          <div className="modal-body px-4 py-3">{children}</div>
          {footer && <div className="modal-footer border-top px-4 py-3">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
