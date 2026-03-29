"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type UploadType = "GENOME_FASTA" | "GENOME_ANNOTATION" | "TDNA_FASTA" | "SAMPLE";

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
  assemblies?: { id: string; name: string; version: string }[];
}) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [version, setVersion] = useState("v1");
  const [species, setSpecies] = useState("");
  const [assemblyId, setAssemblyId] = useState<string | null>(null);

  const validateMetadata = () => {
    if (!files.length) {
      setError("Please select at least one file.");
      return false;
    }

    if (uploadType === "SAMPLE") {
      if (!projectId) {
        setError("Missing Project Context.");
        return false;
      }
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

  const handleUpload = async () => {
    setError(null);
    if (!validateMetadata()) return;

    setLoading(true);

    try {
      const form = new FormData();

      if (uploadType === "SAMPLE") {
        if (!userId) throw new Error("No userId provided.");
        if (!projectId) throw new Error("No projectId provided.");

        form.append("userId", userId);
        form.append("projectId", projectId);
        form.append("type", "SAMPLE");

        for (const f of files) form.append("files", f);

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
        if (!userId) throw new Error("No userId provided.");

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

        for (const f of files) form.append("files", f);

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

  return (
    <Card className="overflow-hidden border-border/80 bg-card/70 backdrop-blur-[2px]">
      <CardHeader className="space-y-3 border-b border-border/60 px-6 py-5">
        <div className="flex items-center gap-3">
          <ArrowUpTrayIcon className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-xl">{title}</CardTitle>
        </div>
        <CardDescription className="max-w-2xl">{description}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6 px-6 py-6">
        {uploadType !== "SAMPLE" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name"
            />

            <Input
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="Version (e.g. v1)"
            />

            {uploadType === "GENOME_FASTA" && (
              <Input
                value={species}
                onChange={(e) => setSpecies(e.target.value)}
                placeholder="Species (optional)"
              />
            )}
          </div>
        )}

        {uploadType === "GENOME_ANNOTATION" && (
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">Assembly</label>
            <select
              value={assemblyId ?? ""}
              onChange={(e) => setAssemblyId(e.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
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

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <input
            id="file-input"
            type="file"
            multiple
            onChange={(e) =>
              setFiles(e.target.files ? Array.from(e.target.files) : [])
            }
            className="sr-only"
          />

          <Button asChild variant="outline" className="justify-start">
            <label htmlFor="file-input" className="cursor-pointer">
              {files.length ? `${files.length} file(s) selected` : "Choose files"}
            </label>
          </Button>

          <Button onClick={handleUpload} disabled={loading} variant="subtle">
            {loading ? "Uploading..." : "Upload"}
          </Button>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
