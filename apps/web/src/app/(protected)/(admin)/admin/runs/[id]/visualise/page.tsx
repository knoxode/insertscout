import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminJobRunDetail } from "@insertscout/db/queries/admin";
import getJBrowseData from "@insertscout/core/visualise/getJBrowseData";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAdmin } from "@/lib/admin/auth";
import { buildJBrowseConfigFromData } from "@/lib/services/jbrowseConfig";
import JBrowseCard from "@/ui/user/projects/visualise/JbrowseCard";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminVisualiseRunPage({ params }: Props) {
  await requireAdmin();

  const { id } = await params;
  const run = await getAdminJobRunDetail(id);

  if (!run) {
    notFound();
  }

  let viewer: React.ReactNode;

  try {
    const configData = await getJBrowseData(run.userId, run.jobId, {
      admin: true,
    });
    const { cfg, initialLocus, lociData } =
      buildJBrowseConfigFromData(configData);

    viewer = (
      <JBrowseCard
        config={cfg}
        allLoci={lociData}
        initialLoc={initialLocus}
        height={900}
        variant="dark"
      />
    );
  } catch (error) {
    viewer = (
      <Card size="sm">
        <CardHeader>
          <CardTitle>Viewer unavailable</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-neutral-400">
          <p>{error instanceof Error ? error.message : String(error)}</p>
          <p>
            This run needs a completed BAM, BAI, and insertionLoci.json to open
            in JBrowse.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 p-8">
      <Link
        href={`/admin/runs/${run.id}`}
        className="text-sm text-neutral-400 hover:text-white"
      >
        ← Back to run
      </Link>

      <header className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-neutral-500">
          Admin visualisation
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {run.sampleName}
        </h1>
        <p className="text-neutral-400">
          {run.projectName} · {run.userName} ({run.userEmail})
        </p>
        <p className="text-xs text-amber-300">
          Admin view — bypasses user-facing ownership scoping for inspection.
        </p>
      </header>

      {viewer}
    </div>
  );
}
