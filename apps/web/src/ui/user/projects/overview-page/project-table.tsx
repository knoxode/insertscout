"use client";

import Link from "next/link";
import { DataTable } from "@/ui/data-table/DataTable";
import { projectColumns } from "./projects-columns";
import { ProjectSummary } from "@insertscout/core/types";

type Props = {
  projects: ProjectSummary[];
  page: number;
  pageSize: number;
  totalCount: number;
};

export default function ProjectsTable({ projects }: Props) {
  const hasProjects = projects.length > 0;

  return (
    <div className="bg-neutral-900/70 border border-neutral-700 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-neutral-800 flex justify-between items-start">
        <div className="flex flex-col">
          <h2 className="text-lg font-semibold">Active Projects</h2>
          <p className="text-sm text-neutral-400 mt-1">
            Manage and monitor your current analysis runs
          </p>
        </div>

        <Link
          href="/projects/newproject"
          className="px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white"
        >
          + New Project
        </Link>
      </div>

      <div className="p-4">
        {hasProjects ? (
          <DataTable columns={projectColumns} data={projects} />
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center text-neutral-400">
            <p className="text-sm">
              No projects yet.
            </p>
            <p className="text-sm mt-1">
              All analyses start with the creation of a project.
            </p>
            <p className="text-sm mt-1">
              Click “New Project” to get started.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
