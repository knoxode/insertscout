"use client";

import * as React from "react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  PaginationState,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useRouter, usePathname, useSearchParams } from "next/navigation";

type DataTableProps<TData> = {
  title?: string;
  columns: ColumnDef<TData>[];
  data: TData[];
  searchable?: boolean;

  // If totalCount is provided, table runs in server mode
  page?: number;      // 1-indexed
  pageSize?: number;
  totalCount?: number;
};

export function DataTable<TData>({
  title,
  columns,
  data,
  searchable = true,
  page = 1,
  pageSize = 5,
  totalCount,
}: DataTableProps<TData>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isServer = typeof totalCount === "number";

  /* --------------------------------------------------
     Controlled pagination state (ALWAYS defined)
  -------------------------------------------------- */

  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: Math.max(0, page - 1),
    pageSize,
  });

  // Sync external server props → internal state
  React.useEffect(() => {
    if (isServer) {
      setPagination({
        pageIndex: Math.max(0, page - 1),
        pageSize,
      });
    }
  }, [page, pageSize, isServer]);

  /* --------------------------------------------------
     Global filter
  -------------------------------------------------- */

  const [globalFilter, setGlobalFilter] = React.useState("");

  /* --------------------------------------------------
     Server page count
  -------------------------------------------------- */

  const serverPageCount = React.useMemo(() => {
    if (!isServer) return undefined;
    return Math.max(1, Math.ceil(totalCount! / pagination.pageSize));
  }, [isServer, totalCount, pagination.pageSize]);

  /* --------------------------------------------------
     Table instance
  -------------------------------------------------- */

  const table = useReactTable({
    data,
    columns,
    state: {
      globalFilter,
      pagination,
    },
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    manualPagination: isServer,
    pageCount: isServer ? serverPageCount : undefined,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  /* --------------------------------------------------
     URL Navigation (server mode only)
  -------------------------------------------------- */

  function pushWith(params: Record<string, string | number | null>) {
    const sp = new URLSearchParams(Array.from(searchParams.entries()));

    for (const [k, v] of Object.entries(params)) {
      if (v === null) sp.delete(k);
      else sp.set(k, String(v));
    }

    const q = sp.toString();
    router.push(q ? `${pathname}?${q}` : pathname);
  }

  function navigateServerPagination(next: PaginationState) {
    if (!isServer) return;

    const newPage = next.pageIndex + 1;

    pushWith({
      page: newPage,
      pageSize: next.pageSize,
    });
  }

  /* --------------------------------------------------
     Derived display values
  -------------------------------------------------- */

  const currentPage = pagination.pageIndex + 1;
  const currentPageSize = pagination.pageSize;

  const pageCount = isServer
    ? serverPageCount!
    : table.getPageCount();

  const totalRows = isServer
    ? totalCount!
    : table.getFilteredRowModel().rows.length;

  const startRow =
    totalRows === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;

  const endRow = Math.min(
    (pagination.pageIndex + 1) * pagination.pageSize,
    totalRows
  );

  /* --------------------------------------------------
     Render
  -------------------------------------------------- */

  return (
    <section className="card flex flex-col">
      {(title || searchable) && (
        <header className="flex items-center justify-between p-6 pb-0">
          {title && (
            <h2 className="section-title card-header">{title}</h2>
          )}

          <div className="flex items-center gap-3">
            {searchable && (
              <Input
                placeholder="Search..."
                value={globalFilter}
                onChange={(e) => {
                  const value = e.target.value;

                  setGlobalFilter(value);

                  if (isServer) {
                    pushWith({
                      search: value || null,
                      page: 1, // reset page when searching
                    });
                  }
                }}
                className="max-w-xs table-header"
              />
            )}

            <select
              value={currentPageSize}
              onChange={(e) => {
                const next = {
                  pageIndex: 0,
                  pageSize: Number(e.target.value),
                };

                if (isServer) navigateServerPagination(next);
                else table.setPagination(next);
              }}
              className="border px-2 py-1 text-sm rounded bg-transparent"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </header>
      )}

      {/* GROWING TABLE AREA */}
      <div className="overflow-auto p-6">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead className="text-base font-bold text-neutral-300" key={header.id}>
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow className="border-neutral-800" key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(
                      cell.column.columnDef.cell,
                      cell.getContext()
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* FIXED FOOTER */}
      <div className="flex justify-between items-center text-sm table-muted p-6 pt-0">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              const next = {
                ...pagination,
                pageIndex: pagination.pageIndex - 1,
              };

              if (isServer) navigateServerPagination(next);
              else table.previousPage();
            }}
            disabled={
              isServer
                ? currentPage <= 1
                : !table.getCanPreviousPage()
            }
          >
            Previous
          </Button>

          <span>
            Page {currentPage} of {pageCount}
          </span>

          <Button
            variant="outline"
            onClick={() => {
              const next = {
                ...pagination,
                pageIndex: pagination.pageIndex + 1,
              };

              if (isServer) navigateServerPagination(next);
              else table.nextPage();
            }}
            disabled={
              isServer
                ? currentPage >= pageCount
                : !table.getCanNextPage()
            }
          >
            Next
          </Button>
        </div>

        <div className="text-neutral-400">
          Showing {startRow}–{endRow} of {totalRows}
        </div>
      </div>
    </section>
  );
}
