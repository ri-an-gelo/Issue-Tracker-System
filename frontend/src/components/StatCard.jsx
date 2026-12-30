export default function StatCard({
  label,
  value,
  icon: Icon,
  iconBg = '#eef2ff',
  iconColor = '#4f46e5',
  hint = null,
}) {
  return (
    <div className="its-stat-card d-flex align-items-start justify-content-between gap-3">
      <div>
        <div className="its-kpi-label">{label}</div>
        <div className="its-kpi-value">{value}</div>
        {hint && (
          <div className="text-muted mt-1" style={{ fontSize: '0.78rem' }}>
            {hint}
          </div>
        )}
      </div>
      {Icon && (
        <div className="its-stat-icon" style={{ backgroundColor: iconBg, color: iconColor }}>
          <Icon size={18} />
        </div>
      )}
    </div>
  );
}
