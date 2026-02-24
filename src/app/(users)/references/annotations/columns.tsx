"use client";

import { ColumnDef } from "@tanstack/react-table";
import type { GenomeAnnotationRow } from "@/server/queries/referenceAnnotationRows";
import { Badge } from "@/components/ui/badge";

export const annotationColumns: ColumnDef<GenomeAnnotationRow>[] = [
  {
    header: "Annotation",
    accessorKey: "name",
    cell: ({ row }) => {
      const a = row.original;

      return (
        <div className="flex flex-col">
          <span className="font-medium text-white">
            {a.name}
          </span>
          {a.version && (
            <span className="text-xs text-neutral-500">
              v{a.version}
            </span>
          )}
        </div>
      );
    },
  },

  {
    header: "Associated Assembly",
    cell: ({ row }) => {
      const a = row.original;

      return (
        <div className="flex flex-col">
          <span className="font-medium text-white">
            {a.assemblyName ?? "Unknown"}
          </span>
          {a.assemblyVersion && (
            <span className="text-xs text-neutral-500">
              v{a.assemblyVersion}
            </span>
          )}
        </div>
      );
    },
  },
  {
    header: "Format",
    accessorKey: "format",
    cell: ({ row }) => (
      <Badge variant="default">
        {row.original.format}
      </Badge>
    ),
  },
  {
    header: "Origin",
    accessorKey: "provenance",
    cell: ({ row }) => {
      const p = row.original.provenance;

      return (
        <span
          className={`
            text-xs font-medium uppercase tracking-wide
            ${p === "SYSTEM"
              ? "text-indigo-400"
              : p === "USER"
                ? "text-emerald-400"
                : "text-amber-400"
            }
          `}
        >
          {p}
        </span>
      );
    },
  },

  {
    header: "Created",
    accessorKey: "createdAt",
    cell: ({ row }) => {
      const date = new Date(row.original.createdAt);
      return (
        <span className="text-sm text-neutral-400">
          {date.toLocaleDateString()}
        </span>
      );
    },
  },

  {
    id: "actions",
    header: "",
    cell: ({ row }) => (
      <a
        href={`/references/annotations/${row.original.id}`}
        className="text-sm text-indigo-400 hover:text-indigo-300"
      >
        View →
      </a>
    ),
  },
];
