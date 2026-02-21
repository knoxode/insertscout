import { Project } from "@/src/ui/user/projects/individual-project/types";

type Props = {
  project: Project;
};

export default function ProjectHeader({ project }: Props) {
  return (
    <div className="border-b border-neutral-800 pb-6 mb-6 flex flex-col gap-4 md:flex-row md:justify-between">

      {/* Left: Project Identity */}
      <div className="space-y-3">
        <h1 className="text-5xl font-semibold tracking-tight text-white">
          {project.name}
        </h1>

        <p className="max-w-2xl text-2xl text-neutral-400 leading-relaxed">
          {project.description || "No description provided."}
        </p>

        <span className="text-sm text-gray-600">
          Created {new Date(project.createdAt).toLocaleDateString()}
        </span>
      </div>

      {/* Right: Unique ID */}
      <div className="md:self-end text-sm text-gray-700">
        Unique Project Identifier: {project.id}
      </div>

    </div>
  );
}
