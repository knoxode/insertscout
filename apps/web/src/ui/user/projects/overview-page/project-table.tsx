"use client";

import Link from "next/link";
import { DataTable } from "@/components/ui/DataTable";
import { projectColumns } from "@/ui/user/projects/overview-page/projects-columns";
import type { ProjectSummary } from "@insertscout/core/types";
import { Button } from "@/components/ui/button";

type Props = {
  projects: ProjectSummary[];
};

export default function ProjectsTableClient({ projects }: Props) {
  return (
    <DataTable
      title="Active Projects"
      subtitle="Manage and monitor your current analysis runs"
      headerAction={

        <Button asChild>
          <Link href="/projects/newproject">
            + New Project
          </Link>
        </Button>
      }
      columns={projectColumns}
      data={projects}
      emptyState={
        <div className="flex flex-col items-center justify-center py-16 text-center text-neutral-400">
          <p className="text-sm">No projects yet.</p>
          <p className="mt-1 text-sm">
            All analyses start with the creation of a project.
          </p>
          <p className="mt-1 text-sm">Click “New Project” to get started.</p>
        </div>
      }
    />
  );
}
