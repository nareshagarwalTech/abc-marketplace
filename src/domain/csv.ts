// Spreadsheets run cells that start with these characters as formulas, so exports neutralise them.
// See kb/standards/security.md (exports) and kb/domain/wholesale-listings.md.
const FORMULA_START = /^[=+\-@]/;

export function escapeCsvCell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** RFC 4180 style: comma separated, CRLF line endings, a header row first. */
export function toCsv(header: readonly string[], rows: readonly (readonly string[])[]): string {
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(",") + "\r\n").join("");
}
