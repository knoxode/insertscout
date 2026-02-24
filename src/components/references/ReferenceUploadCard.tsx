"use client";

import { useEffect, useState } from "react";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";

type UploadType = "GENOME_FASTA" | "GENOME_ANNOTATION" | "TDNA_FASTA";

export function ReferenceUploadCard({
  userId,
  uploadType,
  title,
  description,
  assemblies = [],
}: {
  userId: string;
  uploadType: UploadType;
  title: string;
  description: string;
  assemblies?: { id: string, name: string, version: string }[];
}) {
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
      form.append("userId", userId);
      form.append("type", uploadType);

      form.append("meta.name", name);
      form.append("meta.version", version);

      // Species only applies to genome assemblies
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

      const text = await res.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        json = { raw: text };
      }

      if (!res.ok) {
        console.error("Upload error:", json);
        throw new Error(json?.message || "Upload failed");
      }

      // Reset form
      setFiles([]);
      setName("");
      setVersion("v1");
      setSpecies("");
      setAssemblyId(null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  /* ================================================
     Render
     ================================================ */
  return (
    <section className="card border-dashed border-2 border-neutral-700 p-8 rounded-2xl space-y-6">
      <div className="flex items-center gap-3">
        <ArrowUpTrayIcon className="w-6 h-6 text-indigo-400" />
        <h3 className="text-xl font-semibold text-white">{title}</h3>
      </div>

      <p className="text-neutral-400 max-w-xl">{description}</p>

      {/* Core metadata */}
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
