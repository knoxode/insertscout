import { type NextRequest, NextResponse } from "next/server";
import type { GenomeFastaMeta, TdnaFastaMeta, GenomeAnnotationMeta } from "@insertscout/core/uploads/types";
import type { ReferenceUploadType } from "@insertscout/db/operations/uploads";
import { findSimpleReferenceUserValidated } from "@insertscout/db/queries/primitives";
import { serializeError } from "@insertscout/logger";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const [{ getAuth }, { uploadReference }] = await Promise.all([
      import("@/lib/authentication/auth"),
      import("@insertscout/core/uploads/reference"),
    ]);

    const auth = getAuth();
    const session = await auth.api.getSession({ headers: req.headers });

    if (!session?.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const form = await req.formData();
    const type = form.get("type") as ReferenceUploadType;

    if (!type) {
      return NextResponse.json(
        { message: "Missing type" },
        { status: 400 }
      );
    }

    const files = form.getAll("files") as File[];

    if (!files.length) {
      return NextResponse.json(
        { message: "No files provided" },
        { status: 400 }
      );
    }

    // Shared metadata
    const name = form.get("meta.name") as string;
    const version = form.get("meta.version") as string | null;
    const species = form.get("meta.species") as string | null;

    if (!name?.trim()) {
      return NextResponse.json(
        { message: "Name is required" },
        { status: 400 }
      );
    }

    /* =====================================================
       Dispatch based on type
       ===================================================== */

    switch (type) {
      case "GENOME_FASTA": {
        const meta: GenomeFastaMeta = { name };

        if (version) meta.version = version;
        if (species) meta.species = species;

        await uploadReference(userId, "GENOME_FASTA", files, meta);
        break;
      }

      case "TDNA_FASTA": {
        const meta: TdnaFastaMeta = { name };

        if (version) meta.version = version;

        await uploadReference(userId, "TDNA_FASTA", files, meta);
        break;
      }

      case "GENOME_ANNOTATION": {
        const assemblyId = String(form.get("meta.assemblyId") ?? "").trim();

        if (!assemblyId) {
          return NextResponse.json(
            { message: "An annotation requires a genome assembly" },
            { status: 400 }
          );
        }

        const assembly = await findSimpleReferenceUserValidated(
          assemblyId,
          userId
        );

        if (!assembly) {
          return NextResponse.json(
            { message: "Genome assembly not found" },
            { status: 404 }
          );
        }

        const meta: GenomeAnnotationMeta = {
          name,
          assemblyId,
        };

        if (version) meta.version = version;

        await uploadReference(userId, "GENOME_ANNOTATION", files, meta);

        break;
      }

      default:
        return NextResponse.json(
          { message: "Invalid upload type" },
          { status: 400 }
        );
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    const error = err as { code?: string; message?: string; cause?: unknown };

    // Duplicate uploads are a normal retry, not a server failure. The core
    // layer raises a typed conflict; the unique index can still fire on a
    // concurrent retry, so map that too.
    if (error.code === "REFERENCE_ALREADY_UPLOADED" || isUniqueViolation(err)) {
      return NextResponse.json(
        {
          message:
            error.code === "REFERENCE_ALREADY_UPLOADED"
              ? error.message
              : "This file has already been uploaded. Delete the existing reference before uploading it again.",
          code: "REFERENCE_ALREADY_UPLOADED",
        },
        { status: 409 }
      );
    }

    logger.error({ err: serializeError(err) }, "Reference upload failed");
    return NextResponse.json(
      { message: error.message || "Upload failed" },
      { status: 500 }
    );
  }
}

/** Drizzle wraps pg errors, so walk the cause chain for SQLSTATE 23505. */
function isUniqueViolation(err: unknown): boolean {
  let current = err as
    | { code?: string; constraint?: string; cause?: unknown }
    | undefined;

  while (current) {
    if (current.code === "23505") {
      // Only checksum collisions mean "identical file"; other uniqueness
      // failures are still real errors.
      return !current.constraint || current.constraint.includes("checksum");
    }
    current = current.cause as typeof current;
  }

  return false;
}
