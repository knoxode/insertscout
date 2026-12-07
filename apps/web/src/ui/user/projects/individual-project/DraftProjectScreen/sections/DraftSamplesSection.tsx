"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/DataTable";
import { ReferenceUploadCard } from "@/ui/references/ReferenceUploadCard";
import { ConfirmDeleteButton } from "@/ui/user/delete-button";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@insertscout/core/format/bytes";
import { formatDateTime } from "@/lib/timeHelpers/time-helpers";
import {
  statusBadgeVariant,
  statusLabel,
} from "@/lib/presentation/status";

type Sample = {
  id: string;
  originalFilename: string;
  status: string;
  fileSizeBytes: number;
  createdAt: Date;
};

type Props = {
  userId: string;
  projectId: string;
  samples: Sample[];
};

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={statusBadgeVariant(status)}>
      {statusLabel(status)}
    </Badge>
  );
}

export default function DraftSamplesSection({
  samples,
  projectId,
  userId,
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
      cell: ({ row }) => formatBytes(row.original.fileSizeBytes)
    },
    {
      accessorKey: "createdAt",
      header: "Uploaded",
      cell: ({ row }) => formatDateTime(row.original.createdAt),
    },

    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const sample = row.original;

        return (
          <div className="flex justify-end gap-2">
            <ConfirmDeleteButton
              title="Delete Sample?"
              description={
                <>
                  This will permanently delete{" "}
                  <span className="text-neutral-100 font-medium">
                    {sample.originalFilename}
                  </span>
                  . This action cannot be undone.
                </>
              }
              onConfirmAction={() =>
                fetch(`/api/samples/${sample.id}`, {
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

  return (
    <>
      <DataTable
        title="Samples"
        columns={columns}
        data={samples}
      />
      <ReferenceUploadCard
        userId={userId}
        projectId={projectId}
        uploadType="SAMPLE"
        title="Upload New Samples"
        description="Add new FASTQ files to be analyzed."
      />
    </>
  );
}
