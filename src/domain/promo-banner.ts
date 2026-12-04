/**
 * Black Friday banner window: Nov 28 00:00 up to (not including) Dec 1 00:00 US Central, every year.
 * See kb/features/promo-banner.md.
 */
export const PROMO_TIME_ZONE = "America/Chicago";

export const PROMO_BANNER_MESSAGE = "Black Friday: get a 5% bonus on your trade-in quote with code ABCFRIDAY";

const chicagoParts = new Intl.DateTimeFormat("en-US", {
  timeZone: PROMO_TIME_ZONE,
  month: "numeric",
  day: "numeric",
});

/** True from Nov 28 00:00 to Dec 1 00:00 Chicago time, i.e. Chicago dates Nov 28, 29 and 30. Viewer timezone is irrelevant. */
export function isPromoBannerActive(now: Date = new Date()): boolean {
  const parts = chicagoParts.formatToParts(now);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  return month === 11 && day >= 28;
}
