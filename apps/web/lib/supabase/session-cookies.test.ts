import { describe, expect, test } from "vitest";
import { sessionCookieOptions } from "./session-cookies";

describe("sessionCookieOptions", () => {
  const options = { path: "/", maxAge: 400, httpOnly: true };

  test("keeps the lifetime when remember is on", () => {
    expect(sessionCookieOptions(options, true)).toEqual(options);
  });

  test("drops maxAge/expires when remember is off", () => {
    const result = sessionCookieOptions({ ...options, expires: new Date() }, false);
    expect(result.maxAge).toBeUndefined();
    expect(result.expires).toBeUndefined();
    expect(result.path).toBe("/");
  });
});
