import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatLatency } from "@insertscout/core/format/number";
import type { SystemHealth } from "@/lib/admin/health";

type Props = {
  health: SystemHealth;
};

export function HealthCards({ health }: Props) {
  const queueOk = health.queue.redis.ok;
  const queueDetail = queueOk
    ? `${health.queue.workers.count} worker(s) registered`
    : (health.queue.redis.error ?? "Unavailable");

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <HealthCard
          name={health.database.name}
          ok={health.database.ok}
          detail={health.database.detail}
          latencyMs={health.database.latencyMs}
        />
        <HealthCard
          name="Redis / Queue"
          ok={queueOk}
          detail={queueDetail}
          latencyMs={health.queue.redis.latencyMs}
        />
        <HealthCard
          name={health.storage.name}
          ok={health.storage.ok}
          detail={health.storage.detail}
          latencyMs={health.storage.latencyMs}
        />
      </div>

      {queueOk && Object.keys(health.queue.counts).length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {Object.entries(health.queue.counts).map(([key, value]) => (
            <span
              key={key}
              className="rounded-full border border-neutral-700 px-3 py-1 text-xs text-neutral-300"
            >
              {key}: {value}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function HealthCard({
  name,
  ok,
  detail,
  latencyMs,
}: {
  name: string;
  ok: boolean;
  detail: string;
  latencyMs: number | null;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          <span>{name}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              ok
                ? "bg-emerald-900 text-emerald-300"
                : "bg-red-900 text-red-300"
            }`}
          >
            {ok ? "OK" : "DOWN"}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1 text-sm text-neutral-400">
        <p className="break-all">{detail}</p>
        {latencyMs != null ? <p>{formatLatency(latencyMs)}</p> : null}
      </CardContent>
    </Card>
  );
}
