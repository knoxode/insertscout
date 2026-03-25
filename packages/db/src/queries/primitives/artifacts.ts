import { db } from "../../db";
import { artifacts } from "../../schema";

import { inArray } from "drizzle-orm";

export async function findArtifactsByRunIds(runIds: string[]) {
  const rows = await db.query.artifacts.findMany({
    where: inArray(artifacts.jobRunId, runIds),
  });

  const map = new Map<string, typeof rows>();

  for (const row of rows) {
    const bucket = map.get(row.jobRunId) ?? [];
    bucket.push(row);
    map.set(row.jobRunId, bucket);
  }

  return map;
}

