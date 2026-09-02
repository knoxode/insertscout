import DraftSamplesSection from "./sections/DraftSamplesSection";
import DraftReferenceSection from "./sections/DraftReferenceSection";
import DraftStartSection from "./sections/DraftStartSection";

import type { DraftProjectDTO } from "@insertscout/core/project/getDraftProjectAggregate";
import type { AuthenticatedUser } from "@/ui/user/types";

type Props = {
  data: DraftProjectDTO;
  user: AuthenticatedUser;
};

export default function DraftProjectScreen({ data, user }: Props) {
  const samplesComplete = data.samples.length > 0;
  const referenceComplete = 
    Boolean(data.project.configuration?.genomeAssemblyId) && Boolean(data.project.configuration?.annotationId);
  const ready = data.readiness.isReady;

  const steps = [
    { label: "Upload Samples", done: samplesComplete },
    { label: "Configure Reference", done: referenceComplete },
    { label: "Start Analysis", done: ready },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">

      <DraftBanner />

      <SetupProgress steps={steps} />

      <div className="space-y-6">

        <StepCard
          title="Upload Samples"
          description="Upload FASTQ files for analysis. Uploaded files will appear in the below table."
          status={samplesComplete ? "complete" : "pending"}
        >
          <DraftSamplesSection
            userId={user.id}
            projectId={data.project.id}
            samples={data.samples}
          />
        </StepCard>

        <StepCard
          title="Configure Reference"
          description="Select genome assembly, annotation, and T-DNA reference"
          status={referenceComplete ? "complete" : "pending"}
        >
          <DraftReferenceSection
            projectId={data.project.id}
            configuration={data.project.configuration}
            options={data.selectableReferences}
          />
        </StepCard>

        <StepCard
          title="Start Analysis"
          description="When everything is ready, enqueue samples for processing"
          status={ready ? "complete" : "locked"}
        >
          <DraftStartSection
            projectId={data.project.id}
            readiness={data.readiness}
          />
        </StepCard>

      </div>
    </div>
  );
}

/* ----------------------------- Banner ----------------------------- */

function DraftBanner() {
  return (
    <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-5">
      <div className="flex items-center gap-3">
        <div className="text-yellow-400 font-semibold">
          Draft Project
        </div>
        <div className="text-sm text-neutral-400">
          Complete the setup steps below to start analysis.
        </div>
      </div>
    </div>
  );
}

/* --------------------------- Progress UI -------------------------- */

type ProgressStep = {
  label: string;
  done: boolean;
};

function SetupProgress({ steps }: { steps: ProgressStep[] }) {
  const completed = steps.filter((s) => s.done).length;

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-6 space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-neutral-200">
            Project Setup Progress
          </h2>

          <p className="text-xs text-neutral-400">
            Complete the steps below to start analysis
          </p>
        </div>

        <div className="text-xs text-neutral-400">
          {completed} / {steps.length} complete
        </div>
      </div>

      {/* Progress Indicator */}
      <div className="relative flex w-full">

        {steps.map((step, i) => {
          const isLast = i === steps.length - 1;

          return (
            <div
              key={step.label}
              className="relative flex-1 flex flex-col items-center text-center"
            >
              {/* Connector line */}
              {!isLast && (
                <div className="absolute top-[10px] left-1/2 w-full h-px bg-neutral-700 z-0" />
              )}

              {/* Checkmark */}
              <div
                className={`relative z-10 flex items-center justify-center h-5 w-5 rounded-full border
                  ${step.done
                    ? "bg-green-400 border-green-400 text-black"
                    : "bg-neutral-800 border-neutral-600 text-transparent"
                  }`}
              >
                ✓
              </div>

              {/* Label */}
              <span className="mt-2 text-xs text-neutral-400">
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}


/* ----------------------------- Step Card ---------------------------- */

type StepStatus = "complete" | "pending" | "locked";

type StepCardProps = {
  title: string;
  description: string;
  status: StepStatus;
  children: React.ReactNode;
};

function StepCard({
  title,
  description,
  status,
  children,
}: StepCardProps) {

  const statusLabel = {
    complete: "Complete",
    pending: "Incomplete",
    locked: "Locked",
  }[status];

  const statusColor = {
    complete: "text-green-400",
    pending: "text-yellow-400",
    locked: "text-neutral-500",
  }[status];

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-6 space-y-5">

      <div className="flex items-start justify-between">

        <div>
          <h2 className="text-lg font-semibold">
            {title}
          </h2>

          <p className="text-sm text-neutral-400 mt-1">
            {description}
          </p>
        </div>

        <span className={`text-sm font-medium ${statusColor}`}>
          {statusLabel}
        </span>

      </div>

      {children}

    </div>
  );
}
