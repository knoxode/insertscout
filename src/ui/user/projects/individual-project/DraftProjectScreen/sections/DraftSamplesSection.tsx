"use client";

import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/ui/data-table/DataTable";
import { ReferenceUploadCard } from "@/components/references/ReferenceUploadCard";
import { ConfirmDeleteButton } from "@/ui/user/delete-button";
import { Badge } from "@/components/ui/badge";
import getHumanReadableFileSize from "@/lib/filesizehelpers";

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
      cell: ({ row }) => `${getHumanReadableFileSize(row.original.fileSizeBytes, 2)} MB`
    },
    {
      accessorKey: "createdAt",
      header: "Uploaded",
      cell: ({ row }) =>
        new Date(
          row.original.createdAt
        ).toLocaleString(),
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
                    {sample.id}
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
