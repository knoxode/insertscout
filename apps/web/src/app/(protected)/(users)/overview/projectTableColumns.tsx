"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import type { RecentJobRow } from "@insertscout/core/types";

function formatDuration(seconds: number | null) {
  if (!seconds) return "—";

  const m = Math.floor(seconds / 60);
  const s = seconds % 60;

  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

export const jobColumns: ColumnDef<RecentJobRow>[] = [
  {
    header: "Sample",
    accessorKey: "sampleName",
    cell: ({ row }) => {
      const j = row.original;

      return (
        <div className="flex flex-col">
          <span className="font-medium text-white">
            {j.sampleName}
          </span>
          <span className="text-xs text-neutral-500">
            {j.projectName}
          </span>
        </div>
      );
    },
  },

  {
    header: "Status",
    accessorKey: "runStatus",
    cell: ({ row }) => {
      const status = row.original.runStatus;

      if (!status) {
        return (
          <Badge variant="outline" className="text-neutral-400">
            No runs
          </Badge>
        );
      }

      const color =
        status === "COMPLETED"
          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
          : status === "FAILED"
            ? "bg-red-500/10 text-red-400 border-red-500/30"
            : status === "RUNNING"
              ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/30"
              : "bg-neutral-500/10 text-neutral-400 border-neutral-500/30";

      return (
        <Badge variant="outline" className={color}>
          {status}
        </Badge>
      );
    },
  },

  {
    header: "Started",
    accessorKey: "runStartedAt",
    cell: ({ row }) => {
      const v = row.original.runStartedAt;
      if (!v) return <span className="text-neutral-500">—</span>;

      return (
        <span className="text-sm text-neutral-400">
          {new Date(v).toLocaleString()}
        </span>
      );
    },
  },

  {
    header: "Duration",
    accessorKey: "runDurationSeconds",
    cell: ({ row }) => (
      <span className="text-sm text-neutral-300">
        {formatDuration(row.original.runDurationSeconds)}
      </span>
    ),
  },

  {
    header: "Artifacts",
    accessorKey: "runArtifactsCount",
    cell: ({ row }) => (
      <span className="text-sm text-neutral-300">
        {row.original.runArtifactsCount}
      </span>
    ),
  },

  {
    id: "actions",
    header: "",
    cell: ({ row }) => (
      <a
        href={`/jobs/${row.original.jobId}`}
        className="text-sm text-indigo-400 hover:text-indigo-300"
      >
        View →
      </a>
    ),
  },
];
