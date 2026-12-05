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
  } catch (err: any) {
    logger.error({ err: serializeError(err) }, "Reference upload failed");
    return NextResponse.json(
      { message: err.message || "Upload failed" },
      { status: 500 }
    );
  }
}
