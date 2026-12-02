import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LastChanged } from "./last-changed";

const render = (updatedAt: Date | null | undefined) => renderToStaticMarkup(createElement(LastChanged, { updatedAt }));

describe("LastChanged", () => {
  it("AC5: renders a machine-readable time element with the Central time as text", () => {
    expect(render(new Date("2026-12-01T21:04:05.000Z"))).toBe(
      '<time dateTime="2026-12-01T21:04:05.000Z">Dec 1, 2026, 3:04:05 PM CST</time>',
    );
  });

  it.each([null, undefined, new Date("not a date")])("AC3: shows 'Not recorded' for %s", (value) => {
    const html = render(value);
    expect(html).toContain("Not recorded");
    expect(html).not.toContain("<time");
    expect(html).not.toContain("Invalid");
  });
});
