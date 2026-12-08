"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { GenomeAssembly as TdnaAssembly } from "@insertscout/db/types";
import { Badge } from "@/components/ui/badge";
import { NameVersionCell, MutedCell } from "@/components/data-table/cells";
import { formatDate } from "@/lib/timeHelpers/time-helpers";
import { provenanceClass } from "@/lib/presentation/status";
import { ConfirmDeleteButton } from "@/ui/user/delete-button";

export function tdnaColumns(userId: string): ColumnDef<TdnaAssembly>[] {
  return [
    {
      header: "Construct",
      accessorKey: "name",
      cell: ({ row }) => {
        const g = row.original;
        return <NameVersionCell name={g.name} version={g.version} />;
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
          variant={row.original.scope === "GLOBAL" ? "default" : "secondary"}
        >
          {row.original.scope}
        </Badge>
      ),
    },
    {
      header: "Provenance",
      accessorKey: "provenance",
      cell: ({ row }) => (
        <span className={provenanceClass(row.original.provenance)}>
          {row.original.provenance}
        </span>
      ),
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
      cell: ({ row }) => (
        <MutedCell>{formatDate(row.original.createdAt)}</MutedCell>
      ),
    },
    {
      header: "",
      id: "actions",
      cell: ({ row }) => {
        const construct = row.original;

        if (construct.ownerUserId !== userId) return null;
        if (construct.provenance !== "USER") return null;

        if (construct.isLocked) return null;

        return (
          <div className="flex justify-end">
            <ConfirmDeleteButton
              title="Delete T-DNA construct?"
              description={
                <>
                  This removes{" "}
                  <span className="text-neutral-100 font-medium">
                    {construct.name}
                  </span>{" "}
                  from your reference library. Constructs used by existing
                  projects are hidden but kept so those projects still resolve.
                </>
              }
              onConfirmAction={() =>
                fetch(`/api/references/assemblies/${construct.id}`, {
                  method: "DELETE",
                })
              }
              onSuccessAction={() => window.location.reload()}
            />
          </div>
        );
      },
    },
  ];
}
