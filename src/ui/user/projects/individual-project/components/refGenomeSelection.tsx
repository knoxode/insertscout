import { db } from "@/src/lib/db";
import {
  genomeAssemblies,
  genomeAnnotations,
} from "@/src/db/schema";
import { eq } from "drizzle-orm";
import type { Project } from "@/src/ui/user/projects/individual-project/types";

import ReferenceSelectionClient from "./ReferenceSelectionClient";

type Props = {
  project: Project;
};

export default async function ReferenceSelectionCard({ project }: Props) {
  // Fetch all assemblies
  const assemblies = await db.select().from(genomeAssemblies);

  // Fetch all annotations
  const annotations = await db.select().from(genomeAnnotations);

  return (
    <div className="rounded-lg border border-neutral-800 p-4 mt-6 bg-neutral-800/70">
      <h2 className="text-xl font-semibold text-white mb-4">
        Reference Genome
      </h2>

      <ReferenceSelectionClient
        projectId={project.id}
        assemblies={assemblies}
        annotations={annotations}
      />
    </div>
  );
}
