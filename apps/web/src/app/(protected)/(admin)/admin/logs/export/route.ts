import { getAuthedUser } from "@/lib/authentication/get-authed-user";
import { isAdmin } from "@/lib/authentication/roles";
import { normalizeQuery, queryLogs } from "@/lib/logs";

export const dynamic = "force-dynamic";

function csvCell(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

/**
 * Downloads the current log view as JSON or CSV. The URL mirrors `/admin/logs`,
 * so the export respects every active filter.
 */
export async function GET(request: Request) {
  const user = await getAuthedUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!isAdmin(user)) {
    return new Response("Forbidden", { status: 403 });
  }

  const url = new URL(request.url);
  const params: Record<string, string | string[]> = {};
  for (const key of new Set(url.searchParams.keys())) {
    const all = url.searchParams.getAll(key);
    if (all.length > 0) params[key] = all.length === 1 ? all[0]! : all;
  }

  const result = await queryLogs(normalizeQuery(params));
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const format = url.searchParams.get("format") === "csv" ? "csv" : "json";

  if (format === "csv") {
    const header = ["time", "level", "service", "message", "fields"];
    const lines = result.entries.map((entry) =>
      [
        entry.time,
        entry.level,
        entry.service,
        entry.message,
        JSON.stringify(entry.fields),
      ]
        .map(csvCell)
        .join(","),
    );

    return new Response([header.join(","), ...lines].join("\n"), {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="insertscout-logs-${stamp}.csv"`,
      },
    });
  }

  return new Response(JSON.stringify(result.entries, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="insertscout-logs-${stamp}.json"`,
    },
  });
}
