import { NextRequest, NextResponse } from "next/server";
import type { GenomeFastaMeta, TdnaFastaMeta, GenomeAnnotationMeta } from "@insertscout/core/uploads/types";
import type { ReferenceUploadType } from "@insertscout/db/operations/uploads";

export async function POST(req: NextRequest) {
  try {
    const [{ uploadReference }] = await Promise.all([
      import("@insertscout/core/uploads/reference")

    ]);
    const form = await req.formData();

    const userId = form.get("userId") as string;
    const type = form.get("type") as ReferenceUploadType;

    if (!userId || !type) {
      return NextResponse.json(
        { message: "Missing userId or type" },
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
        const assemblyId = form.get("meta.assemblyId") as string;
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
    console.error("Upload failed:", err);
    return NextResponse.json(
      { message: err.message || "Upload failed" },
      { status: 500 }
    );
  }
}
