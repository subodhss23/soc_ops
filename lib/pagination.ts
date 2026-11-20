"use client";

import { useEffect, useMemo, useState } from "react";

/** Every list shows at most 20 rows per page. */
export const PAGE_SIZE = 20;

export function usePagination(total: number, resetKey = "") {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const [page, setPage] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [resetKey]);

  useEffect(() => {
    setPage((current) => Math.min(current, Math.max(0, pages - 1)));
  }, [pages]);

  const start = page * PAGE_SIZE;
  const end = Math.min(total, start + PAGE_SIZE);
  const range = useMemo(() => ({ start, end }), [start, end]);

  return { page, setPage, pages, start: range.start, end: range.end };
}
