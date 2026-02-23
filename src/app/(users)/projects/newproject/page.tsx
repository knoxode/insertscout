"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createProjectAction } from "@/src/server-actions/projects/createProject";

type FormErrors = {
  name?: string;
  description?: string;
};

export default function NewProjectPage() {
  const router = useRouter();

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="page-header">
        Create a project
      </h1>

      <p className="page-subheading">
        Projects group samples and references. You can add samples and references after creating the project.
      </p>

      <form
        action={async (formData) => {
          setSubmitting(true);
          setErrors({});

          const result = await createProjectAction(formData);

          if (result?.errors) {
            setErrors(result.errors);
            setSubmitting(false);
          }
        }}
        className="space-y-6 card"
      >
        {/* NAME */}
        <div>
          <label htmlFor="name" className="page-regular-text">
            Project name
          </label>

          <input
            id="name"
            name="name"
            type="text"
            required
            disabled={submitting}
            className={`mt-1 w-full rounded-md bg-neutral-800 border px-3 py-2 text-white focus:outline-none focus:ring-2 ${errors.name
              ? "border-red-500 focus:ring-red-500"
              : "border-neutral-700 focus:ring-indigo-500"
              }`}
            placeholder="e.g. Field samples - June run"
          />

          {errors.name && (
            <p className="mt-1 text-sm text-red-400">{errors.name}</p>
          )}
        </div>

        {/* DESCRIPTION */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-neutral-300">
            Description (optional)
          </label>

          <textarea
            id="description"
            name="description"
            rows={4}
            disabled={submitting}
            className={`mt-1 w-full rounded-md bg-neutral-800 border px-3 py-2 text-white focus:outline-none focus:ring-2 ${errors.description
              ? "border-red-500 focus:ring-red-500"
              : "border-neutral-700 focus:ring-indigo-500"
              }`}
            placeholder="Notes about this project, samples, goals..."
          />

          {errors.description && (
            <p className="mt-1 text-sm text-red-400">{errors.description}</p>
          )}
        </div>

        <div className="flex items-center justify-between">
          <div className="text-sm text-neutral-400">
            You can add samples and references after creating the project.
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.back()}
              disabled={submitting}
              className="px-3 py-1 rounded-md border border-neutral-700 text-neutral-300 hover:border-neutral-600"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50"
            >
              {submitting ? "Creating…" : "Create project"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
