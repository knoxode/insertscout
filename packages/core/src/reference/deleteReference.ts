import {
  findOwnedAnnotationForDeletion,
  findOwnedAssemblyForDeletion,
  getAnnotationUsage,
  getAssemblyUsage,
  hardDeleteAnnotation,
  hardDeleteAssembly,
  softDeleteAnnotation,
  softDeleteAssembly,
} from "./deletionOperations";
import { logger } from "@insertscout/logger";
import { storageProvider } from "@insertscout/storage";

export type ReferenceKind = "assembly" | "annotation";

export type ReferenceDeletionResult =
  | {
      status: "deleted";
      /** "hard" removes files; "soft" keeps them for project history. */
      mode: "hard" | "soft";
      filesRemoved: number;
    }
  | { status: "not_found" }
  | { status: "locked" };

type DeleteReferenceArgs = {
  kind: ReferenceKind;
  id: string;
  userId: string;
};

async function removeStoredFiles(paths: string[]) {
  let filesRemoved = 0;

  for (const path of new Set(paths)) {
    try {
      await storageProvider.delete(path);
      filesRemoved += 1;
    } catch (err) {
      logger.warn(
        { event: "reference.file.delete.failed", path, err },
        "Reference row deleted, but stored file removal failed",
      );
    }
  }

  return filesRemoved;
}

export async function deleteReference({
  kind,
  id,
  userId,
}: DeleteReferenceArgs): Promise<ReferenceDeletionResult> {
  const startTime = Date.now();

  if (kind === "assembly") {
    const assembly = await findOwnedAssemblyForDeletion(id, userId);

    if (!assembly) return { status: "not_found" };
    if (assembly.isLocked) return { status: "locked" };

    const usage = await getAssemblyUsage(id);

    if (usage.projectCount > 0 || usage.jobCount > 0) {
      await softDeleteAssembly(id);

      logger.info(
        {
          event: "reference.delete.soft",
          kind,
          referenceId: id,
          userId,
          usage,
          durationMs: Date.now() - startTime,
        },
        "Reference hidden, retained for project history",
      );

      return { status: "deleted", mode: "soft", filesRemoved: 0 };
    }

    const deleted = await hardDeleteAssembly(id);

    if (!deleted) return { status: "not_found" };

    const filesRemoved = await removeStoredFiles(deleted.paths);

    logger.info(
      {
        event: "reference.delete.hard",
        kind,
        referenceId: id,
        userId,
        filesRemoved,
        durationMs: Date.now() - startTime,
      },
      "Reference deleted",
    );

    return { status: "deleted", mode: "hard", filesRemoved };
  }

  const annotation = await findOwnedAnnotationForDeletion(id, userId);

  if (!annotation) return { status: "not_found" };

  const usage = await getAnnotationUsage(id);

  if (usage.projectCount > 0 || usage.jobCount > 0) {
    await softDeleteAnnotation(id);

    logger.info(
      {
        event: "reference.delete.soft",
        kind,
        referenceId: id,
        userId,
        usage,
        durationMs: Date.now() - startTime,
      },
      "Reference hidden, retained for project history",
    );

    return { status: "deleted", mode: "soft", filesRemoved: 0 };
  }

  const deleted = await hardDeleteAnnotation(id);

  if (!deleted) return { status: "not_found" };

  const filesRemoved = await removeStoredFiles(deleted.paths);

  logger.info(
    {
      event: "reference.delete.hard",
      kind,
      referenceId: id,
      userId,
      filesRemoved,
      durationMs: Date.now() - startTime,
    },
    "Reference deleted",
  );

  return { status: "deleted", mode: "hard", filesRemoved };
}
