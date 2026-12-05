import type { db } from "./db";
import type { PgTransaction } from "drizzle-orm/pg-core";
import type { InferSelectModel, InferInsertModel } from "drizzle-orm";

import type {
  genomeAssemblies,
  genomeAnnotations,
  artifactType
} from "./schema";

export type GenomeAnnotationInsert = InferInsertModel<typeof genomeAnnotations>;
export type GenomeAnnotationRow = InferSelectModel<typeof genomeAnnotations>;
export type GenomeAssembly = InferSelectModel<typeof genomeAssemblies>;
export type ArtifactType = (typeof artifactType.enumValues)[number];

export type DbClient = typeof db;
export type DbTx = PgTransaction<any, any, any>;

export type DbExecutor = DbClient | DbTx;

export type AnalysisArtifact = {
  type: ArtifactType;
  path: string;
  sizeBytes: number;
};
