import Link from "next/link";
import { RecentJobRow } from "@/lib/types/overview-page";
import { jobBadgeClass } from "@/lib/overview-helpers/helpers";
import {
  formatDateTime,
  formatShortDate,
  humanizeDuration,
} from "@/lib/timeHelpers/time-helpers";

export default function RecentJobsTable({
  data,
}: {
  data: RecentJobRow[];
}) {
  return (
    <div
      className="
        bg-neutral-900/70
        border border-neutral-700
        rounded-xl
        overflow-hidden
      "
    >
      <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Recent Job Activity</h2>
      </div>

      <div className="p-4">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="text-left text-neutral-400 text-xs uppercase">
              <th className="w-3/12 pb-2">Sample</th>
              <th className="w-2/12 pb-2">Project</th>
              <th className="w-1/12 pb-2">Status</th>
              <th className="w-2/12 pb-2">Started</th>
              <th className="w-2/12 pb-2">Finished</th>
              <th className="w-1/12 pb-2">Duration</th>
              <th className="w-1/12 pb-2">Artifacts</th>
              <th className="w-16 pb-2"></th>
            </tr>
          </thead>

          <tbody>
            {data.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="py-8 text-center text-neutral-500"
                >
                  No recent job activity.
                </td>
              </tr>
            )}

            {data.map((row) => (
              <tr key={row.jobId} className="border-t border-neutral-800">
                {/* Sample name (replaces job id column) */}
                <td className="py-4 align-top">
                  <div className="font-medium text-neutral-100 truncate">
                    {row.sampleName}
                  </div>
                </td>

                {/* Project */}
                <td className="py-4 align-top">
                  <div className="text-neutral-100 font-medium truncate">
                    {row.projectName}
                  </div>
                </td>

                {/* Status */}
                <td className="py-4 align-top">
                  <span className={jobBadgeClass(row.runStatus)}>
                    {row.runStatus ?? "No runs"}
                  </span>
                </td>

                {/* Started */}
                <td className="py-4 align-top">
                  <div className="text-neutral-400 text-sm">
                    {formatShortDate(row.runStartedAt)}
                  </div>
                  <div className="text-neutral-600 text-xs">
                    {row.runStartedAt
                      ? formatDateTime(row.runStartedAt)
                      : ""}
                  </div>
                </td>

                {/* Finished */}
                <td className="py-4 align-top">
                  <div className="text-neutral-400 text-sm">
                    {formatShortDate(row.runFinishedAt)}
                  </div>
                  <div className="text-neutral-600 text-xs">
                    {row.runFinishedAt
                      ? formatDateTime(row.runFinishedAt)
                      : ""}
                  </div>
                </td>

                {/* Duration */}
                <td className="py-4 align-top">
                  <div className="text-neutral-100 font-medium">
                    {humanizeDuration(row.runDurationSeconds)}
                  </div>
                </td>

                {/* Artifacts */}
                <td className="py-4 align-top">
                  <div className="text-neutral-100 font-medium">
                    {row.runArtifactsCount ?? 0}
                  </div>
                </td>

                {/* Actions */}
                <td className="py-4 align-top text-right">
                  <Link
                    href={`/jobs/${row.jobId}`}
                    className="text-sm px-3 py-1 rounded-md border border-neutral-700 hover:border-neutral-600"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
