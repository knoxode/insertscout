import type { DraftProjectDTO } from "@/src/server/queries/getDraftProjectAggregate";

type Props = {
  project: DraftProjectDTO["project"];
};

export default function ProjectHeader({ project }: Props) {
  return (
    <header className="relative mb-12">
      {/* Lifted surface */}
      <div className="page-top-banner">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">

          {/* Left */}
          <div className="space-y-4 max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-white">
              {project.name}
            </h1>

            <p className="text-lg md:text-xl text-neutral-300 leading-relaxed">
              {project.description || "No description provided."}
            </p>

            <div className="text-sm text-neutral-500">
              Created {new Date(project.createdAt).toLocaleDateString()}
            </div>
          </div>

          {/* Right */}
          <div className="text-sm text-neutral-500 md:text-right break-all max-w-md">
            <div className="uppercase tracking-wide text-xs text-neutral-400 mb-1">
              Project ID
            </div>
            <div className="font-mono text-neutral-300">
              {project.id}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
