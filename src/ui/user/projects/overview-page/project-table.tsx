"use client";

import Link from "next/link";
import { DataTable } from "@/ui/data-table/DataTable";
import { projectColumns } from "./projects-columns";
import { ProjectSummary } from "@/lib/types/overview-page";

type Props = {
  projects: ProjectSummary[],
  page: number,
  pageSize: number,
  totalCount: number
};

export default function ProjectsTable({
  projects,
  page,
  pageSize,
  totalCount
}: Props) {




  return (
    <div className="bg-neutral-900/70 border border-neutral-700 rounded-xl overflow-hidden">

      <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Active Projects</h2>

        <Link
          href="/projects/newproject"
          className="px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white"
        >
          + New Project
        </Link>
      </div>

      <div className="p-4">
        <DataTable
          columns={projectColumns}
          data={projects}
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
        />
      </div>

    </div>
  );
}
