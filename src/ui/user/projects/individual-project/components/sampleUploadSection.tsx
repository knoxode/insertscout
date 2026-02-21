"use client";

import { useState, useRef } from "react";
import Upload from "@/src/server-actions/upload";
import { Project } from "@/src/ui/user/projects/individual-project/types";

type Props = {
  project: Project;
};

export default function SampleUploadSection({ project }: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (formData: FormData) => {
    setError(null);
    setSuccess(null);
    setIsUploading(true);

    try {
      await Upload(project.id, "sample", `/projects/${project.id}`, formData);

      setSuccess("Upload successful.");
      fileInputRef.current?.value && (fileInputRef.current.value = "");

    } catch (err: any) {
      setError(err?.message || "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="bg-neutral-800/70 border border-neutral-700 rounded-xl">

      <div className="px-6 py-4 border-b border-neutral-800 flex justify-between items-center">
        <h2 className="text-lg text-white font-semibold">
          Upload Samples
        </h2>
      </div>

      <form action={handleSubmit} className="p-6 space-y-6">

        <div className="flex flex-col gap-3">
          <label className="text-sm text-neutral-400">
            Select one or more files
          </label>

          <input
            ref={fileInputRef}
            type="file"
            name="files"
            multiple
            required
            className="block w-full text-sm text-neutral-300
                       file:mr-4 file:py-2 file:px-4
                       file:rounded-md file:border-0
                       file:text-sm file:font-medium
                       file:bg-indigo-600 file:text-white
                       hover:file:bg-indigo-500"
          />

          <p className="text-xs text-neutral-500">
            Supported format is FASTQ. Max size limits apply.
          </p>
        </div>

        {error && (
          <div className="text-sm text-red-400 bg-red-900/20 border border-red-700 rounded-md p-3">
            {error}
          </div>
        )}

        {success && (
          <div className="text-sm text-green-400 bg-green-900/20 border border-green-700 rounded-md p-3">
            {success}
          </div>
        )}

        <div className="flex justify-end">
          <button
            disabled={isUploading}
            type="submit"
            className={`px-4 py-2 rounded-md text-sm text-white transition
              ${isUploading
                ? "bg-neutral-600 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-500"
              }`}
          >
            {isUploading ? "Uploading..." : "Upload Samples"}
          </button>
        </div>

      </form>
    </div>
  );
}
