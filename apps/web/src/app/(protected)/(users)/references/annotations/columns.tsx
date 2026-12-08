"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { GenomeAnnotationRow } from "@insertscout/db/queries/views";
import { Badge } from "@/components/ui/badge";
import { NameVersionCell, MutedCell } from "@/components/data-table/cells";
import { formatDate } from "@/lib/timeHelpers/time-helpers";
import { provenanceClass } from "@/lib/presentation/status";
import { ConfirmDeleteButton } from "@/ui/user/delete-button";

export function annotationColumns(
  userId: string
): ColumnDef<GenomeAnnotationRow>[] {
  return [
    {
      header: "Annotation",
      accessorKey: "name",
      cell: ({ row }) => {
        const a = row.original;
        return <NameVersionCell name={a.name} version={a.version} />;
      },
    },
    {
      header: "Associated Assembly",
      cell: ({ row }) => {
        const a = row.original;
        return (
          <NameVersionCell
            name={a.assemblyName ?? "Unknown"}
            version={a.assemblyVersion ?? ""}
          />
        );
      },
    },
    {
      header: "Format",
      accessorKey: "format",
      cell: ({ row }) => (
        <Badge variant="default">{row.original.format}</Badge>
      ),
    },
    {
      header: "Origin",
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
        const annotation = row.original;

        if (annotation.ownerUserId !== userId) return null;
        if (annotation.provenance !== "USER") return null;

        return (
          <div className="flex justify-end">
            <ConfirmDeleteButton
              title="Delete annotation?"
              description={
                <>
                  This removes{" "}
                  <span className="text-neutral-100 font-medium">
                    {annotation.name}
                  </span>{" "}
                  from your reference library. Annotations used by existing
                  projects are hidden but kept so those projects still resolve.
                </>
              }
              onConfirmAction={() =>
                fetch(`/api/references/annotations/${annotation.id}`, {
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
