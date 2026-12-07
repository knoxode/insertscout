import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/panel";
import {
  getAdminJobRunDetail,
  getCombinedReferenceForRun,
  getFailedJobsForCombinedReference,
} from "@insertscout/db/queries/admin";
import {
  retryReferenceRunsAction,
  retryRunAction,
} from "@/lib/admin/actions";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { statusPillClass } from "@/lib/presentation/status";
import { formatBytes } from "@insertscout/core/format/bytes";
import {
  durationSecondsBetween,
  formatDateTime,
  formatDuration,
} from "@/lib/timeHelpers/time-helpers";
import { storageProvider } from "@insertscout/storage";
import type { InsertionLocus } from "@insertscout/core/analysis/insertion";
import type { DetectionDiagnostics } from "@insertscout/core/analysis/detectionSummary";
import {
  parseInsertionLoci,
  parseManifestDiagnostics,
} from "@insertscout/core/analysis/runArtifacts";
import { DetectionRationale } from "@/ui/detection/DetectionRationale";

export const dynamic = "force-dynamic";

async function loadDetection(
  artifacts: Array<{ type: string; path: string }>,
): Promise<{
  insertions: InsertionLocus[];
  detection: DetectionDiagnostics | null;
}> {
  let insertions: InsertionLocus[] = [];
  let detection: DetectionDiagnostics | null = null;

  const insertionArtifact = artifacts.find((a) => a.type === "INSERTION_JSON");
  const manifestArtifact = artifacts.find((a) => a.type === "MANIFEST");

  if (insertionArtifact) {
    try {
      const raw = await storageProvider.readText(insertionArtifact.path);
      insertions = parseInsertionLoci(JSON.parse(raw));
    } catch {
      // A broken artifact should not hide the rest of the run detail.
    }
  }

  if (manifestArtifact) {
    try {
      const raw = await storageProvider.readText(manifestArtifact.path);
      detection = parseManifestDiagnostics(JSON.parse(raw));
    } catch {
      // Older manifests have no diagnostics.
    }
  }

  return { insertions, detection };
}

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ retried?: string }>;
};

export default async function AdminRunDetailPage({
  params,
  searchParams,
}: Props) {
  const { id } = await params;
  const query = await searchParams;

  const [run, combinedReference] = await Promise.all([
    getAdminJobRunDetail(id),
    getCombinedReferenceForRun(id),
  ]);

  if (!run) {
    notFound();
  }

  const failedJobIds = combinedReference
    ? await getFailedJobsForCombinedReference(combinedReference.id)
    : [];

  const { insertions, detection } =
    run.status === "COMPLETED"
      ? await loadDetection(run.artifacts)
      : { insertions: [], detection: null };

  const durationSeconds = durationSecondsBetween(
    run.startedAt,
    run.finishedAt,
  );

  return (
    <div className="space-y-6 p-8">
      <Link
        href="/admin/runs"
        className="text-sm text-neutral-400 hover:text-white"
      >
        ← Back to runs
      </Link>

      {query.retried ? (
        <Alert
          variant="success"
          className="border-emerald-800 bg-emerald-950/40 px-4 py-3 text-emerald-300"
        >
          Retry enqueued for {query.retried} run(s). The worker will pick it up
          shortly.{" "}
          <Link href="/admin/runs" className="underline">
            Back to all runs
          </Link>
        </Alert>
      ) : null}

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className={statusPillClass(run.status)}>
            {run.status}
          </span>
          <p className="text-xs uppercase tracking-widest text-neutral-500">
            Run {run.id}
          </p>
          <Link
            href={`/admin/logs?q=${encodeURIComponent(run.jobId)}&range=7d`}
            className="rounded-md border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-neutral-500 hover:text-white"
          >
            View logs
          </Link>
          {run.status === "COMPLETED" ? (
            <Link
              href={`/admin/runs/${run.id}/visualise`}
              className="rounded-md border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-neutral-500 hover:text-white"
            >
              Visualise results
            </Link>
          ) : null}
          {combinedReference?.status !== "FAILED" ? (
            <form action={retryRunAction}>
              <input type="hidden" name="jobId" value={run.jobId} />
              <input type="hidden" name="runId" value={run.id} />
              <button
                type="submit"
                className="rounded-md border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-neutral-500 hover:text-white"
              >
                Retry run
              </button>
            </form>
          ) : null}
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
            <Row label="Duration" value={formatDuration(durationSeconds)} />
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

      {combinedReference ? (
        <Card size="sm">
          <CardHeader>
            <CardTitle>Combined reference</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="ID" value={combinedReference.id} mono />
            <Row label="Status" value={combinedReference.status} />
            <Row
              label="Created"
              value={formatDateTime(combinedReference.createdAt)}
            />
            <Row
              label="Genome assembly"
              value={combinedReference.genomeAssemblyId}
              mono
            />
            <Row
              label="T-DNA assembly"
              value={combinedReference.plasmidAssemblyId}
              mono
            />

            {combinedReference.status === "FAILED" ? (
              <div className="space-y-3 pt-2">
                <p className="text-sm text-amber-300">
                  The cached combined reference is stuck in FAILED, so every
                  retry fails immediately. Rebuild it to retry this run.
                </p>
                <div className="flex flex-wrap gap-2">
                  <form action={retryRunAction}>
                    <input type="hidden" name="jobId" value={run.jobId} />
                    <input type="hidden" name="runId" value={run.id} />
                    <input
                      type="hidden"
                      name="combinedReferenceId"
                      value={combinedReference.id}
                    />
                    <button
                      type="submit"
                      className="rounded-md bg-chart-3 px-3 py-2 text-sm font-medium text-black hover:opacity-90"
                    >
                      Rebuild reference &amp; retry run
                    </button>
                  </form>

                  {failedJobIds.length > 1 ? (
                    <form action={retryReferenceRunsAction}>
                      <input type="hidden" name="runId" value={run.id} />
                      <input
                        type="hidden"
                        name="combinedReferenceId"
                        value={combinedReference.id}
                      />
                      <button
                        type="submit"
                        className="rounded-md border border-amber-700 px-3 py-2 text-sm font-medium text-amber-200 hover:bg-amber-950/40"
                      >
                        Retry all {failedJobIds.length} failed runs for this
                        reference
                      </button>
                    </form>
                  ) : null}
                </div>
                <p className="text-xs text-neutral-500">
                  If this fails again immediately, check the T-DNA FASTA for
                  multiple entries. The worker requires a single plasmid
                  sequence.
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {run.status === "COMPLETED" ? (
        <Card size="sm">
          <CardHeader>
            <CardTitle>Detection rationale</CardTitle>
          </CardHeader>
          <CardContent>
            <DetectionRationale
              insertions={insertions}
              detection={detection}
            />
          </CardContent>
        </Card>
      ) : null}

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
                        {formatBytes(artifact.sizeBytes)}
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
