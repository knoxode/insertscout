import { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { ProjectSummary } from "@/lib/types/overview-page";
import { jobBadgeClass } from "@/lib/overview-helpers/helpers";
import { formatShortDate } from "@/lib/timeHelpers/time-helpers";

export const projectColumns: ColumnDef<ProjectSummary>[] = [
  {
    accessorKey: "name",
    header: "Project",
    cell: ({ row }) => {
      const p = row.original;

      return (
        <div>
          <div className="font-medium text-neutral-100">{p.name}</div>
          {p.description && (
            <div className="text-xs text-neutral-500 mt-1">
              {p.description}
            </div>
          )}
        </div>
      );
    },
  },

  {
    accessorKey: "sampleCount",
    header: "Samples",
    cell: ({ row }) => (
      <div className="text-neutral-100 font-medium">
        {row.original.sampleCount}
      </div>
    ),
  },

  {
    accessorKey: "latestJobStatus",
    header: "Latest Job",
    cell: ({ row }) => {
      const status = row.original.latestJobStatus;

      return (
        <span className={jobBadgeClass(status)}>
          {status ?? "—"}
        </span>
      );
    },
  },

  {
    accessorKey: "latestJobStartedAt",
    header: "Last Run",
    cell: ({ row }) => {
      const date = row.original.latestJobStartedAt;

      return (
        <div className="text-neutral-400 text-sm">
          {date ? formatShortDate(date) : "—"}
        </div>
      );
    },
  },

  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) => (
      <div className="text-neutral-400 text-sm">
        {formatShortDate(row.original.createdAt)}
      </div>
    ),
  },

  {
    id: "actions",
    header: "",
    cell: ({ row }) => (
      <div className="text-right">
        <Link
          href={`/projects/${row.original.id}`}
          className="text-sm px-3 py-1 rounded-md border border-neutral-700 hover:border-neutral-600"
        >
          View
        </Link>
      </div>
    ),
  },
];
