import { storageProvider } from "@insertscout/storage";
import { findSingleArtifactUserValidated } from "@insertscout/db/queries/domain";
import {
  findCombinedReferenceUserValidated,
  findCombinedReferenceIndexUserValidated,
  findReferenceAssemblyByPathUserValidated,
  findReferenceAnnotationByPathUserValidated,
} from "@insertscout/db/queries/primitives";

export type FileRetrieveFailureReason =
  | "NOT_FOUND"
  | "UNAUTHORIZED"
  | "INVALID_NAMESPACE"
  | "INTERNAL_ERROR";

export type ApiFileRetrievalResult =
  | { ok: true; absolutePath: string }
  | {
    ok: false;
    reason: FileRetrieveFailureReason;
    message: string;
  };

export async function apiFileRetrieve(
  incomingRelativePath: string,
  key: string[],
  userId: string
): Promise<ApiFileRetrievalResult> {
  try {
    if (incomingRelativePath.startsWith("artifacts/")) {
      const validatedPath = await findSingleArtifactUserValidated(
        userId,
        incomingRelativePath
      );

      if (validatedPath === false) {
        return {
          ok: false,
          reason: "NOT_FOUND",
          message: "No artifact matched path or access was denied.",
        };
      }

      const absolute = storageProvider.getLocalPath(validatedPath);
      return { ok: true, absolutePath: absolute };
    }

    if (
      incomingRelativePath.startsWith("reference_assemblies/") ||
      incomingRelativePath.startsWith("tdna_constructs/")
    ) {
      const assembly = await findReferenceAssemblyByPathUserValidated(
        incomingRelativePath,
        userId
      );

      if (!assembly) {
        return {
          ok: false,
          reason: "NOT_FOUND",
          message: "No reference assembly matched path or access was denied.",
        };
      }

      const validatedPath =
        assembly.fastaPath === incomingRelativePath
          ? assembly.fastaPath
          : assembly.indexPath;

      if (!validatedPath) {
        return {
          ok: false,
          reason: "NOT_FOUND",
          message: "No reference assembly index matched path.",
        };
      }

      return {
        ok: true,
        absolutePath: storageProvider.getLocalPath(validatedPath),
      };
    }

    if (incomingRelativePath.startsWith("reference_annotations/")) {
      const annotation = await findReferenceAnnotationByPathUserValidated(
        incomingRelativePath,
        userId
      );

      if (!annotation) {
        return {
          ok: false,
          reason: "NOT_FOUND",
          message: "No reference annotation matched path or access was denied.",
        };
      }

      return {
        ok: true,
        absolutePath: storageProvider.getLocalPath(incomingRelativePath),
      };
    }

    if (incomingRelativePath.startsWith("combined_references/")) {
      const [namespace, , combinedReferenceId] = key;
      if (namespace !== "combined_references") {
        return {
          ok: false,
          reason: "INVALID_NAMESPACE",
          message: `Provided ${namespace}, not "combined_references"`,
        };
      }
      if (!combinedReferenceId) {
        return {
          ok: false,
          reason: "INTERNAL_ERROR",
          message: "No Combined Reference Id key provided.",
        }
      }

      let dbResult = null;

      if (incomingRelativePath.endsWith(".fasta")) {
        dbResult = await findCombinedReferenceUserValidated(combinedReferenceId, userId);
      } else if (incomingRelativePath.endsWith(".fasta.fai")) {
        dbResult = await findCombinedReferenceIndexUserValidated(combinedReferenceId, userId);
      }

      if (!dbResult) {
        return {
          ok: false,
          reason: "INTERNAL_ERROR",
          message: "Internal DB call failed.",
        };
      }

      if (!dbResult.ok) {
        return {
          ok: false,
          reason: dbResult.reason,
          message: dbResult.message,
        };
      }

      const absolutePath = storageProvider.getLocalPath(dbResult.path);

      if (!absolutePath) {
        return {
          ok: false,
          reason: "NOT_FOUND",
          message: "No combined reference matched path.",
        };
      }

      return { ok: true, absolutePath };
    }

    return {
      ok: false,
      reason: "INVALID_NAMESPACE",
      message: "Unknown storage namespace.",
    };
  } catch (err) {
    return {
      ok: false,
      reason: "INTERNAL_ERROR",
      message: err instanceof Error ? err.message : "Unexpected error",
    };
  }
}
