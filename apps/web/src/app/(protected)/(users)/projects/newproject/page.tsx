"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createProjectAction } from "@/lib/services/createProject";
import type { FormErrors } from "@insertscout/core/project/createProject";

export default function NewProjectPage() {
  const router = useRouter();

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="relative flex min-h-screen items-center justify-center px-6 py-10 font-sans">
      {/* Glass container */}
      <div
        className="
          w-full max-w-4xl
          rounded-3xl
          border border-white/15
          bg-white/5
          px-8 py-10
          shadow-2xl shadow-black/50
          backdrop-blur-2xl
          sm:px-12 sm:py-14
        "
      >
        <div className="space-y-8">
          {/* Header block */}
          <div className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Create a project
            </h1>

            <div className="max-w-3xl space-y-3 text-base leading-relaxed text-neutral-400">
              <p>
                Each analysis begins with the creation of projects. The purpose
                of projects is to ensure that your samples consistently get
                mapped to the correct genomic references.
              </p>
              <p>
                Once a project is created you will be redirected to that
                projects' page. It will also appear in your Dashboard under the
                &apos;Active Projects&apos; section.
              </p>
              <p>
                Once in your projects page, you will then be able to upload your
                nanopore reads and associate them with genomic and/or plasmid
                references.
              </p>
            </div>
          </div>

          <form
            action={async (formData) => {
              setSubmitting(true);
              setErrors({});

              const result = await createProjectAction(formData);

              if (result?.errors) {
                setErrors(result.errors);
                setSubmitting(false);
                return;
              }

              router.push("/dashboard");
            }}
            className="space-y-6"
          >
            {/* NAME */}
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-neutral-300"
              >
                Project name
              </label>

              <input
                id="name"
                name="name"
                type="text"
                required
                disabled={submitting}
                className={`mt-2 w-full rounded-xl border bg-neutral-900/70 px-4 py-3 text-white placeholder:text-neutral-500 outline-none transition focus:ring-2 ${
                  errors.name
                    ? "border-red-500 focus:ring-red-500/60"
                    : "border-white/10 focus:ring-indigo-500/60"
                }`}
                placeholder="e.g. SALK T-DNA insertion line - CS12345"
              />

              {errors.name && (
                <p className="mt-2 text-sm text-red-400">{errors.name}</p>
              )}
            </div>

            {/* DESCRIPTION */}
            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-neutral-300"
              >
                Description <span className="text-neutral-500">(optional)</span>
              </label>

              <textarea
                id="description"
                name="description"
                rows={5}
                disabled={submitting}
                className={`mt-2 w-full rounded-xl border bg-neutral-900/70 px-4 py-3 text-white placeholder:text-neutral-500 outline-none transition focus:ring-2 ${
                  errors.description
                    ? "border-red-500 focus:ring-red-500/60"
                    : "border-white/10 focus:ring-indigo-500/60"
                }`}
                placeholder="AT1G12345 KO Line"
              />

              {errors.description && (
                <p className="mt-2 text-sm text-red-400">
                  {errors.description}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-neutral-400">
                You can add samples and references after creating the project.
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => router.back()}
                  disabled={submitting}
                  className="
                    rounded-lg border border-white/10
                    bg-neutral-900/60 px-4 py-2
                    text-neutral-200 transition
                    hover:border-white/20 hover:bg-neutral-800/70
                    disabled:cursor-not-allowed disabled:opacity-50
                  "
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="
                    rounded-lg bg-chart-3 px-5 py-2
                    font-medium text-white transition
                    hover:bg-indigo-500
                    disabled:cursor-not-allowed disabled:opacity-50
                  "
                >
                  {submitting ? "Creating…" : "Create project"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
