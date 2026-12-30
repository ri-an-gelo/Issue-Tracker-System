import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.total === 0) return null;

  const { page, limit, total, totalPages } = pagination;
  const start = (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);

  return (
    <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 px-3 py-3 border-top">
      <div className="small text-muted">
        Showing <span className="fw-semibold text-dark">{start}</span>–
        <span className="fw-semibold text-dark">{end}</span> of{' '}
        <span className="fw-semibold text-dark">{total}</span> results
      </div>
      <div className="d-flex align-items-center gap-2">
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={15} />
          Prev
        </button>
        <span className="small text-muted px-2">
          Page <strong className="text-dark">{page}</strong> of {totalPages}
        </span>
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
