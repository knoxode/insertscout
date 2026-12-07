import DraftSamplesSection from "./sections/DraftSamplesSection";
import DraftReferenceSection from "./sections/DraftReferenceSection";
import DraftStartSection from "./sections/DraftStartSection";
import { formatDate, formatDateTime } from "@/lib/timeHelpers/time-helpers";

import type { DraftProjectDTO } from "@insertscout/core/project/getDraftProjectAggregate";
import type { AuthenticatedUser } from "@/ui/user/types";

type Props = {
  data: DraftProjectDTO;
  user: AuthenticatedUser;
};

export default function DraftProjectScreen({ data, user }: Props) {
  const samplesComplete = data.samples.length > 0;
  const referenceComplete = Boolean(data.project.configuration);
  const ready = data.readiness.isReady;

  const steps = [
    {
      id: "upload-samples",
      label: "Upload Samples",
      description: "Add at least one FASTQ file to the project.",
      done: samplesComplete,
    },
    {
      id: "configure-reference",
      label: "Configure Reference",
      description: "Choose the genome, annotation and optional T-DNA.",
      done: referenceComplete,
    },
    {
      id: "start-analysis",
      label: "Start Analysis",
      description: "Enqueue the uploaded samples for processing.",
      done: ready,
    },
  ];

  const nextStep = steps.find((step) => !step.done);
  const latestSample = data.samples.reduce<(typeof data.samples)[number] | null>(
    (latest, sample) =>
      !latest || sample.createdAt > latest.createdAt ? sample : latest,
    null,
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <DraftBanner />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="space-y-6">
          <StepCard
            id="upload-samples"
            title="Upload Samples"
            description="Upload FASTQ files for analysis. Uploaded files will appear in the below table."
            status={samplesComplete ? "complete" : "pending"}
            active={nextStep?.id === "upload-samples"}
          >
            <DraftSamplesSection
              userId={user.id}
              projectId={data.project.id}
              samples={data.samples}
            />
          </StepCard>

          <StepCard
            id="configure-reference"
            title="Configure Reference"
            description="Select genome assembly, annotation, and T-DNA reference"
            status={referenceComplete ? "complete" : "pending"}
            active={nextStep?.id === "configure-reference"}
          >
            <DraftReferenceSection
              projectId={data.project.id}
              configuration={data.project.configuration}
              options={data.selectableReferences}
            />
          </StepCard>

          <StepCard
            id="start-analysis"
            title="Start Analysis"
            description="When everything is ready, enqueue samples for processing"
            status={ready ? "complete" : "locked"}
            active={nextStep?.id === "start-analysis"}
          >
            <DraftStartSection
              projectId={data.project.id}
              readiness={data.readiness}
            />
          </StepCard>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-4">
          <SetupChecklist steps={steps} />

          <NextActionCard step={nextStep} />

          <ProjectSnapshot
            samples={data.samples.length}
            referenceComplete={referenceComplete}
            ready={ready}
            createdAt={data.project.createdAt}
            latestSample={
              latestSample
                ? {
                    name: latestSample.originalFilename,
                    createdAt: latestSample.createdAt,
                  }
                : null
            }
          />
        </aside>
      </div>
    </div>
  );
}

/* ----------------------------- Banner ----------------------------- */

function DraftBanner() {
  return (
    <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="font-semibold text-yellow-400">Draft Project</div>
        <div className="text-sm text-neutral-400">
          Complete the setup steps below to start analysis.
        </div>
      </div>
    </div>
  );
}

/* --------------------------- Sidebar ------------------------------ */

type ProgressStep = {
  id: string;
  label: string;
  description: string;
  done: boolean;
};

function SetupChecklist({ steps }: { steps: ProgressStep[] }) {
  const completed = steps.filter((step) => step.done).length;

  return (
    <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-neutral-200">
            Project Setup
          </h2>
          <p className="text-xs text-neutral-400">
            {completed} of {steps.length} complete
          </p>
        </div>
        <span className="rounded-full border border-neutral-700 px-2 py-1 text-xs text-neutral-400">
          Draft
        </span>
      </div>

      <ol className="mt-4 space-y-3">
        {steps.map((step, index) => (
          <li key={step.id} className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                step.done
                  ? "border-emerald-400 bg-emerald-400 text-black"
                  : "border-neutral-600 bg-neutral-800 text-neutral-400"
              }`}
            >
              {step.done ? "✓" : index + 1}
            </span>
            <div className="min-w-0">
              <a
                href={`#${step.id}`}
                className={`block text-sm font-medium hover:underline ${
                  step.done ? "text-neutral-400" : "text-neutral-100"
                }`}
              >
                {step.label}
              </a>
              <p className="text-xs text-neutral-500">{step.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function NextActionCard({ step }: { step: ProgressStep | undefined }) {
  return (
    <section className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-orange-300">
        Next action
      </p>
      {step ? (
        <>
          <h2 className="mt-1 text-base font-semibold text-white">
            {step.label}
          </h2>
          <p className="mt-1 text-sm text-neutral-300">{step.description}</p>
          <a
            href={`#${step.id}`}
            className="mt-4 inline-flex rounded-md bg-orange-500 px-3 py-2 text-sm font-medium text-black transition-colors hover:bg-orange-400"
          >
            Go to step
          </a>
        </>
      ) : (
        <>
          <h2 className="mt-1 text-base font-semibold text-white">
            Ready for analysis
          </h2>
          <p className="mt-1 text-sm text-neutral-300">
            Everything is configured. Start the analysis when you are ready.
          </p>
          <a
            href="#start-analysis"
            className="mt-4 inline-flex rounded-md bg-emerald-500 px-3 py-2 text-sm font-medium text-black transition-colors hover:bg-emerald-400"
          >
            Review and start
          </a>
        </>
      )}
    </section>
  );
}

function ProjectSnapshot({
  samples,
  referenceComplete,
  ready,
  createdAt,
  latestSample,
}: {
  samples: number;
  referenceComplete: boolean;
  ready: boolean;
  createdAt: Date;
  latestSample: { name: string; createdAt: Date } | null;
}) {
  const rows = [
    ["Samples", String(samples)],
    ["Reference", referenceComplete ? "Configured" : "Not configured"],
    ["Readiness", ready ? "Ready" : "Not ready"],
    ["Created", formatDate(createdAt)],
  ];

  return (
    <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5">
      <h2 className="text-sm font-semibold text-neutral-200">
        Project snapshot
      </h2>
      <dl className="mt-4 space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4">
            <dt className="text-neutral-500">{label}</dt>
            <dd className="text-right text-neutral-200">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 border-t border-neutral-800 pt-4">
        <p className="text-xs uppercase tracking-wide text-neutral-500">
          Latest upload
        </p>
        {latestSample ? (
          <p className="mt-1 truncate text-sm text-neutral-200">
            {latestSample.name}
            <span className="block text-xs text-neutral-500">
              {formatDateTime(latestSample.createdAt)}
            </span>
          </p>
        ) : (
          <p className="mt-1 text-sm text-neutral-500">No samples yet</p>
        )}
      </div>
    </section>
  );
}

/* ----------------------------- Step Card ---------------------------- */

type StepStatus = "complete" | "pending" | "locked";

type StepCardProps = {
  id: string;
  title: string;
  description: string;
  status: StepStatus;
  active?: boolean;
  children: React.ReactNode;
};

function StepCard({
  id,
  title,
  description,
  status,
  active = false,
  children,
}: StepCardProps) {
  const statusLabel = {
    complete: "Complete",
    pending: "Incomplete",
    locked: "Locked",
  }[status];

  const statusColor = {
    complete: "text-emerald-400",
    pending: "text-yellow-400",
    locked: "text-neutral-500",
  }[status];

  return (
    <section
      id={id}
      className={`scroll-mt-6 rounded-xl border bg-neutral-900/40 p-6 space-y-5 ${
        active
          ? "border-orange-500/40 shadow-[0_0_0_1px_rgba(249,115,22,0.15)]"
          : "border-neutral-800"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-neutral-400 mt-1">{description}</p>
        </div>

        <span className={`text-sm font-medium ${statusColor}`}>
          {statusLabel}
        </span>
      </div>

      {children}
    </section>
  );
}
