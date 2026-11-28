export interface PaginationRange {
  startItem: number;
  endItem: number;
}

export function getPaginationRange(page: number, limit: number, total: number): PaginationRange {
  if (total <= 0) {
    return { startItem: 0, endItem: 0 };
  }
  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);
  return { startItem, endItem };
}

export function buildPageNumbers(
  currentPage: number,
  totalPages: number,
  maxButtons = 5
): Array<number | string> {
  const safeTotal = Math.max(1, totalPages);
  const pageNumbers: Array<number | string> = [];

  if (safeTotal <= maxButtons) {
    for (let i = 1; i <= safeTotal; i++) {
      pageNumbers.push(i);
    }
    return pageNumbers;
  }

  pageNumbers.push(1);
  if (currentPage > 3) {
    pageNumbers.push('...');
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(safeTotal - 1, currentPage + 1);
  for (let i = start; i <= end; i++) {
    pageNumbers.push(i);
  }

  if (currentPage < safeTotal - 2) {
    pageNumbers.push('...');
  }
  pageNumbers.push(safeTotal);

  return pageNumbers;
}
