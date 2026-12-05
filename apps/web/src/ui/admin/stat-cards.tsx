import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Counts = {
  users: number;
  projects: number;
  jobs: number;
  runs: number;
  artifacts: number;
};

type StatusCount = {
  status: string;
  count: number;
};

type Props = {
  counts: Counts;
  jobsByStatus: StatusCount[];
  runsByStatus: StatusCount[];
};

export function StatCards({ counts, jobsByStatus, runsByStatus }: Props) {
  const cards = [
    { label: "Users", value: counts.users },
    { label: "Projects", value: counts.projects },
    { label: "Jobs", value: counts.jobs },
    { label: "Job runs", value: counts.runs },
    { label: "Artifacts", value: counts.artifacts },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <Card key={card.label} size="sm">
            <CardHeader>
              <CardTitle className="text-xs uppercase tracking-widest text-neutral-500">
                {card.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">
                {card.value.toLocaleString()}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <StatusBreakdown title="Jobs by status" rows={jobsByStatus} />
        <StatusBreakdown title="Runs by status" rows={runsByStatus} />
      </div>
    </div>
  );
}

function StatusBreakdown({
  title,
  rows,
}: {
  title: string;
  rows: StatusCount[];
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {rows.length === 0 ? (
          <p className="text-sm text-neutral-500">No data.</p>
        ) : (
          rows.map((row) => (
            <span
              key={row.status}
              className="rounded-full border border-neutral-700 px-3 py-1 text-xs"
            >
              {row.status}: {row.count}
            </span>
          ))
        )}
      </CardContent>
    </Card>
  );
}
