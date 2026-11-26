import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createExcelWorkbook,
  escapeCsv,
  sanitizeSpreadsheetCell,
} from "../lib/export-utils.ts";

describe("spreadsheet export sanitization", () => {
  it("neutralizes formula injection prefixes", () => {
    assert.equal(sanitizeSpreadsheetCell("=SUM(A1:A2)"), "'=SUM(A1:A2)");
    assert.equal(sanitizeSpreadsheetCell("+1+1"), "'+1+1");
    assert.equal(sanitizeSpreadsheetCell("-1+1"), "'-1+1");
    assert.equal(sanitizeSpreadsheetCell("@cmd"), "'@cmd");
    assert.equal(sanitizeSpreadsheetCell("normal text"), "normal text");
  });

  it("escapes CSV cells safely", () => {
    assert.equal(escapeCsv('=HYPERLINK("http://evil.com","click")'), `"'=HYPERLINK(""http://evil.com"",""click"")"`);
  });

  it("escapes XML and formula prefixes in Excel workbooks", () => {
    const xml = createExcelWorkbook("Responses", ["Name"], [["=1+1 & <tag>"]]);
    assert.match(xml, /&apos;=1\+1 &amp; &lt;tag&gt;/);
  });
});
