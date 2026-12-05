import { describe, expect, it } from "bun:test";
import { isAdmin } from "../../apps/web/src/lib/admin/roles";

describe("isAdmin", () => {
  it("accepts admin users", () => {
    expect(isAdmin({ role: "admin" })).toBe(true);
  });

  it("rejects regular users", () => {
    expect(isAdmin({ role: "user" })).toBe(false);
  });

  it("rejects missing users", () => {
    expect(isAdmin(null)).toBe(false);
    expect(isAdmin(undefined)).toBe(false);
  });

  it("rejects users without a role", () => {
    expect(isAdmin({})).toBe(false);
  });
});
