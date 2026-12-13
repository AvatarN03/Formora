export function sanitizeSpreadsheetCell(value: string) {
  return /^(?:[=+\-@\t\r\n]|\s+[=+\-@])/.test(value) ? `'${value}` : value;
}

export function escapeCsv(value: string) {
  const safe = sanitizeSpreadsheetCell(value);
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

const DISALLOWED_XML_CONTROL_CHARS =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

export function escapeXml(value: string) {
  return value
    .replace(DISALLOWED_XML_CONTROL_CHARS, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

const EXCEL_WORKBOOK_SUFFIX = `
    </Table>
    <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
      <FreezePanes/>
      <FrozenNoSplit/>
      <SplitHorizontal>1</SplitHorizontal>
      <TopRowBottomPane>1</TopRowBottomPane>
      <ActivePane>2</ActivePane>
    </WorksheetOptions>
  </Worksheet>
</Workbook>`;

export function createExcelWorkbookPrefix(sheetName: string, header: string[]) {
  const columns = header
    .map((value) => `<Column ss:Width="${Math.min(260, Math.max(110, value.length * 8 + 32))}"/>`)
    .join("");
  const headerRow = `<Row ss:StyleID="Header">${header
    .map((value) => `<Cell><Data ss:Type="String">${escapeXml(sanitizeSpreadsheetCell(value))}</Data></Cell>`)
    .join("")}</Row>`;

  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Aptos" ss:Size="10"/>
    </Style>
    <Style ss:ID="Header">
      <Font ss:FontName="Aptos Display" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#D96445" ss:Pattern="Solid"/>
      <Alignment ss:Vertical="Center"/>
    </Style>
  </Styles>
  <Worksheet ss:Name="${escapeXml(sheetName)}">
    <Table>
      ${columns}
      ${headerRow}
      `;
}

export function createExcelWorkbookRow(row: string[]) {
  return `<Row>${row
    .map((value) => `<Cell><Data ss:Type="String">${escapeXml(sanitizeSpreadsheetCell(value))}</Data></Cell>`)
    .join("")}</Row>`;
}

export function createExcelWorkbookSuffix() {
  return EXCEL_WORKBOOK_SUFFIX;
}

export function createExcelWorkbook(
  sheetName: string,
  header: string[],
  rows: string[][],
) {
  return (
    createExcelWorkbookPrefix(sheetName, header) +
    rows.map(createExcelWorkbookRow).join("") +
    EXCEL_WORKBOOK_SUFFIX
  );
}
