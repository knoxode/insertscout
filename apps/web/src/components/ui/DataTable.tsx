"use client";

import * as React from "react";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  type PaginationState,
  useReactTable,
} from "@tanstack/react-table";

import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageCard } from "@/components/ui/panel";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table";
import { Button } from "./button";
import { Input } from "./input";

type DataTableProps<TData> = {
  title?: string | undefined;
  subtitle?: string | undefined;
  headerAction?: React.ReactNode;
  emptyState?: React.ReactNode;
  columns: ColumnDef<TData>[];
  data: TData[];
  searchable?: boolean;
};

export function DataTable<TData>({
  title,
  subtitle,
  headerAction,
  emptyState,
  columns,
  data,
  searchable = true,
}: DataTableProps<TData>) {
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: 5,
  });

  const [globalFilter, setGlobalFilter] = React.useState("");

  const table = useReactTable({
    data,
    columns,
    state: {
      globalFilter,
      pagination,
    },
    globalFilterFn: "includesString",
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  });

  const totalRows = table.getFilteredRowModel().rows.length;
  const pageCount = table.getPageCount();
  const currentPage = pagination.pageIndex + 1;
  const currentPageSize = pagination.pageSize;
  const visibleRows = table.getRowModel().rows;
  const hasRows = visibleRows.length > 0;

  const startRow =
    totalRows === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const endRow = Math.min(
    (pagination.pageIndex + 1) * pagination.pageSize,
    totalRows
  );

  const showHeader = Boolean(title || subtitle || searchable || headerAction);

  React.useEffect(() => {
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
    );
  }, [globalFilter]);

  React.useEffect(() => {
    setPagination((prev) => {
      if (totalRows === 0) {
        return prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 };
      }

      const maxPageIndex = Math.max(0, pageCount - 1);
      const nextPageIndex = Math.min(prev.pageIndex, maxPageIndex);

      return nextPageIndex === prev.pageIndex
        ? prev
        : { ...prev, pageIndex: nextPageIndex };
    });
  }, [totalRows, pageCount, pagination.pageSize]);

  return (
    <PageCard tone="subtle" className="font-sans bg-card/30!">
      {showHeader && (
        <CardHeader className="flex flex-col gap-4 border-b px-6 py-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1">
            {title && <CardTitle className="text-lg">{title}</CardTitle>}
            {subtitle && (
              <CardDescription className="text-sm">{subtitle}</CardDescription>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-6">
            {/* search + page size */}
            <div className="flex items-center gap-3">
              {searchable && (
                <Input
                  placeholder="Search..."
                  value={globalFilter}
                  onChange={(e) => setGlobalFilter(e.target.value)}
                  className="max-w-xs"
                />
              )}

              <select
                value={currentPageSize}
                onChange={(e) => {
                  const nextPageSize = Number(e.target.value);
                  setPagination({
                    pageIndex: 0,
                    pageSize: nextPageSize,
                  });
                }}
                className="rounded-md border border-input bg-background/80 px-3 py-2 text-sm"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>

            {/* action pinned right */}
            {headerAction}
          </div>
        </CardHeader>
      )}

      <CardContent className="p-6">
        <div className="overflow-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className="text-base font-bold text-neutral-300"
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {hasRows ? (
                visibleRows.map((row) => (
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
                ))
              ) : (
                <TableRow className="border-neutral-800">
                  <TableCell
                    colSpan={columns.length}
                    className="py-10 text-center text-neutral-400"
                  >
                    {emptyState ?? "No results found."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between border-t px-6 py-4 text-sm">
        <div className="flex items-center gap-2">
          <Button
            variant="default"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>

          <span>
            {totalRows === 0 ? "Page 0 of 0" : `Page ${currentPage} of ${pageCount}`}
          </span>

          <Button
            variant="default"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>

        <div className="text-muted-foreground">
          Showing {startRow}–{endRow} of {totalRows}
        </div>
      </CardFooter>
    </PageCard>
  );
}
