import { NextRequest, NextResponse } from "next/server";
import { uploadReference } from "@/server/uploads/reference";
import type { ReferenceUploadType } from "@/server/uploads/reference";

export async function POST(req: NextRequest) {
  try {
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
        await uploadReference(userId, "GENOME_FASTA", files, {
          name,
          version: version ?? undefined,
          species: species ?? undefined,
        });
        break;
      }

      case "TDNA_FASTA": {
        await uploadReference(userId, "TDNA_FASTA", files, {
          name,
          version: version ?? undefined,
        });
        break;
      }

      case "GENOME_ANNOTATION": {
        const assemblyId = form.get("meta.assemblyId") as string;

        if (!assemblyId) {
          return NextResponse.json(
            { message: "assemblyId required for annotation upload" },
            { status: 400 }
          );
        }

        await uploadReference(userId, "GENOME_ANNOTATION", files, {
          name,
          version: version ?? undefined,
          assemblyId,
        });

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
