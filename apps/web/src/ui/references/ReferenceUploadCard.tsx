"use client";

import { useEffect, useState } from "react";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";
type UploadType = "GENOME_FASTA" | "GENOME_ANNOTATION" | "TDNA_FASTA" | "SAMPLE";

import { useRouter } from "next/navigation";

export function ReferenceUploadCard({
  userId,
  projectId,
  uploadType,
  title,
  description,
  assemblies = [],
}: {
  userId?: string;
  projectId?: string;
  uploadType: UploadType;
  title: string;
  description: string;
  assemblies?: { id: string, name: string, version: string }[];
}) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [version, setVersion] = useState("v1");
  const [species, setSpecies] = useState("");
  const [assemblyId, setAssemblyId] = useState<string | null>(null);

  /* ================================================
     Validation
     ================================================ */
  const validateMetadata = () => {
    if (!files.length) {
      setError("Please select at least one file.");
      return false;
    }

    if (uploadType === "SAMPLE") {
      if (!projectId) {
        setError("Missing Project Context.");
        return false;
      };
      return true;
    }

    if (!name.trim()) {
      setError("Please provide a name.");
      return false;
    }

    if (!version.trim()) {
      setError("Please provide a version.");
      return false;
    }

    if (uploadType === "GENOME_ANNOTATION" && !assemblyId) {
      setError("Please select an assembly for this annotation.");
      return false;
    }

    return true;
  };

  /* ================================================
     Upload Handler
     ================================================ */
  const handleUpload = async () => {
    setError(null);
    if (!validateMetadata()) return;

    setLoading(true);

    try {
      const form = new FormData();

      if (uploadType === "SAMPLE") {
        if (!userId) {
          throw new Error("No userId provided.");
        }

        form.append("userId", userId);
        if (!projectId) {
          throw new Error("No projectId provided.");
        }

        form.append("projectId", projectId);
        form.append("type", "SAMPLE"); // optional but recommended

        for (const f of files) {
          form.append("files", f);
        }

        const res = await fetch("/api/projects/upload-sample", {
          method: "POST",
          body: form,
        });

        if (!res.ok) {
          const json = await res.json();
          throw new Error(json?.message || "Upload failed");
        }

        router.refresh();
      } else {
        // REFERENCE FLOW (existing logic)
        if (!userId) {
          throw new Error("No userId provided.")
        }
        form.append("userId", userId);
        form.append("type", uploadType);
        form.append("meta.name", name);
        form.append("meta.version", version);

        if (uploadType === "GENOME_FASTA" && species.trim()) {
          form.append("meta.species", species);
        }

        if (uploadType === "GENOME_ANNOTATION") {
          form.append("meta.assemblyId", assemblyId!);
        }

        for (const f of files) {
          form.append("files", f);
        }

        const res = await fetch("/api/upload-reference", {
          method: "POST",
          body: form,
        });

        if (!res.ok) {
          const json = await res.json();
          throw new Error(json?.message || "Upload failed");
        }

        router.refresh();
      }

      // Reset state
      setFiles([]);
      setName("");
      setVersion("v1");
      setSpecies("");
      setAssemblyId(null);
    } catch (err: any) {
      setError(err.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  /* ================================================
     Render
     ================================================ */
  return (
    <section className="card border-2 border-neutral-700 p-8 rounded-2xl space-y-6">
      <div className="flex items-center gap-3">
        <ArrowUpTrayIcon className="w-6 h-6 text-indigo-400" />
        <h3 className="text-xl font-semibold text-white">{title}</h3>
      </div>

      <p className="text-neutral-400 max-w-xl">{description}</p>

      {/* Core metadata */}
      {uploadType !== "SAMPLE" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name"
              className="input"
            />

            <input
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="Version (e.g. v1)"
              className="input"
            />

            {/* Species only for genome assemblies */}
            {uploadType === "GENOME_FASTA" && (
              <input
                value={species}
                onChange={(e) => setSpecies(e.target.value)}
                placeholder="Species (optional)"
                className="input"
              />
            )}
          </div>
        </>
      )}

      {/* Annotation-specific assembly selector */}
      {uploadType === "GENOME_ANNOTATION" && (
        <div>
          <label className="text-sm text-neutral-400">Assembly</label>
          <select
            value={assemblyId ?? ""}
            onChange={(e) => setAssemblyId(e.target.value)}
            className="input mt-2"
          >
            <option value="">Select assembly...</option>
            {assemblies.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} — {a.version}
              </option>
            ))}
          </select>
        </div>
      )}
      {/* File selector + upload */}
      <div className="flex items-center gap-4">
        <input
          id="file-input"
          type="file"
          multiple
          onChange={(e) =>
            setFiles(e.target.files ? Array.from(e.target.files) : [])
          }
          className="sr-only"
        />

        <label
          htmlFor="file-input"
          className="px-4 py-2 rounded-lg border border-neutral-600 text-sm text-white cursor-pointer bg-neutral-900"
        >
          {files.length
            ? `${files.length} file(s) selected`
            : "Choose files"}
        </label>

        <button
          onClick={handleUpload}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium"
        >
          {loading ? "Uploading..." : "Upload"}
        </button>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
    </section>
  );
}
