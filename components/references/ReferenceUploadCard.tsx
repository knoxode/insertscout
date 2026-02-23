"use client";

import { useState, useTransition } from "react";
import { uploadReference } from "@/src/server-actions/uploads/upload";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";

export function ReferenceUploadCard({
  userId,
  uploadType,
  title,
  description,
}: {
  userId: string;
  uploadType: "GENOME_FASTA" | "GENOME_ANNOTATION" | "TDNA_FASTA";
  title: string;
  description: string;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [isPending, startTransition] = useTransition();

  const handleUpload = () => {
    if (!files.length) return;

    startTransition(async () => {
      await uploadReference(userId, uploadType, files);
      setFiles([]);
    });
  };

  return (
    <section className="card border-dashed border-2 border-neutral-700 p-8 rounded-2xl space-y-6">
      <div className="flex items-center gap-3">
        <ArrowUpTrayIcon className="w-6 h-6 text-indigo-400" />
        <h3 className="text-xl font-semibold text-white">
          {title}
        </h3>
      </div>

      <p className="text-neutral-400 max-w-xl">
        {description}
      </p>

      <div className="flex items-center gap-4">
        <input
          type="file"
          multiple
          onChange={(e) =>
            setFiles(e.target.files ? Array.from(e.target.files) : [])
          }
          className="text-sm"
        />

        <button
          onClick={handleUpload}
          disabled={!files.length || isPending}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium transition-colors"
        >
          {isPending ? "Uploading..." : "Upload"}
        </button>
      </div>
    </section>
  );
}
