import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDate } from "@/lib/timeHelpers/time-helpers";
import {
  projectStatusClass,
  statusLabel,
} from "@/lib/presentation/status";

type Props = {
  project: {
    id: string;
    name: string;
    description: string | null;
    createdAt: Date;
    status: string;
  };
};

export default function ProjectHeader({ project }: Props) {
  return (
    <Card className="overflow-hidden border-border/80 bg-card/40 backdrop-blur-[2px]">
      <CardHeader className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between px-6 py-5">
        {/* Left */}
        <div className="max-w-3xl space-y-3">
          <CardTitle className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {project.name}
          </CardTitle>

          <CardDescription className="text-base text-neutral-300">
            {project.description || "No description provided."}
          </CardDescription>

          <div className="text-sm text-neutral-500">
            Created {formatDate(project.createdAt)}
          </div>
        </div>

        {/* Right */}
        <div className="flex flex-col gap-4 text-sm md:text-right">
          <div>
            <div className="mb-1 text-xs uppercase tracking-wide text-neutral-400">
              Project state
            </div>
            <div
              className={`font-mono uppercase ${projectStatusClass(
                project.status
              )}`}
            >
              {statusLabel(project.status)}
            </div>
          </div>

          <div>
            <div className="mb-1 text-xs uppercase tracking-wide text-neutral-400">
              Project ID
            </div>
            <div className="font-mono break-all text-neutral-300">
              {project.id}
            </div>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}
