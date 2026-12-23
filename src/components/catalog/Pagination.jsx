function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) {
    pages.push("ellipsis-left");
  }
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < totalPages - 1) {
    pages.push("ellipsis-right");
  }
  pages.push(totalPages);

  return pages;
}

export default function Pagination({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) {
    return null;
  }

  const pages = getPageNumbers(page, totalPages);
  const isFirst = page <= 1;
  const isLast = page >= totalPages;

  const baseBtn =
    "px-3 py-1.5 text-sm font-medium rounded-lg border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-center gap-1.5 mt-8"
    >
      <button
        type="button"
        disabled={isFirst}
        onClick={() => onPageChange(1)}
        aria-label="First page"
        className={`${baseBtn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`}
      >
        First
      </button>
      <button
        type="button"
        disabled={isFirst}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
        className={`${baseBtn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`}
      >
        Prev
      </button>

      {pages.map((item) => {
        if (typeof item === "string") {
          return (
            <span
              key={item}
              aria-hidden="true"
              className="px-2 py-1.5 text-sm text-gray-500 select-none"
            >
              …
            </span>
          );
        }

        const isCurrent = item === page;
        return (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            aria-current={isCurrent ? "page" : undefined}
            aria-label={`Page ${item}`}
            className={
              isCurrent
                ? `${baseBtn} bg-purple-600 border-purple-600 text-white`
                : `${baseBtn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`
            }
          >
            {item}
          </button>
        );
      })}

      <button
        type="button"
        disabled={isLast}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
        className={`${baseBtn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`}
      >
        Next
      </button>
      <button
        type="button"
        disabled={isLast}
        onClick={() => onPageChange(totalPages)}
        aria-label="Last page"
        className={`${baseBtn} bg-white border-gray-300 text-gray-700 hover:bg-gray-100`}
      >
        Last
      </button>
    </nav>
  );
}
