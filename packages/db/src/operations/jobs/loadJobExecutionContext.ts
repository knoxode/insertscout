import { db } from "../../db";
import { jobs } from "../../schema";
import { eq } from "drizzle-orm";
import type { GenomeAssembly } from "../../types";

export type JobExecutionContext = {
  genomeAssembly: GenomeAssembly;
  tdnaAssembly: GenomeAssembly | null;
  fastqPath: string;
  hasTdna: boolean;
  projectId: string;
  userId: string;
  parameters: Record<string, unknown>;
};

export async function loadJobExecutionContext(
  jobId: string
): Promise<JobExecutionContext> {
  const job = await db.query.jobs.findFirst({
    where: eq(jobs.id, jobId),
    with: {
      sampleUpload: true,
      genomeAssembly_genomeAssemblyId: true,
      genomeAssembly_tdnaAssemblyId: true,
      genomeAnnotation: true,
      project: true,
    },
  });

  if (!job) throw new Error(`Job ${jobId} not found`);
  if (!job.projectId) throw new Error(`Job ${jobId} missing projectId`);
  if (!job.project) throw new Error(`Job ${jobId} missing project`);
  if (!job.project.userId) throw new Error(`Project missing userId`);
  if (!job.sampleUpload) throw new Error(`Job ${jobId} missing sampleUpload`);
  if (!job.genomeAssembly_genomeAssemblyId) {
    throw new Error(`Job ${jobId} missing genomeAssembly`);
  }

  const hasTdna = Boolean(job.tdnaAssemblyId);

  if (hasTdna && !job.genomeAssembly_tdnaAssemblyId) {
    throw new Error(`Missing tdna assembly`);
  }

  // 🔑 materialise narrowed values
  const genomeAssembly = job.genomeAssembly_genomeAssemblyId;
  const tdnaAssembly = job.genomeAssembly_tdnaAssemblyId ?? null;
  const sampleUpload = job.sampleUpload;
  const project = job.project;

  return {
    genomeAssembly,
    tdnaAssembly,
    fastqPath: sampleUpload.storedPath,
    hasTdna,
    projectId: job.projectId,
    userId: project.userId,
    parameters: job.parametersJson as Record<string, unknown>,
  };
}

