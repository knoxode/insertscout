import { describe, expect, it } from "bun:test";
import {
  parseJsonLine,
  parseLogLine,
  parsePostgresLine,
  parseRedisLine,
} from "../../apps/web/src/lib/logs/parse";
import { buildLogQL } from "../../apps/web/src/lib/logs/loki";
import { normalizeQuery } from "../../apps/web/src/lib/logs/types";

describe("parseJsonLine", () => {
  it("normalises a pino line with a string level", () => {
    const entry = parseJsonLine(
      JSON.stringify({
        level: "info",
        time: "2026-01-01T00:00:00.000Z",
        service: "web",
        msg: "hello",
        requestId: "req-1",
      }),
      { time: "2026-01-01T00:00:00.000Z" },
    );

    expect(entry.level).toBe("info");
    expect(entry.service).toBe("web");
    expect(entry.message).toBe("hello");
    expect(entry.fields.requestId).toBe("req-1");
    expect(entry.fields.level).toBeUndefined();
  });

  it("maps numeric levels from the JSONL dev sink", () => {
    const entry = parseJsonLine(
      JSON.stringify({ level: 40, msg: "careful" }),
      { time: "2026-01-01T00:00:00.000Z" },
    );

    expect(entry.level).toBe("warn");
  });

  it("falls back to plain text", () => {
    const entry = parseJsonLine("not json", {
      time: "2026-01-01T00:00:00.000Z",
      service: "worker",
    });

    expect(entry.message).toBe("not json");
    expect(entry.service).toBe("worker");
  });

  it("normalises Loki stream service labels", () => {
    const entry = parseJsonLine("{}", {
      time: "2026-01-01T00:00:00.000Z",
      service: "insertscout_worker",
    });

    expect(entry.service).toBe("worker");
  });
});

describe("parseLogLine", () => {
  const time = "2026-12-07T00:00:00.000Z";

  it("dispatches JSON, Postgres and Redis lines from any source", () => {
    const json = parseLogLine(
      JSON.stringify({ level: 50, msg: "boom", service: "web" }),
      { time },
    );
    const db = parseLogLine(
      "2026-12-07 15:43:46.009 GMT [619034] LOG:  database system is ready",
      { time, service: "insertscout_db" },
    );
    const redis = parseLogLine(
      "619063:M 07 Dec 2026 15:43:46.206 * Ready to accept connections tcp",
      { time, service: "insertscout_redis" },
    );

    expect(json.level).toBe("error");
    expect(db.level).toBe("info");
    expect(db.service).toBe("db");
    expect(redis.service).toBe("redis");
    expect(redis.message).toBe("Ready to accept connections tcp");
  });

  it("handles Redis boot lines with a word role and no timestamp", () => {
    const entry = parseLogLine(
      "6706:signal-handler (1796695914) Received SIGTERM scheduling shutdown...",
      { time, service: "insertscout_redis" },
    );

    expect(entry.service).toBe("redis");
    expect(entry.level).toBe("info");
    expect(entry.time).toBe(time);
    expect(entry.message).toContain("Received SIGTERM");
    expect(entry.message).not.toContain("signal-handler");
  });

  it("labels unrecognised native lines as raw instead of unknown", () => {
    const entry = parseLogLine("some bare native line", {
      time,
      service: "insertscout_db",
    });

    expect(entry.level).toBe("raw");
    expect(entry.service).toBe("db");
    expect(entry.message).toBe("some bare native line");
  });
});

describe("parsePostgresLine", () => {
  it("extracts the timestamp, level and message", () => {
    const entry = parsePostgresLine(
      "2026-12-07 15:43:46.009 GMT [619034] LOG:  database system is ready to accept connections",
      "2026-12-07T00:00:00.000Z",
    );

    expect(entry.service).toBe("db");
    expect(entry.level).toBe("info");
    expect(entry.time).toBe("2026-12-07T15:43:46.009Z");
    expect(entry.message).toContain("database system is ready");
  });

  it("maps fatal lines to error", () => {
    const entry = parsePostgresLine(
      '2026-12-07 15:44:16.146 GMT [619454] FATAL:  role "nobody" does not exist',
      "2026-12-07T00:00:00.000Z",
    );

    expect(entry.level).toBe("error");
  });
});

describe("parseRedisLine", () => {
  it("extracts the timestamp, level and message", () => {
    const entry = parseRedisLine(
      "619063:M 07 Dec 2026 15:43:46.206 * Ready to accept connections tcp",
      "2026-12-07T00:00:00.000Z",
    );

    expect(entry.service).toBe("redis");
    expect(entry.level).toBe("info");
    expect(entry.time).toBe("2026-12-07T15:43:46.206Z");
    expect(entry.message).toBe("Ready to accept connections tcp");
  });

  it("maps warning lines to warn", () => {
    const entry = parseRedisLine(
      "619063:M 07 Dec 2026 15:43:46.206 # WARNING overcommit_memory is set to 0",
      "2026-12-07T00:00:00.000Z",
    );

    expect(entry.level).toBe("warn");
  });
});

describe("buildLogQL", () => {
  const base = {
    services: [],
    levels: [],
    text: "",
    range: "1h",
    limit: 100,
  };

  it("selects the whole stack by default", () => {
    expect(buildLogQL(base)).toBe('{stack="insertscout"}');
  });

  it("keeps level filtering out of LogQL so every source works", () => {
    expect(
      buildLogQL({ ...base, services: ["worker"], levels: ["error"] }),
    ).toBe('{stack="insertscout", service="insertscout_worker"}');
  });

  it("selects database and redis services", () => {
    expect(buildLogQL({ ...base, services: ["db"] })).toBe(
      '{stack="insertscout", service="insertscout_db"}',
    );
    expect(buildLogQL({ ...base, services: ["redis"] })).toBe(
      '{stack="insertscout", service="insertscout_redis"}',
    );
  });

  it("combines several services into one stream regex", () => {
    expect(buildLogQL({ ...base, services: ["web", "worker"] })).toBe(
      '{stack="insertscout", service=~"insertscout_web|insertscout_worker"}',
    );
  });

  it("escapes quotes and newlines in search text", () => {
    expect(buildLogQL({ ...base, text: 'a"b\nc' })).toBe(
      '{stack="insertscout"} |= "a\\"b c"',
    );
  });
});

describe("normalizeQuery", () => {
  it("applies defaults", () => {
    expect(normalizeQuery({})).toEqual({
      services: [],
      levels: [],
      range: "1h",
      text: "",
      limit: 200,
      group: true,
      wrap: true,
      font: "md",
    });
  });

  it("reads repeated and comma-separated filter values", () => {
    const query = normalizeQuery({
      service: ["web", "worker"],
      level: "info,warn",
    });

    expect(query.services).toEqual(["web", "worker"]);
    expect(query.levels).toEqual(["info", "warn"]);
  });

  it("ignores the legacy 'all' value", () => {
    const query = normalizeQuery({ service: "all", level: "all" });

    expect(query.services).toEqual([]);
    expect(query.levels).toEqual([]);
  });

  it("keeps a valid custom time window", () => {
    const query = normalizeQuery({
      from: "1767225600000",
      to: "1767312000000",
    });

    expect(query.from).toBe(1767225600000);
    expect(query.to).toBe(1767312000000);
  });

  it("parses display preferences", () => {
    const query = normalizeQuery({ group: "0", wrap: "0", font: "lg" });

    expect(query.group).toBe(false);
    expect(query.wrap).toBe(false);
    expect(query.font).toBe("lg");
  });

  it("drops an inverted or oversized custom window", () => {
    expect(normalizeQuery({ from: "2000", to: "1000" }).from).toBeUndefined();
    expect(
      normalizeQuery({ from: "0", to: String(32 * 24 * 60 * 60 * 1000) }).from,
    ).toBeUndefined();
  });

  it("rejects unknown values and clamps the limit", () => {
    const query = normalizeQuery({
      service: "bogus",
      level: "bogus",
      range: "bogus",
      limit: "9999",
    });

    expect(query.services).toEqual([]);
    expect(query.levels).toEqual([]);
    expect(query.range).toBe("1h");
    expect(query.limit).toBe(500);
  });
});
