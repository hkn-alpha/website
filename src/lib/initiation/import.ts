// Reads rows pasted from a spreadsheet, and reports problems instead of guessing

import { claimDeadline, cleanCode, formatDate, parsePoints } from "./events";
import type { EventDraft } from "./events";
import { cleanEmail, isIllinoisEmail } from "./email";
import type { Category, Level, Settings } from "./types";

export type Person = { name: string; email: string; level: Level };

export type ImportRow<T> = {
  /** What to show in the preview, one entry per column */
  cells: string[];
  status: "new" | "update" | "unchanged" | "problem";
  /** What will change, or what is wrong */
  note: string;
  /** Missing when there is a problem */
  value?: T;
};

/** Cells copied from a spreadsheet are separated by tabs; CSV files use commas */
function splitRows(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => (line.includes("\t") ? line.split("\t") : splitCommas(line)))
    .map((cells) => cells.map((cell) => cell.trim()));
}

function splitCommas(line: string): string[] {
  const cells = [""];
  let quoted = false;
  for (const character of line) {
    if (character === '"') quoted = !quoted;
    else if (character === "," && !quoted) cells.push("");
    else cells[cells.length - 1] += character;
  }
  return cells;
}

export function parseLevel(text: string): Level | null {
  if (/^(undergrad(uate)?s?|ug|u|bs)$/i.test(text)) return "undergraduate";
  if (/^(grad(uate)?s?|g|ms|meng|phd)$/i.test(text)) return "graduate";
  return null;
}

/** Columns can be in any order: the email and level are recognised by their content */
export function parseRoster(
  text: string,
  current: Map<string, { name: string; level: Level }>
): ImportRow<Person>[] {
  const rows = splitRows(text);
  const isHeader = (cells: string[]) =>
    !cells.some((c) => c.includes("@")) && cells.some((c) => /e-?mail/i.test(c));
  if (rows.length > 0 && isHeader(rows[0])) rows.shift();

  const seen = new Set<string>();
  return rows.map((cells) => {
    const email = cleanEmail(cells.find((c) => c.includes("@")) ?? "");
    const levelText = cells.find((c) => parseLevel(c)) ?? "";
    const level = parseLevel(levelText);
    const name = cells.find((c) => c && !c.includes("@") && c !== levelText) ?? "";
    const row = { cells: [name, email, level ?? ""] };
    const problem = (note: string) => ({ ...row, status: "problem" as const, note });

    if (!email) return problem("No email");
    if (!isIllinoisEmail(email)) return problem("Not an @illinois.edu email");
    if (seen.has(email)) return problem("Same email as an earlier row");
    seen.add(email);
    if (!name) return problem("No name");
    if (!level) return problem("Level must be undergraduate or graduate");

    const value = { name, email, level };
    const existing = current.get(email);
    if (!existing) return { ...row, status: "new" as const, note: "", value };

    const changes: string[] = [];
    if (existing.name !== name) changes.push(`name was ${existing.name}`);
    if (existing.level !== level) changes.push(`level was ${existing.level}`);
    return {
      ...row,
      status: changes.length > 0 ? ("update" as const) : ("unchanged" as const),
      note: changes.join(", "),
      value,
    };
  });
}

function parseDate(text: string, timeIfMissing: string): Date | null {
  const hasTime = text.includes(":");
  // A plain "2027-01-25" would otherwise be read as UTC, which is the day before here
  const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(text);
  const date = new Date(hasTime ? text : `${text}${isoDate ? "T" : " "}${timeIfMissing}`);
  // Without a year, browsers silently pick one from the past
  return date.getFullYear() >= 2020 ? date : null;
}

export const EVENT_COLUMNS = ["Name", "Type", "Category", "Points", "Start", "End", "Code", "Counts as"];

/** Columns must be in the order of EVENT_COLUMNS. The last two can be left out. */
export function parseEvents(
  text: string,
  existingNames: string[],
  { claimWindowHours, mandatory }: Pick<Settings, "claimWindowHours" | "mandatory">,
  currentTime = new Date()
): ImportRow<EventDraft>[] {
  const rows = splitRows(text);
  if (rows.length > 0 && /^(event |task )?name$|^(event|task)$/i.test(rows[0][0])) rows.shift();

  const usedNames = new Set(existingNames.map((name) => name.toLowerCase()));
  return rows.map((cells) => {
    const [name = "", type = "", categoryText = "", points = "", start = "", end = ""] = cells;
    const [code = "", countsAs = ""] = cells.slice(6);
    const row = { cells: EVENT_COLUMNS.map((_, i) => cells[i] ?? "") };
    const problem = (note: string) => ({ ...row, status: "problem" as const, note });

    const kind = type.toLowerCase();
    const mandatoryId =
      Object.keys(mandatory).find(
        (id) => mandatory[id].name.toLowerCase() === countsAs.toLowerCase()
      ) ?? null;
    // A mandatory event that never gives points doesn't need a category either
    const pointless = mandatoryId !== null && !points;
    const category = pointless && !categoryText ? "social" : categoryText.toLowerCase();
    const pointOptions = pointless ? [] : parsePoints(points);
    const startDate = start ? parseDate(start, "00:00") : null;
    const endDate = end ? parseDate(end, "23:59") : null;

    if (!name) return problem("No name");
    if (usedNames.has(name.toLowerCase())) return problem("This name is already used");
    usedNames.add(name.toLowerCase());
    if (kind !== "event" && kind !== "task") return problem("Type must be event or task");
    if (countsAs && !mandatoryId) return problem("Counts as isn't on the mandatory list");
    if (!isCategory(category)) return problem("Category must be social, service or flex");
    if (!pointOptions) return problem("Points must be a number, or a list like 1, 2, 3");
    if (start && !startDate) return problem("Start isn't a date with a year");
    if (end && !endDate) return problem("End isn't a date with a year");
    if (kind === "event" && (!startDate || !endDate)) return problem("Events need a start and end");

    const opensAt = startDate ?? currentTime;
    if (endDate && endDate <= opensAt) return problem("The end must be after the start");
    const closesAt =
      endDate && kind === "event" ? claimDeadline(endDate, claimWindowHours) : endDate;

    return {
      ...row,
      status: "new" as const,
      note: closesAt ? `Claims close ${formatDate(closesAt)}` : "Open until you close it",
      value: {
        name,
        kind,
        category,
        mandatoryId,
        pointOptions,
        opensAt,
        closesAt,
        code: cleanCode(code),
      },
    };
  });
}

const isCategory = (text: string): text is Category =>
  text === "social" || text === "service" || text === "flex";
