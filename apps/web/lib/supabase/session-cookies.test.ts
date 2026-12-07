import { describe, expect, test } from "vitest";
import { sessionCookieOptions } from "./session-cookies";

describe("sessionCookieOptions", () => {
  const options = { path: "/", maxAge: 400, httpOnly: false };

  test("keeps the lifetime when remember is on, always httpOnly", () => {
    expect(sessionCookieOptions(options, true, false)).toEqual({ path: "/", maxAge: 400, httpOnly: true, secure: undefined });
  });

  test("secure in production", () => {
    expect(sessionCookieOptions(options, true, true).secure).toBe(true);
  });

  test("drops maxAge/expires when remember is off", () => {
    const result = sessionCookieOptions({ ...options, expires: new Date() }, false, false);
    expect(result.maxAge).toBeUndefined();
    expect(result.expires).toBeUndefined();
    expect(result.httpOnly).toBe(true);
  });
});
