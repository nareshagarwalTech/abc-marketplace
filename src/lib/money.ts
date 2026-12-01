const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatCents(cents: number): string {
  return usd.format(cents / 100);
}

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "America/Chicago" });

export function formatDate(date: Date): string {
  return dateFormat.format(date);
}

// Always US Central with the zone abbreviation (CST/CDT), so the same instant reads the same for every staff member.
// Seconds are included so two saves in the same minute stay distinguishable.
const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "America/Chicago",
  timeZoneName: "short",
});

export function formatDateTime(date: Date): string {
  return dateTimeFormat.format(date);
}
