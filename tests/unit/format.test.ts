import { describe, expect, it } from "bun:test";
import { formatBytes } from "../../packages/core/src/format/bytes";
import {
  durationSecondsBetween,
  formatDuration,
} from "../../packages/core/src/format/duration";
import { formatPercent } from "../../packages/core/src/format/number";
import { firstName } from "../../packages/core/src/format/person";

describe("formatBytes", () => {
  it("formats whole bytes without decimals", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
  });

  it("scales through units", () => {
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5 MB");
  });

  it("returns the empty placeholder for unknown values", () => {
    expect(formatBytes(null)).toBe("—");
    expect(formatBytes(-1)).toBe("—");
  });
});

describe("formatDuration", () => {
  it("formats seconds, minutes, hours and days", () => {
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(192)).toBe("3m 12s");
    expect(formatDuration(7500)).toBe("2h 5m");
    expect(formatDuration(90_000)).toBe("1d 1h");
  });

  it("returns the empty placeholder for null", () => {
    expect(formatDuration(null)).toBe("—");
  });
});

describe("durationSecondsBetween", () => {
  it("rounds and clamps to zero", () => {
    const start = new Date("2026-01-01T00:00:00Z");
    expect(
      durationSecondsBetween(start, new Date("2026-01-01T00:01:30Z")),
    ).toBe(90);
    expect(
      durationSecondsBetween(start, new Date("2025-12-31T23:59:59Z")),
    ).toBe(0);
  });

  it("returns null without an end", () => {
    expect(durationSecondsBetween(new Date(), null)).toBeNull();
  });
});

describe("formatPercent", () => {
  it("formats a fraction", () => {
    expect(formatPercent(0.256)).toBe("25.6%");
    expect(formatPercent(null)).toBe("—");
  });
});

describe("firstName", () => {
  it("takes the first word and falls back", () => {
    expect(firstName("Ada Lovelace")).toBe("Ada");
    expect(firstName(null)).toBe("there");
    expect(firstName("   ")).toBe("there");
  });
});
