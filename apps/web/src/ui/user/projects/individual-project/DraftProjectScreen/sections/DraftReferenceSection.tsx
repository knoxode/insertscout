"use client";

import { useState, useTransition } from "react";
import { updateProjectConfigurationAction } from "@/lib/services/updateProjectCfg";
import type { ProjectConfiguration } from "@insertscout/core/project/types";

type Props = {
  projectId: string;
  configuration: ProjectConfiguration;
  options: {
    genomeAssemblies: {
      id: string;
      name: string;
      version: string;
    }[];
    tdnaAssemblies: {
      id: string;
      name: string;
      version: string;
    }[];
    annotations: {
      id: string;
      name: string;
      version: string | null;
      assemblyId: string;
    }[];
  };
};

export default function DraftReferenceSection({
  projectId,
  configuration,
  options,
}: Props) {
  const [config, setConfig] =
    useState<ProjectConfiguration>(configuration);

  const [isPending, startTransition] = useTransition();

  function updateField<K extends keyof ProjectConfiguration>(
    key: K,
    value: ProjectConfiguration[K]
  ) {
    const next = { ...config, [key]: value };
    setConfig(next);

    startTransition(() => {
      updateProjectConfigurationAction(projectId, next);
    });
  }

  const filteredAnnotations = options.annotations.filter(
    (a) => a.assemblyId === config.genomeAssemblyId
  );

  return (
    <section className="card space-y-8">
      <header>
        <h2 className="card-header text-3xl font-semibold">
          Reference Selection
        </h2>
        <p className="text-bs text-neutral-400 mt-1">
          Select genome assembly, annotation, and T-DNA reference.
        </p>
      </header>

      <div className="grid gap-6 max-w-xl">
        {/* Genome Assembly */}
        <Field label="Genome Assembly">
          <select
            value={config.genomeAssemblyId ?? ""}
            disabled={isPending}
            onChange={(e) =>
              updateField("genomeAssemblyId", e.target.value || null)
            }
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100 shadow-sm outline-none focus:border-neutral-500 focus:ring-1 focus:ring-neutral-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">Select assembly</option>
            {options.genomeAssemblies.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.version})
              </option>
            ))}
          </select>
        </Field>

        {/* Annotation */}
        <Field label="Annotation">
          <select
            value={config.annotationId ?? ""}
            disabled={isPending || !config.genomeAssemblyId}
            onChange={(e) =>
              updateField("annotationId", e.target.value || null)
            }
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100 shadow-sm outline-none focus:border-neutral-500 focus:ring-1 focus:ring-neutral-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">
              {config.genomeAssemblyId
                ? "Select annotation"
                : "Select genome first"}
            </option>

            {filteredAnnotations.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.version ? ` (${a.version})` : ""}
              </option>
            ))}
          </select>
        </Field>

        {/* T-DNA */}
        <Field label="Ti Plasmid (optional)">
          <select
            value={config.tdnaAssemblyId ?? ""}
            disabled={isPending}
            onChange={(e) =>
              updateField("tdnaAssemblyId", e.target.value || null)
            }
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100 shadow-sm outline-none focus:border-neutral-500 focus:ring-1 focus:ring-neutral-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">Select Ti Plasmid</option>
            {options.tdnaAssemblies.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.version})
              </option>
            ))}
          </select>
          <p className="text-bs text-neutral-500">
            Providing a Ti Plasmid reference improves insertion site inference
            (an attempt to assemble Ti Plasmid aligning reads to infer insertion site internal structure
            is made in this case)
            and confidence of detected events.
          </p>
        </Field>
      </div>

      {isPending && (
        <p className="text-xs text-neutral-500">
          Updating configuration…
        </p>
      )}
    </section>
  );
}

/* ---------- Small Field Wrapper ---------- */

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[180px_1fr] items-start gap-4">
      <label className="dropdown-title pt-2">
        {label}
      </label>

      <div className="space-y-2">
        {children}
      </div>
    </div>
  );
}
