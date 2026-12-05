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
  it("treats admins as developers for now", () => {
    expect(isDeveloper({ role: "admin" })).toBe(true);
  });

  it("accepts the future dedicated developer role", () => {
    expect(isDeveloper({ role: "developer" })).toBe(true);
  });

  it("rejects regular users", () => {
    expect(isDeveloper({ role: "user" })).toBe(false);
    expect(isDeveloper(null)).toBe(false);
    expect(isDeveloper(undefined)).toBe(false);
    expect(isDeveloper({})).toBe(false);
  });
});
