import type { LogEntry } from "@/lib/logs";
import { logLevelClass } from "@/lib/presentation/status";
import { formatDateTime } from "@/lib/timeHelpers/time-helpers";

export function LogTable({ entries }: { entries: LogEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 px-6 py-12 text-center text-sm text-neutral-400">
        No log entries matched these filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-neutral-800 bg-neutral-900/40">
      <table className="w-full text-left text-sm">
        <thead className="text-xs uppercase tracking-widest text-neutral-500">
          <tr>
            <th className="px-4 py-3">Time</th>
            <th className="px-4 py-3">Level</th>
            <th className="px-4 py-3">Service</th>
            <th className="px-4 py-3">Message</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr
              key={entry.id}
              className="border-t border-neutral-800/80 align-top"
            >
              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-neutral-400">
                {formatDateTime(entry.time)}
              </td>
              <td className="px-4 py-3">
                <span className={logLevelClass(entry.level)}>
                  {entry.level}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-neutral-400">
                {entry.service}
              </td>
              <td className="px-4 py-3 text-neutral-200">
                <p className="whitespace-pre-wrap break-words">
                  {entry.message || <span className="text-neutral-500">—</span>}
                </p>
                {Object.keys(entry.fields).length > 0 ? (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs text-neutral-500 hover:text-neutral-300">
                      fields
                    </summary>
                    <pre className="mt-2 overflow-x-auto rounded bg-black/40 p-2 text-xs text-neutral-400">
                      {JSON.stringify(entry.fields, null, 2)}
                    </pre>
                  </details>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
