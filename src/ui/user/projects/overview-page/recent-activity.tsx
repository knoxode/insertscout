import Link from "next/link";
import { RecentJobRow } from "@/src/lib/types/overview-page";
import { jobBadgeClass } from "@/src/lib/overview-helpers/helpers";
import { formatDateTime, formatShortDate, humanizeDuration } from "@/src/lib/timeHelpers/time-helpers";

export default function RecentJobsTable({ data }: { data: RecentJobRow[] }) {
  return (
    <div
      className="
      bg-neutral-900/70
      border border-neutral-700
      rounded-xl
      rounded-md overflow-hidden
    "
    >
      <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Recent Job Activity</h2>
        <Link href="/jobs" className="px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white">
          View all jobs
        </Link>
      </div>

      <div className="p-4">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="text-left text-neutral-400 text-xs uppercase">
              <th className="w-2/12 pb-2">Job</th>
              <th className="w-2/12 pb-2">Project</th>
              <th className="w-1/12 pb-2">Priority</th>
              <th className="w-1/12 pb-2">Status</th>
              <th className="w-1/12 pb-2">Started</th>
              <th className="w-1/12 pb-2">Finished</th>
              <th className="w-1/12 pb-2">Duration</th>
              <th className="w-2/12 pb-2">Worker</th>
              <th className="w-1/12 pb-2">Artifacts</th>
              <th className="w-12 pb-2"></th>
            </tr>
          </thead>

          <tbody>
            {data.length === 0 && (
              <tr>
                <td colSpan={10} className="py-8 text-center text-neutral-500">
                  No recent job activity.
                </td>
              </tr>
            )}

            {data.map((row) => (
              <tr key={row.jobId} className="border-t border-neutral-800">
                {/* Job column */}
                <td className="py-4 align-top">
                  <div className="font-medium text-neutral-100">
                    <Link href={`/jobs/${row.jobId}`} className="hover:underline">
                      {row.jobId}
                    </Link>
                  </div>
                  <div className="text-xs text-neutral-500 mt-1">
                    {row.sampleUploadId ? (
                      <span>Sample: {row.sampleUploadId}</span>
                    ) : (
                      <span className="text-neutral-600">No sample</span>
                    )}
                  </div>
                </td>

                {/* Project */}
                <td className="py-4 align-top">
                  <div className="text-neutral-100 font-medium">
                    {row.projectName ? (
                      <Link href={`/projects/${row.projectId}`} className="hover:underline">
                        {row.projectName}
                      </Link>
                    ) : (
                      <Link href={`/projects/${row.projectId}`} className="hover:underline">
                        {row.projectId}
                      </Link>
                    )}
                  </div>
                </td>

                {/* Priority */}
                <td className="py-4 align-top">
                  <div className="text-neutral-100 font-medium">{row.priority}</div>
                </td>

                {/* Status */}
                <td className="py-4 align-top">
                  <span className={jobBadgeClass(row.runStatus)}>{row.runStatus ?? "No runs"}</span>
                </td>

                {/* Started */}
                <td className="py-4 align-top">
                  <div className="text-neutral-400 text-sm">{formatShortDate(row.runStartedAt)}</div>
                  <div className="text-neutral-600 text-xs">{row.runStartedAt ? formatDateTime(row.runStartedAt) : ""}</div>
                </td>

                {/* Finished */}
                <td className="py-4 align-top">
                  <div className="text-neutral-400 text-sm">{formatShortDate(row.runFinishedAt)}</div>
                  <div className="text-neutral-600 text-xs">{row.runFinishedAt ? formatDateTime(row.runFinishedAt) : ""}</div>
                </td>

                {/* Duration */}
                <td className="py-4 align-top">
                  <div className="text-neutral-100 font-medium">{humanizeDuration(row.runDurationSeconds)}</div>
                </td>

                {/* Worker */}
                <td className="py-4 align-top">
                  <div className="text-neutral-100 text-sm">{row.runWorkerId ?? "—"}</div>
                </td>

                {/* Artifacts */}
                <td className="py-4 align-top">
                  <div className="text-neutral-100 font-medium">{row.runArtifactsCount ?? 0}</div>
                </td>

                {/* Actions / Logs */}
                <td className="py-4 align-top text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={`/jobs/${row.jobId}`}
                      className="text-sm px-3 py-1 rounded-md border border-neutral-700 hover:border-neutral-600"
                    >
                      View
                    </Link>

                    {row.runLogPath ? (
                      // If logPath is an internal path you might want to route differently.
                      <a
                        href={row.runLogPath}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm px-3 py-1 rounded-md border border-neutral-700 hover:border-neutral-600"
                      >
                        Logs
                      </a>
                    ) : (
                      <button className="text-sm px-3 py-1 rounded-md border border-neutral-800 text-neutral-600" disabled>
                        Logs
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
