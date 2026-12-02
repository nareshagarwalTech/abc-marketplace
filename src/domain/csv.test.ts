import { describe, expect, it } from "vitest";
import { escapeCsvCell, toCsv } from "./csv";

describe("escapeCsvCell", () => {
  it.each(["=SUM(A1)", "+1", "-1", "@cmd"])("AC3: prefixes %s with an apostrophe", (value) => {
    expect(escapeCsvCell(value)).toBe(`'${value}`);
  });

  it("leaves ordinary values alone", () => {
    expect(escapeCsvCell("iPhone 13")).toBe("iPhone 13");
    expect(escapeCsvCell("a=b")).toBe("a=b");
  });

  it("quotes values with commas, quotes or line breaks", () => {
    expect(escapeCsvCell('Say "hi", ok')).toBe('"Say ""hi"", ok"');
    expect(escapeCsvCell("a\nb")).toBe('"a\nb"');
  });

  it("AC3: neutralises a formula before quoting it", () => {
    expect(escapeCsvCell('=HYPERLINK("x","y")')).toBe(`"'=HYPERLINK(""x"",""y"")"`);
  });
});

describe("toCsv", () => {
  it("AC4: writes only the header row when there are no rows", () => {
    expect(toCsv(["Brand", "Model"], [])).toBe("Brand,Model\r\n");
  });

  it("AC3: escapes every cell it writes", () => {
    expect(toCsv(["=h"], [["=1+1", "a,b"]])).toBe("'=h\r\n'=1+1,\"a,b\"\r\n");
  });

  it("writes one CRLF-terminated line per row", () => {
    expect(
      toCsv(
        ["Brand", "Model"],
        [
          ["Apple", "iPhone 13"],
          ["Google", "Pixel 7"],
        ],
      ),
    ).toBe("Brand,Model\r\nApple,iPhone 13\r\nGoogle,Pixel 7\r\n");
  });
});
