// Builds the spreadsheets the board keeps after a semester is deleted from the site

import type { WithId } from "./live";
import { checklistFor, pointsNeeded, resultsOf, standingOf, sumPoints } from "./points";
import type {
  Adjustment,
  Claim,
  EventCode,
  Initiate,
  PointEvent,
  Result,
  Settings,
} from "./types";

/** Everything recorded about a semester. A roster entry's `id` is the person's email. */
export type Snapshot = {
  settings: Settings;
  roster: WithId<Initiate>[];
  events: WithId<PointEvent>[];
  codes: WithId<EventCode>[];
  claims: WithId<Claim>[];
  adjustments: WithId<Adjustment>[];
  results: WithId<Result>[];
};

export type ExportFile = { title: string; fileName: string; csv: string };

type Cell = string | number;

function toCsv(rows: Cell[][]): string {
  const escape = (cell: Cell) => {
    if (typeof cell === "number") return String(cell);
    // A spreadsheet would run text starting with these as a formula
    const text = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  // Without the leading mark, Excel shows accented names wrongly
  return "\uFEFF" + rows.map((row) => row.map(escape).join(",")).join("\r\n") + "\r\n";
}

/** For example "2027-01-25 18:00", in local time, which sorts correctly */
function formatTime(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  const day = [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join("-");
  return `${day} ${two(date.getHours())}:${two(date.getMinutes())}`;
}

const yesNo = (value: boolean) => (value ? "Yes" : "No");

export function exportFiles(snapshot: Snapshot): ExportFile[] {
  const slug = snapshot.settings.semester.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "semester";
  const file = (title: string, name: string, rows: Cell[][]) => ({
    title,
    fileName: `hkn-${slug}-${name}.csv`,
    csv: toCsv(rows),
  });
  return [
    file("Roster and final totals", "roster", rosterRows(snapshot)),
    file("Claims", "claims", claimRows(snapshot)),
    file("Corrections", "corrections", correctionRows(snapshot)),
    file("Events and tasks", "events", eventRows(snapshot)),
  ];
}

function rosterRows(snapshot: Snapshot): Cell[][] {
  const { settings, roster, events, claims, adjustments } = snapshot;
  const eventById = Object.fromEntries(events.map((event) => [event.id, event]));
  const mandatory = Object.entries(settings.mandatory).sort(([, a], [, b]) => a.order - b.order);

  const rows = [...roster]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((person) => {
      const isTheirs = (entry: { initiateId: string }) => entry.initiateId === person.initiateId;
      const totals = sumPoints(claims.filter(isTheirs), adjustments.filter(isTheirs), eventById);
      const checklist = checklistFor(person, settings.mandatory);
      const needs = pointsNeeded(totals, settings.requirements[person.level]);
      const results = resultsOf(person.initiateId, snapshot.results);
      const standing = standingOf(needs, checklist, person.duesPaid, results);
      return [
        person.name,
        person.id,
        person.level,
        totals.social,
        totals.service,
        totals.flex,
        totals.total,
        ...mandatory.map(([id]) => {
          const item = checklist.find((entry) => entry.id === id);
          if (!item) return "Not needed";
          if (item.privateResult) {
            const result = results[id];
            if (!result) return "Missing";
            return (result.passed ? "Passed" : "Not passed") + (result.note && `: ${result.note}`);
          }
          if (!item.completion) return "Missing";
          return "reason" in item.completion ? `By hand: ${item.completion.reason}` : "Attended";
        }),
        yesNo(person.duesPaid),
        standing.finished ? "Finished" : standing.ready ? "Ready" : "Not ready",
        standing.missing.join("; "),
      ];
    });
  return [
    [
      "Name",
      "Email",
      "Level",
      "Social",
      "Service",
      "Flex",
      "Total",
      ...mandatory.map(([, item]) => item.name),
      "Dues paid",
      "Status",
      "Still needed",
    ],
    ...rows,
  ];
}

const oldestFirst = (a: { createdAt: Claim["createdAt"] }, b: { createdAt: Claim["createdAt"] }) =>
  a.createdAt.toMillis() - b.createdAt.toMillis();

function peopleById(roster: Snapshot["roster"]) {
  const byId = new Map(roster.map((person) => [person.initiateId, person]));
  return (initiateId: string) => {
    const person = byId.get(initiateId);
    return [person?.name ?? "Not on the roster", person?.id ?? ""];
  };
}

function claimRows({ roster, events, claims }: Snapshot): Cell[][] {
  const person = peopleById(roster);
  const eventById = new Map(events.map((event) => [event.id, event]));
  return [
    ["Date", "Name", "Email", "Event or task", "Category", "Points", "Mandatory", "Self-reported"],
    ...[...claims].sort(oldestFirst).map((claim) => {
      const event = eventById.get(claim.eventId);
      return [
        formatTime(claim.createdAt.toDate()),
        ...person(claim.initiateId),
        event?.name ?? "Deleted event",
        claim.mandatory ? "" : event?.category ?? "",
        claim.points,
        yesNo(claim.mandatory),
        yesNo(claim.selfReported),
      ];
    }),
  ];
}

function correctionRows({ roster, adjustments }: Snapshot): Cell[][] {
  const person = peopleById(roster);
  return [
    ["Date", "Name", "Email", "Category", "Points", "Reason"],
    ...[...adjustments]
      .sort(oldestFirst)
      .map((adjustment) => [
        formatTime(adjustment.createdAt.toDate()),
        ...person(adjustment.initiateId),
        adjustment.category,
        adjustment.points,
        adjustment.reason,
      ]),
  ];
}

function eventRows({ settings, events, codes, claims }: Snapshot): Cell[][] {
  const codeFor = new Map(codes.map((entry) => [entry.id, entry.code]));
  return [
    [
      "Name",
      "Type",
      "Category",
      "Counts as",
      "Points",
      "Opened",
      "Claims closed",
      "Code",
      "Number of claims",
    ],
    ...[...events]
      .sort((a, b) => a.opensAt.toMillis() - b.opensAt.toMillis())
      .map((event) => [
        event.name,
        event.kind,
        event.category,
        event.mandatoryId ? settings.mandatory[event.mandatoryId]?.name ?? "" : "",
        event.pointOptions.join(" or "),
        formatTime(event.opensAt.toDate()),
        event.closesAt ? formatTime(event.closesAt.toDate()) : "",
        codeFor.get(event.id) ?? "",
        claims.filter((claim) => claim.eventId === event.id).length,
      ]),
  ];
}
