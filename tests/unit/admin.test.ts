import { describe, expect, it } from "bun:test";
import { isAdmin, isDeveloper } from "../../apps/web/src/lib/authentication/roles";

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

describe("isDeveloper", () => {
  it("does not treat admin as developer", () => {
    expect(isDeveloper({ role: "admin" })).toBe(false);
    expect(isDeveloper({ roles: ["admin"] })).toBe(false);
  });

  it("accepts the dedicated developer role", () => {
    expect(isDeveloper({ role: "developer" })).toBe(true);
    expect(isDeveloper({ roles: ["developer"] })).toBe(true);
  });

  it("accepts multi-role accounts", () => {
    expect(isDeveloper({ roles: ["admin", "developer"] })).toBe(true);
  });

  it("rejects regular users", () => {
    expect(isDeveloper({ role: "user" })).toBe(false);
    expect(isDeveloper(null)).toBe(false);
    expect(isDeveloper(undefined)).toBe(false);
    expect(isDeveloper({})).toBe(false);
  });
});

describe("multi-role checks", () => {
  it("uses the roles array for admin", () => {
    expect(isAdmin({ roles: ["admin", "developer"] })).toBe(true);
    expect(isAdmin({ roles: ["developer"] })).toBe(false);
  });

  it("falls back to the legacy role", () => {
    expect(isAdmin({ role: "admin" })).toBe(true);
    expect(isAdmin({ role: "developer" })).toBe(false);
  });
});
