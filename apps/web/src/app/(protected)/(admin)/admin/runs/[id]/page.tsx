import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminJobRunDetail } from "@insertscout/db/queries/admin";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { jobBadgeClass } from "@/lib/overview-helpers/helpers";
import {
  formatDateTime,
  humanizeDuration,
} from "@/lib/timeHelpers/time-helpers";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminRunDetailPage({ params }: Props) {
  const { id } = await params;
  const run = await getAdminJobRunDetail(id);

  if (!run) {
    notFound();
  }

  const durationSeconds = run.finishedAt
    ? Math.max(
        0,
        Math.round((run.finishedAt.getTime() - run.startedAt.getTime()) / 1000),
      )
    : null;

  return (
    <div className="space-y-6 p-8">
      <Link
        href="/admin/runs"
        className="text-sm text-neutral-400 hover:text-white"
      >
        ← Back to runs
      </Link>

      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <span className={jobBadgeClass(run.status)}>{run.status}</span>
          <p className="text-xs uppercase tracking-widest text-neutral-500">
            Run {run.id}
          </p>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">
          {run.sampleName}
        </h1>
        <p className="text-neutral-400">
          {run.projectName} · {run.userName} ({run.userEmail})
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card size="sm">
          <CardHeader>
            <CardTitle>Run</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Job ID" value={run.jobId} mono />
            <Row label="Job status" value={run.jobStatus} />
            <Row label="Worker" value={run.workerId} mono />
            <Row label="Started" value={formatDateTime(run.startedAt)} />
            <Row label="Finished" value={formatDateTime(run.finishedAt)} />
            <Row label="Duration" value={humanizeDuration(durationSeconds)} />
            <Row label="Heartbeat" value={formatDateTime(run.heartbeatAt)} />
            <Row
              label="Exit code"
              value={run.exitCode == null ? "—" : String(run.exitCode)}
            />
            <Row label="Log path" value={run.logPath ?? "—"} mono />
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle>References</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Project" value={run.projectName} />
            <Row label="Project ID" value={run.projectId} mono />
            <Row label="User" value={`${run.userName} (${run.userEmail})`} />
            <Row label="Genome assembly" value={run.genomeAssemblyId} mono />
            <Row
              label="T-DNA assembly"
              value={run.tdnaAssemblyId ?? "—"}
              mono
            />
            <Row label="Annotation" value={run.annotationId ?? "—"} mono />
            <Row
              label="Parameters"
              value={JSON.stringify(run.jobParameters)}
              mono
            />
          </CardContent>
        </Card>
      </div>

      {run.errorMessage ? (
        <Card size="sm">
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap break-words text-sm text-red-400">
              {run.errorMessage}
            </pre>
          </CardContent>
        </Card>
      ) : null}

      <Card size="sm">
        <CardHeader>
          <CardTitle>Artifacts ({run.artifacts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {run.artifacts.length === 0 ? (
            <p className="text-sm text-neutral-400">No artifacts recorded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-widest text-neutral-500">
                  <tr>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Path</th>
                    <th className="py-2 pr-4">Size</th>
                    <th className="py-2">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {run.artifacts.map((artifact) => (
                    <tr
                      key={artifact.id}
                      className="border-t border-neutral-800"
                    >
                      <td className="py-2 pr-4">{artifact.type}</td>
                      <td className="py-2 pr-4 font-mono text-xs break-all">
                        {artifact.path}
                      </td>
                      <td className="py-2 pr-4">
                        {artifact.sizeBytes == null
                          ? "—"
                          : `${artifact.sizeBytes} B`}
                      </td>
                      <td className="py-2">
                        {formatDateTime(artifact.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Row({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-neutral-800/60 pb-2 last:border-0 last:pb-0">
      <span className="text-neutral-500">{label}</span>
      <span className={`text-right ${mono ? "font-mono text-xs break-all" : ""}`}>
        {value}
      </span>
    </div>
  );
}
