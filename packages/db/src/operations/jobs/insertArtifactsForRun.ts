import { db } from "../../db";
import { artifacts } from "../../schema";
import { eq } from "drizzle-orm";
import type { AnalysisArtifact } from "../../types";

export async function insertArtifactsForRunDB({
  jobRunId,
  artifactList,
}: {
  jobRunId: string;
  artifactList: AnalysisArtifact[];
}) {
  if (!artifactList.length) return;

  await db
    .delete(artifacts)
    .where(eq(artifacts.jobRunId, jobRunId));

  await db.insert(artifacts).values(
    artifactList.map((artifact) => ({
      jobRunId,
      type: artifact.type,
      path: artifact.path,
      sizeBytes: artifact.sizeBytes,
    }))
  );
}
