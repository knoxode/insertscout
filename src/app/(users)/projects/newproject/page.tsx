"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createProjectAction } from "@/src/server-actions/projects/createProject";
import { validateCreateProject } from "@/src/server-actions/validation/newproject";

type FormErrors = {
  name?: string;
  description?: string;
};

export default function NewProjectPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  function validateLive(nextName: string, nextDescription: string) {
    const result = validateCreateProject({
      name: nextName,
      description: nextDescription || null,
    });

    setErrors(result ?? {});
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-semibold text-white mb-2">Create a project</h1>
      <p className="text-sm text-neutral-400 mb-6">
        Projects group samples and references. You can add samples and references after creating the project.
      </p>

      <form
        action={async (formData) => {
          setSubmitting(true);

          const result = await createProjectAction(formData);

          if (result?.errors) {
            setErrors(result.errors);
            setSubmitting(false);
          }
        }}
        className="space-y-6 bg-neutral-900/70 border border-neutral-700 p-6 rounded-xl"
      >
        {/* NAME */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-neutral-300">
            Project name
          </label>
          <div className="mt-1">
            <input
              id="name"
              name="name"
              type="text"
              value={name}
              onChange={(e) => {
                const value = e.target.value;
                setName(value);
                validateLive(value, description);
              }}
              required
              disabled={submitting}
              className={`w-full rounded-md bg-neutral-800 border px-3 py-2 text-white focus:outline-none focus:ring-2 ${errors.name
                ? "border-red-500 focus:ring-red-500"
                : "border-neutral-700 focus:ring-indigo-500"
                }`}
              placeholder="e.g. Field samples - June run"
            />
          </div>

          {errors.name && (
            <p className="mt-1 text-sm text-red-400">{errors.name}</p>
          )}
        </div>

        {/* DESCRIPTION */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-neutral-300">
            Description (optional)
          </label>
          <div className="mt-1">
            <textarea
              id="description"
              name="description"
              rows={4}
              value={description}
              onChange={(e) => {
                const value = e.target.value;
                setDescription(value);
                validateLive(name, value);
              }}
              disabled={submitting}
              className={`w-full rounded-md bg-neutral-800 border px-3 py-2 text-white focus:outline-none focus:ring-2 ${errors.description
                ? "border-red-500 focus:ring-red-500"
                : "border-neutral-700 focus:ring-indigo-500"
                }`}
              placeholder="Notes about this project, samples, goals..."
            />
          </div>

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
              disabled={submitting || Object.keys(errors).length > 0}
              className="px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50"
            >
              {submitting ? "Creating…" : "Create project"}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-6 text-sm text-neutral-500">
        <strong className="text-neutral-200">Next steps</strong>
        <ul className="list-disc list-inside mt-2">
          <li>Add sample uploads for sequencing data or reads</li>
          <li>Upload a reference genome / annotation to run jobs</li>
          <li>Create your first job once you have samples and references</li>
        </ul>
      </div>
    </div>
  );
}
