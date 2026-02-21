import Link from "next/link";
import type { ProjectSummary } from "@/src/lib/types/overview-page";
import { jobBadgeClass } from "@/src/lib/overview-helpers/helpers";
import { formatShortDate } from "@/src/lib/timeHelpers/time-helpers";

export default function ProjectsTable({ data }: { data: ProjectSummary[] }) {
  return (
    <div className="
      bg-neutral-900/70
      border border-neutral-700
      rounded-xl
      rounded-md overflow-hidden
      ">
      <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Active Projects</h2>
        <Link href="/projects/newproject" className="px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white">
          + New Project
        </Link>
      </div>

      <div className="p-4">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="text-left text-neutral-400 text-xs uppercase">
              <th className="w-1/3 pb-2">Project</th>
              <th className="w-1/6 pb-2">Samples</th>
              <th className="w-1/6 pb-2">Latest Job</th>
              <th className="w-1/6 pb-2">Last Run</th>
              <th className="w-1/6 pb-2">Created</th>
              <th className="w-16 pb-2"></th>
            </tr>
          </thead>

          <tbody>
            {data.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-neutral-500">
                  No projects yet — <Link href="/projects/newproject" className="underline">create your first project</Link>.
                </td>
              </tr>
            )}

            {data.map((p) => (
              <tr key={p.id} className="border-t border-neutral-800">
                <td className="py-4 align-top">
                  <div className="font-medium text-neutral-100">{p.name}</div>
                  {p.description && <div className="text-xs text-neutral-500 mt-1">{p.description}</div>}
                </td>

                <td className="py-4 align-top">
                  <div className="text-neutral-100 font-medium">{p.sampleCount}</div>
                </td>

                <td className="py-4 align-top">
                  <span className={jobBadgeClass(p.latestJobStatus)}>
                    {p.latestJobStatus ?? "—"}
                  </span>
                </td>

                <td className="py-4 align-top">
                  <div className="text-neutral-400 text-sm">{p.latestJobStartedAt ? formatShortDate(p.latestJobStartedAt) : "—"}</div>
                </td>

                <td className="py-4 align-top">
                  <div className="text-neutral-400 text-sm">{formatShortDate(p.createdAt)}</div>
                </td>

                <td className="py-4 align-top text-right">
                  <Link href={`/projects/${p.id}`} className="text-sm px-3 py-1 rounded-md border border-neutral-700 hover:border-neutral-600">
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
