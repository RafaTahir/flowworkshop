// CSV quotes protect field boundaries. A leading apostrophe also keeps
// spreadsheet readers from evaluating text as a formula, including headers.
const formulaPrefix = /^[\s\p{Cc}\p{Cf}]*[=+@＝＋－＠-]/u;

function csvField(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  const text = typeof value === 'string' ? value : JSON.stringify(value) ?? '';
  return '"' + (formulaPrefix.test(text) ? "'" : '') + text.replace(/"/g, '""') + '"';
}

export function serializeCsv(columns: readonly string[], records: readonly Record<string, unknown>[]): string {
  if (!columns.length) return '';
  const header = columns.map(csvField).join(',');
  const rows = records.map(row => columns.map(column =>
    Object.prototype.hasOwnProperty.call(row, column) ? csvField(row[column]) : ''
  ).join(','));
  return [header, ...rows].join('\r\n') + '\r\n';
}
