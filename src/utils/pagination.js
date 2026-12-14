/**
 * Slice an array for the requested page and compute display range metadata.
 */
export function paginateItems(items, currentPage, pageSize) {
  const totalItems = items.length;
  const safeSize = Math.max(1, Number(pageSize) || 10);
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.min(Math.max(1, Number(currentPage) || 1), totalPages);
  const start = (safePage - 1) * safeSize;
  const pageItems = items.slice(start, start + safeSize);

  return {
    pageItems,
    totalItems,
    totalPages,
    safePage,
    startIndex: totalItems === 0 ? 0 : start + 1,
    endIndex: totalItems === 0 ? 0 : start + pageItems.length
  };
}

/**
 * Build compact page number list with '...' gaps for larger page counts.
 */
export function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const pages = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    pages.push('ellipsis-left');
  }
  for (let p = windowStart; p <= windowEnd; p += 1) {
    pages.push(p);
  }
  if (windowEnd < totalPages - 1) {
    pages.push('ellipsis-right');
  }
  pages.push(totalPages);

  return pages;
}
