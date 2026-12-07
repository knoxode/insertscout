import { describe, expect, it } from "bun:test";
import { parseJsonLine } from "../../apps/web/src/lib/logs/parse";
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

describe("buildLogQL", () => {
  const base = {
    service: "all",
    level: "all",
    text: "",
    range: "1h",
    limit: 100,
  };

  it("selects the whole stack by default", () => {
    expect(buildLogQL(base)).toBe('{stack="insertscout"} | json');
  });

  it("selects a single service and level", () => {
    expect(
      buildLogQL({ ...base, service: "worker", level: "error" }),
    ).toBe(
      '{stack="insertscout", service="insertscout_worker"} | json | level="error"',
    );
  });

  it("escapes quotes and newlines in search text", () => {
    expect(buildLogQL({ ...base, text: 'a"b\nc' })).toBe(
      '{stack="insertscout"} | json |= "a\\"b c"',
    );
  });
});

describe("normalizeQuery", () => {
  it("applies defaults", () => {
    expect(normalizeQuery({})).toEqual({
      service: "all",
      level: "all",
      range: "1h",
      text: "",
      limit: 200,
    });
  });

  it("rejects unknown values and clamps the limit", () => {
    const query = normalizeQuery({
      service: "bogus",
      level: "bogus",
      range: "bogus",
      limit: "9999",
    });

    expect(query.service).toBe("all");
    expect(query.level).toBe("all");
    expect(query.range).toBe("1h");
    expect(query.limit).toBe(500);
  });
});
