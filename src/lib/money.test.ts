import { describe, expect, it } from "vitest";
import { formatDateTime } from "./money";

describe("formatDateTime", () => {
  // 2026-12-01T21:04:05Z is 3:04:05 PM in US Central (CST, UTC-6).
  it("AC6: shows date, time and the US Central zone abbreviation", () => {
    expect(formatDateTime(new Date("2026-12-01T21:04:05.000Z"))).toBe("Dec 1, 2026, 3:04:05 PM CST");
  });

  it("AC6: uses daylight time in summer, whatever the machine's timezone", () => {
    // 2026-07-01T17:00:00Z is 12:00:00 PM CDT (UTC-5).
    expect(formatDateTime(new Date("2026-07-01T17:00:00.000Z"))).toBe("Jul 1, 2026, 12:00:00 PM CDT");
  });
});
