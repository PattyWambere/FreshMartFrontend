import { getPageNumbers } from '../utils/pagination.js';

export function PaginationBar({
  currentPage,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  pageSize,
  pageSizeOptions = [10, 20, 50],
  itemLabel = 'items',
  onPageChange,
  onPageSizeChange
}) {
  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <div className="pagination-bar" role="navigation" aria-label={`${itemLabel} pagination`}>
      <div className="pagination-meta">
        <span className="num">
          {totalItems === 0
            ? `Showing 0 ${itemLabel}`
            : `Showing ${startIndex}–${endIndex} of ${totalItems} ${itemLabel}`}
        </span>
        {onPageSizeChange && pageSizeOptions.length > 0 && (
          <label className="pagination-size">
            <span>Rows</span>
            <select
              aria-label={`Rows per page for ${itemLabel}`}
              className="select select-sm"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="pagination-controls">
        <button
          type="button"
          className="btn btn-sm"
          disabled={currentPage <= 1 || totalItems === 0}
          onClick={() => onPageChange(currentPage - 1)}
        >
          Prev
        </button>

        <div className="pagination-pages">
          {pageNumbers.map((entry) =>
            typeof entry === 'string' ? (
              <span key={entry} className="pagination-ellipsis" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                className={`page-btn num ${entry === currentPage ? 'active' : ''}`}
                aria-current={entry === currentPage ? 'page' : undefined}
                onClick={() => onPageChange(entry)}
              >
                {entry}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          className="btn btn-sm"
          disabled={currentPage >= totalPages || totalItems === 0}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
