"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { GenomeAssembly } from "@insertscout/db/types";
import { Badge } from "@/components/ui/badge";
import { NameVersionCell, MutedCell } from "@/components/data-table/cells";
import { formatDate } from "@/lib/timeHelpers/time-helpers";
import { provenanceClass } from "@/lib/presentation/status";

export const genomeColumns: ColumnDef<GenomeAssembly>[] = [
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
    cell: ({ row }) => <MutedCell>{formatDate(row.original.createdAt)}</MutedCell>,
  },
];
