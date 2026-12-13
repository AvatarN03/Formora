import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createExcelWorkbook,
  escapeCsv,
  sanitizeSpreadsheetCell,
} from "../lib/export-utils.ts";

describe("spreadsheet export sanitization", () => {
  it("neutralizes formula injection prefixes including leading whitespace and newlines", () => {
    assert.equal(sanitizeSpreadsheetCell("=SUM(A1:A2)"), "'=SUM(A1:A2)");
    assert.equal(sanitizeSpreadsheetCell("+1+1"), "'+1+1");
    assert.equal(sanitizeSpreadsheetCell("-1+1"), "'-1+1");
    assert.equal(sanitizeSpreadsheetCell("@cmd"), "'@cmd");
    assert.equal(sanitizeSpreadsheetCell("\n=CMD()"), "'\n=CMD()");
    assert.equal(sanitizeSpreadsheetCell("  =SUM(A1:A2)"), "'  =SUM(A1:A2)");
    assert.equal(sanitizeSpreadsheetCell("normal text"), "normal text");
  });

  it("escapes CSV cells safely", () => {
    assert.equal(escapeCsv('=HYPERLINK("http://evil.com","click")'), `"'=HYPERLINK(""http://evil.com"",""click"")"`);
  });

  it("escapes XML, strips disallowed control characters, and neutralizes formulas in Excel workbooks", () => {
    const xml = createExcelWorkbook("Res\u0000ponses", ["Name"], [["=1+1 & <tag>\u0007\u001F"]]);
    assert.match(xml, /ss:Name="Responses"/);
    assert.match(xml, /&apos;=1\+1 &amp; &lt;tag&gt;/);
    assert.equal(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(xml), false);
  });
});
