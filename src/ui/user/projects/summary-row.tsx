import SummaryCard from "@/src/ui/user/projects/summary-card";
import { OverviewSummary } from "@/src/lib/queries/overview";

type SummaryCardRowProps = {
  data: OverviewSummary;
}

export default function SummaryCardRow({ data }: SummaryCardRowProps) {
  const cards = [
    {
      label: "Running Jobs",
      value: data.runningJobs,
      statusColor: "text-orange-400",
    },
    {
      label: "Queued Jobs",
      value: data.queuedJobs,
      statusColor: "text-yellow-400",
    },
    {
      label: "Failed Jobs",
      value: data.failedJobs,
      statusColor: "text-red-400",
    },
    {
      label: "Total Samples",
      value: data.totalSamples,
      statusColor: "text-indigo-400",
    },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 pt-6">

      {cards.map((card) => (
        <SummaryCard
          key={card.label}
          label={card.label}
          value={card.value}
          statusColor={card.statusColor}
        />
      ))}
    </div>
  )
}
