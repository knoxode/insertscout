"use client";

import { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

import { RecentJobRow } from "@/lib/types/overview-page";
import { jobBadgeClass } from "@/lib/overview-helpers/helpers";

import {
  formatDateTime,
  formatShortDate,
  humanizeDuration,
} from "@/lib/timeHelpers/time-helpers";

export const recentJobsColumns: ColumnDef<RecentJobRow>[] = [
  {
    accessorKey: "sampleName",
    header: "Sample",
    cell: ({ row }) => (
      <div className="font-medium text-neutral-100 truncate">
        {row.original.sampleName}
      </div>
    ),
  },

  {
    accessorKey: "projectName",
    header: "Project",
    cell: ({ row }) => (
      <div className="text-neutral-100 font-medium truncate">
        {row.original.projectName}
      </div>
    ),
  },

  {
    accessorKey: "runStatus",
    header: "Status",
    cell: ({ row }) => {
      const status = row.original.runStatus;

      return (
        <span className={jobBadgeClass(status)}>
          {status ?? "No runs"}
        </span>
      );
    },
  },

  {
    accessorKey: "runStartedAt",
    header: "Started",
    cell: ({ row }) => {
      const value = row.original.runStartedAt;

      return (
        <div>
          <div className="text-neutral-400 text-sm">
            {formatShortDate(value)}
          </div>
          <div className="text-neutral-600 text-xs">
            {value ? formatDateTime(value) : ""}
          </div>
        </div>
      );
    },
  },

  {
    accessorKey: "runFinishedAt",
    header: "Finished",
    cell: ({ row }) => {
      const value = row.original.runFinishedAt;

      return (
        <div>
          <div className="text-neutral-400 text-sm">
            {formatShortDate(value)}
          </div>
          <div className="text-neutral-600 text-xs">
            {value ? formatDateTime(value) : ""}
          </div>
        </div>
      );
    },
  },

  {
    accessorKey: "runDurationSeconds",
    header: "Duration",
    cell: ({ row }) => (
      <div className="text-neutral-100 font-medium">
        {humanizeDuration(row.original.runDurationSeconds)}
      </div>
    ),
  },

  {
    accessorKey: "runArtifactsCount",
    header: "Artifacts",
    cell: ({ row }) => (
      <div className="text-neutral-100 font-medium">
        {row.original.runArtifactsCount ?? 0}
      </div>
    ),
  },
];
