import { describe, expect, test } from "vitest";
import { isPromoBannerActive } from "./promo-banner";

// Nov 28 is CST (UTC-6): start 06:00Z, end (Dec 1 00:00 CST) 06:00Z.
describe("isPromoBannerActive", () => {
  test("AC2: hidden before the start", () => {
    expect(isPromoBannerActive(new Date("2027-11-28T05:59:59.999Z"))).toBe(false);
  });
  test("AC7: shown at exactly the start instant", () => {
    expect(isPromoBannerActive(new Date("2027-11-28T06:00:00.000Z"))).toBe(true);
  });
  test("AC1: shown mid-window", () => {
    expect(isPromoBannerActive(new Date("2027-11-29T18:00:00Z"))).toBe(true);
  });
  test("AC7: hidden at exactly the end instant", () => {
    expect(isPromoBannerActive(new Date("2027-12-01T06:00:00.000Z"))).toBe(false);
  });
  test("AC7: shown one millisecond before the end", () => {
    expect(isPromoBannerActive(new Date("2027-12-01T05:59:59.999Z"))).toBe(true);
  });
  test("AC2: hidden after the end and outside the season", () => {
    expect(isPromoBannerActive(new Date("2027-12-15T12:00:00Z"))).toBe(false);
    expect(isPromoBannerActive(new Date("2027-06-01T12:00:00Z"))).toBe(false);
  });
  test("AC1: recurs every year", () => {
    expect(isPromoBannerActive(new Date("2026-11-29T12:00:00Z"))).toBe(true);
    expect(isPromoBannerActive(new Date("2029-11-29T12:00:00Z"))).toBe(true);
  });
  test("AC7: decided in US Central, not by the UTC date", () => {
    // 03:00Z Dec 1 = Nov 30 21:00 CST: active though it is already Dec 1 in UTC.
    expect(isPromoBannerActive(new Date("2027-12-01T03:00:00Z"))).toBe(true);
    // 04:00Z Nov 28 = Nov 27 22:00 CST: hidden though it is already Nov 28 in UTC.
    expect(isPromoBannerActive(new Date("2027-11-28T04:00:00Z"))).toBe(false);
  });
});
