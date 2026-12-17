import { parseCsv } from "@/lib/hubCsv";
import { spreadsheetCell } from "@/lib/ticketInvoices";
import type { HubStartup } from "@/lib/hubStartups";

export type StartupImportRow = Pick<HubStartup, "position" | "name" | "presenters" | "summary">;
const HEADERS = ["No.", "Startup name", "Presenters", "Short summary"];

export function startupTemplateCsv(): string {
  return "\uFEFF" + [HEADERS, ...Array.from({ length: 40 }, (_, i) => [i + 1, "", "", ""])].map(row => row.map(spreadsheetCell).join(",")).join("\r\n");
}

/** Slot numbers are stable identities: importing never deletes a startup or its feedback. */
export function parseStartupImport(text: string): StartupImportRow[] {
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '"') continue;
    if (quoted && text[i + 1] === '"') i++;
    else quoted = !quoted;
  }
  if (quoted) throw new Error("An unfinished quoted field was found. Save the file as CSV and try again.");
  const [headers, ...lines] = parseCsv(text.replace(/^\uFEFF/, ""));
  if (!headers || headers.length !== 4 || headers.some((h, i) => h.trim().toLowerCase() !== HEADERS[i].toLowerCase())) {
    throw new Error("Use the template columns: No., Startup name, Presenters, Short summary.");
  }
  const seen = new Set<number>();
  const rows: StartupImportRow[] = [];
  for (const [index, cells] of lines.entries()) {
    const fail = (message: string): never => { throw new Error(`Row ${index + 2}: ${message}`); };
    if (cells.length !== 4) fail("Expected four columns. Use the downloaded template.");
    const [slot, name, presenters, summary] = cells.map(cell => cell.trim());
    if (!name && !presenters && !summary) continue;
    const position = Number(slot);
    if (!/^\d+$/.test(slot) || !Number.isSafeInteger(position) || position < 1 || position > 2147483647) fail("No. must be a positive whole number.");
    if (seen.has(position)) fail(`Startup number ${position} appears twice.`);
    seen.add(position);
    if (!name) fail("Startup name is required for a filled row.");
    if (name.length > 200 || presenters.length > 500 || summary.length > 2000) fail("Name, presenters or summary is too long (maximum 200, 500 and 2,000 characters).");
    rows.push({ position, name, presenters, summary });
  }
  if (!rows.length) throw new Error("No named startups found. Fill in the template before uploading it.");
  return rows;
}
