"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { GenomeAssembly } from "@insertscout/db/types";
import { Badge } from "@/components/ui/badge";
import { NameVersionCell, MutedCell } from "@/components/data-table/cells";
import { formatDate } from "@/lib/timeHelpers/time-helpers";
import { provenanceClass } from "@/lib/presentation/status";
import { ConfirmDeleteButton } from "@/ui/user/delete-button";

export function genomeColumns(userId: string): ColumnDef<GenomeAssembly>[] {
  return [
    {
      header: "Assembly",
      accessorKey: "name",
      cell: ({ row }) => {
        const g = row.original;
        return <NameVersionCell name={g.name} version={g.version} />;
      },
    },
    {
      header: "Species",
      accessorKey: "species",
      cell: ({ row }) => (
        <Badge variant="outline" className="uppercase">
          {row.original.species}
        </Badge>
      ),
    },
    {
      header: "Owner",
      accessorKey: "provenance",
      cell: ({ row }) => (
        <span className={provenanceClass(row.original.provenance)}>
          {row.original.provenance}
        </span>
      ),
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
        const assembly = row.original;

        if (assembly.ownerUserId !== userId) return null;
        if (assembly.provenance !== "USER") return null;

        if (assembly.isLocked) {
          return (
            <span className="text-xs text-neutral-500" title="Locked assembly">
              Locked
            </span>
          );
        }

        return (
          <div className="flex justify-end">
            <ConfirmDeleteButton
              title="Delete assembly?"
              description={
                <>
                  This removes{" "}
                  <span className="text-neutral-100 font-medium">
                    {assembly.name}
                  </span>{" "}
                  from your reference library. Assemblies used by existing
                  projects are hidden but kept so those projects still resolve.
                </>
              }
              onConfirmAction={() =>
                fetch(`/api/references/assemblies/${assembly.id}`, {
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
