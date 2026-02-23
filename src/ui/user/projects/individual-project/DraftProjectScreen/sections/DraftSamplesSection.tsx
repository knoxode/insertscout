"use client";

import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/src/ui/data-table/DataTable";
import { Badge } from "@/components/ui/badge";
import getHumanReadableFileSize from "@/src/lib/filesizehelpers";

type Sample = {
  id: string;
  originalFilename: string;
  status: string;
  fileSizeBytes: number;
  createdAt: Date;
};

type Props = {
  samples: Sample[];
};

function StatusBadge({ status }: { status: string }) {
  const variant =
    status === "READY"
      ? "default"
      : status === "UPLOADING"
        ? "secondary"
        : status === "FAILED"
          ? "destructive"
          : "outline";

  return <Badge variant={variant}>{status}</Badge>;
}

export default function DraftSamplesSection({
  samples,
}: Props) {
  const columns: ColumnDef<Sample>[] = [
    {
      accessorKey: "originalFilename",
      header: "Filename",
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusBadge status={row.original.status} />
      ),
    },
    {
      accessorKey: "fileSizeBytes",
      header: "Size",
      cell: ({ row }) =>
        getHumanReadableFileSize(
          row.original.fileSizeBytes,
          2
        ),
    },
    {
      accessorKey: "createdAt",
      header: "Uploaded",
      cell: ({ row }) =>
        new Date(
          row.original.createdAt
        ).toLocaleString(),
    },
  ];

  return (
    <DataTable
      title="Samples"
      columns={columns}
      data={samples}
    />
  );
}
