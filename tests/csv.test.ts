import { describe, expect, it } from "vitest";
import {
  UTF8_BOM,
  buildTransactionsCsv,
  escapeCsvCell,
  neutralizeCsvCell,
} from "@/lib/csv";

describe("neutralizeCsvCell", () => {
  it("prefixes cells starting with = + - @ tab or CR with a single quote", () => {
    expect(neutralizeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(neutralizeCsvCell("+1+1")).toBe("'+1+1");
    expect(neutralizeCsvCell("-200")).toBe("'-200");
    expect(neutralizeCsvCell("@cmd")).toBe("'@cmd");
    expect(neutralizeCsvCell("\tfoo")).toBe("'\tfoo");
    expect(neutralizeCsvCell("\rbar")).toBe("'\rbar");
  });

  it("leaves normal text unchanged", () => {
    expect(neutralizeCsvCell("Groceries")).toBe("Groceries");
    expect(neutralizeCsvCell("2026-12-22")).toBe("2026-12-22");
    expect(neutralizeCsvCell("1500.00")).toBe("1500.00");
  });
});

describe("escapeCsvCell", () => {
  it("quotes cells containing commas, double quotes, or newlines", () => {
    expect(escapeCsvCell("Rent, Utilities")).toBe('"Rent, Utilities"');
    expect(escapeCsvCell('Said "hello"')).toBe('"Said ""hello"""');
    expect(escapeCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');
  });

  it("neutralizes formula characters and quotes if needed", () => {
    expect(escapeCsvCell('=HYPERLINK("http://evil.com","click")')).toBe(
      `"'=HYPERLINK(""http://evil.com"",""click"")"`
    );
  });

  it("handles null and undefined cleanly", () => {
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
  });
});

describe("buildTransactionsCsv", () => {
  it("prepends a UTF-8 BOM and writes a header row even when empty", () => {
    const csv = buildTransactionsCsv([]);
    expect(csv.startsWith(UTF8_BOM)).toBe(true);
    expect(csv).toBe(
      `${UTF8_BOM}Date,Title,Type,Category,Amount (INR),Description\r\n`
    );
  });

  it("exports transactions with safe quoting, fixed 2 decimals, and formula protection", () => {
    const csv = buildTransactionsCsv([
      {
        date: "2026-12-01",
        title: "Stipend, Dec",
        type: "income",
        category: "Salary",
        amount: 25000,
        description: 'Note "A"',
      },
      {
        date: "2026-12-02",
        title: "=cmd|' /C calc'!A0",
        type: "expense",
        category: "Other",
        amount: "450.5",
        description: "-suspicious",
      },
    ]);

    const lines = csv.slice(1).trim().split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe(
      '2026-12-01,"Stipend, Dec",income,Salary,25000.00,"Note ""A"""'
    );
    expect(lines[2]).toBe(
      "2026-12-02,'=cmd|' /C calc'!A0,expense,Other,450.50,'-suspicious"
    );
  });
});
