import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description = 'There are no items to display at the moment.',
  action = null,
}) {
  return (
    <div className="text-center py-5 px-3">
      <div
        className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
        style={{ width: 52, height: 52, backgroundColor: '#f1f5f9', color: '#64748b' }}
      >
        <Icon size={24} />
      </div>
      <h6 className="fw-semibold text-dark mb-1">{title}</h6>
      <p className="text-muted small mb-3 mx-auto" style={{ maxWidth: 380 }}>
        {description}
      </p>
      {action}
    </div>
  );
}
