"use client";

import { ColumnDef } from "@tanstack/react-table";
import { genomeAssemblies } from "@/src/db/schema";
import { Badge } from "@/components/ui/badge";

export type TdnaAssembly =
  typeof genomeAssemblies.$inferSelect;

export const tdnaColumns: ColumnDef<TdnaAssembly>[] = [
  {
    header: "Construct",
    accessorKey: "name",
    cell: ({ row }) => {
      const g = row.original;

      return (
        <div className="flex flex-col">
          <span className="font-medium text-white">
            {g.name}
          </span>
          <span className="text-xs text-neutral-500">
            v{g.version}
          </span>
        </div>
      );
    },
  },

  {
    header: "Species",
    accessorKey: "species",
    cell: ({ row }) =>
      row.original.species ? (
        <span>{row.original.species}</span>
      ) : (
        <span className="text-neutral-500 italic">—</span>
      ),
  },

  {
    header: "Scope",
    accessorKey: "scope",
    cell: ({ row }) => (
      <Badge
        variant={
          row.original.scope === "GLOBAL"
            ? "default"
            : "secondary"
        }
      >
        {row.original.scope}
      </Badge>
    ),
  },

  {
    header: "Provenance",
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
    header: "Locked",
    accessorKey: "isLocked",
    cell: ({ row }) =>
      row.original.isLocked ? (
        <span title="Locked construct">🔒</span>
      ) : null,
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
        href={`/references/tdna/${row.original.id}`}
        className="text-sm text-indigo-400 hover:text-indigo-300"
      >
        View →
      </a>
    ),
  },
];
