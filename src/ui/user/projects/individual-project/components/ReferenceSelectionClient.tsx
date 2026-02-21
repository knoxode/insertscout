"use client";

import { useState } from "react";

type Assembly = {
  id: string;
  name: string;
  version: string;
};

type Annotation = {
  id: string;
  name: string;
  assemblyId: string;
};

type Props = {
  projectId: string;
  assemblies: Assembly[];
  annotations: Annotation[];
};

export default function ReferenceSelectionClient({
  projectId,
  assemblies,
  annotations,
}: Props) {
  const [assemblyId, setAssemblyId] = useState<string | null>(null);
  const [annotationId, setAnnotationId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredAnnotations = assemblyId
    ? annotations.filter((a) => a.assemblyId === assemblyId)
    : [];

  const handleSubmit = async () => {
    if (!assemblyId || !annotationId) return;

    setIsSubmitting(true);

  };

  return (
    <div className="space-y-6">
      {/* Assembly Dropdown */}
      <div>
        <label className="block text-sm text-neutral-400 mb-2">
          Genome Assembly
        </label>

        <select
          value={assemblyId ?? ""}
          onChange={(e) => {
            setAssemblyId(e.target.value);
            setAnnotationId(null); // reset annotation
          }}
          className="w-full rounded-md bg-neutral-900 border border-neutral-700 p-2 text-white"
        >
          <option value="">Select assembly</option>
          {assemblies.map((assembly) => (
            <option key={assembly.id} value={assembly.id}>
              {assembly.name} ({assembly.version})
            </option>
          ))}
        </select>
      </div>

      {/* Annotation Dropdown */}
      <div>
        <label className="block text-sm text-neutral-400 mb-2">
          Annotation
        </label>

        <select
          value={annotationId ?? ""}
          onChange={(e) => setAnnotationId(e.target.value)}
          disabled={!assemblyId}
          className="w-full rounded-md bg-neutral-900 border border-neutral-700 p-2 text-white disabled:opacity-50"
        >
          <option value="">Select annotation</option>
          {filteredAnnotations.map((annotation) => (
            <option key={annotation.id} value={annotation.id}>
              {annotation.name}
            </option>
          ))}
        </select>
      </div>

    </div>
  );
}
