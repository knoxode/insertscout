import { db } from "../../db";
import { projects } from "../../schema";
import { eq } from "drizzle-orm";

export async function findSingleProjectById(projectId: string) {
  return db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  });
}

export async function findProjectOwnedByUser(projectId: string, userId: string) {
  return db.query.projects.findFirst({
    where: (tbl, { and, eq }) =>
      and(
        eq(tbl.id, projectId),
        eq(tbl.userId, userId)
      ),
  });
}
