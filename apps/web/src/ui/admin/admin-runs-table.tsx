"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/DataTable";
import { jobBadgeClass } from "@/lib/overview-helpers/helpers";
import {
  formatDateTime,
  humanizeDuration,
} from "@/lib/timeHelpers/time-helpers";
import type { AdminRunRow } from "@insertscout/db/queries/admin";

const columns: ColumnDef<AdminRunRow>[] = [
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <span className={jobBadgeClass(row.original.status)}>
        {row.original.status}
      </span>
    ),
  },
  {
    accessorKey: "sampleName",
    header: "Sample",
    cell: ({ row }) => (
      <div className="max-w-[220px] truncate font-medium text-neutral-100">
        {row.original.sampleName}
      </div>
    ),
  },
  {
    accessorKey: "projectName",
    header: "Project",
    cell: ({ row }) => (
      <div className="max-w-[180px] truncate text-neutral-200">
        {row.original.projectName}
      </div>
    ),
  },
  {
    accessorKey: "userEmail",
    header: "User",
    cell: ({ row }) => (
      <div>
        <div className="text-sm text-neutral-100">{row.original.userName}</div>
        <div className="text-xs text-neutral-500">
          {row.original.userEmail}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "workerId",
    header: "Worker",
    cell: ({ row }) => (
      <span className="font-mono text-xs text-neutral-400">
        {row.original.workerId}
      </span>
    ),
  },
  {
    accessorKey: "startedAt",
    header: "Started",
    cell: ({ row }) => (
      <span className="text-sm text-neutral-400">
        {formatDateTime(row.original.startedAt)}
      </span>
    ),
  },
  {
    id: "duration",
    header: "Duration",
    cell: ({ row }) => {
      const { startedAt, finishedAt } = row.original;
      const seconds = finishedAt
        ? Math.max(
            0,
            Math.round((finishedAt.getTime() - startedAt.getTime()) / 1000),
          )
        : null;

      return <span>{humanizeDuration(seconds)}</span>;
    },
  },
  {
    accessorKey: "artifactCount",
    header: "Artifacts",
  },
  {
    id: "actions",
    header: "",
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <Link
          className="text-sm text-chart-3 hover:underline"
          href={`/admin/runs/${row.original.id}`}
        >
          View
        </Link>
        {row.original.status === "COMPLETED" ? (
          <Link
            className="text-sm text-chart-3 hover:underline"
            href={`/admin/runs/${row.original.id}/visualise`}
          >
            Visualise
          </Link>
        ) : null}
      </div>
    ),
  },
];

type Props = {
  runs: AdminRunRow[];
  title?: string;
  subtitle?: string;
};

export function AdminRunsTable({
  runs,
  title = "Job runs",
  subtitle,
}: Props) {
  return (
    <DataTable
      title={title}
      subtitle={subtitle}
      columns={columns}
      data={runs}
      emptyState={
        <p className="py-12 text-center text-sm text-neutral-400">
          No runs found.
        </p>
      }
    />
  );
}
