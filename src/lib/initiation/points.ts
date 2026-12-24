import type {
  Adjustment,
  Category,
  Claim,
  Completion,
  Initiate,
  PointEvent,
  Requirement,
  Result,
  Settings,
} from "./types";

export type Totals = Record<Category, number> & { total: number };

export type Needs = {
  social: number;
  service: number;
  /** Points of any category still needed once the two minimums above are met */
  any: number;
};

/** Adds up claims and admin corrections. `events` is keyed by event ID. */
export function sumPoints(
  claims: Pick<Claim, "eventId" | "points">[],
  adjustments: Pick<Adjustment, "category" | "points">[],
  events: Record<string, Pick<PointEvent, "category">>
): Totals {
  const totals: Totals = { social: 0, service: 0, flex: 0, total: 0 };

  const add = (points: number, category?: Category) => {
    // If an event was deleted, its claims still count toward the total, as they
    // do on the leaderboard, but there is no category left to credit
    if (category) totals[category] += points;
    totals.total += points;
  };

  for (const claim of claims) add(claim.points, events[claim.eventId]?.category);
  for (const adjustment of adjustments) add(adjustment.points, adjustment.category);
  return totals;
}

export function pointsNeeded(totals: Totals, required: Requirement): Needs {
  const social = Math.max(0, required.social - totals.social);
  const service = Math.max(0, required.service - totals.service);
  // Earning the missing social and service points raises the total too
  const any = Math.max(0, required.total - totals.total - social - service);
  return { social, service, any };
}

export function isComplete({ social, service, any }: Needs): boolean {
  return social === 0 && service === 0 && any === 0;
}

/** For example: "You still need 2 social points and 6 more points of any kind." */
export function describeNeeds(needs: Needs): string {
  if (isComplete(needs)) return "You've met all the point requirements!";
  const parts = listNeeds(needs);
  const last = parts.pop();
  const list = parts.length > 0 ? `${parts.join(", ")} and ${last}` : last;
  return `You still need ${list}.`;
}

function listNeeds(needs: Needs): string[] {
  const plural = (count: number) => (count === 1 ? "point" : "points");
  const parts: string[] = [];
  if (needs.social) parts.push(`${needs.social} social ${plural(needs.social)}`);
  if (needs.service) parts.push(`${needs.service} service ${plural(needs.service)}`);
  if (needs.any) {
    const more = parts.length > 0 ? "more " : "";
    parts.push(`${needs.any} ${more}${plural(needs.any)} of any kind`);
  }
  return parts;
}

export type ChecklistItem = {
  id: string;
  name: string;
  last: boolean;
  privateResult: boolean;
  completion: Completion | undefined;
};

/** The mandatory events for this person's level, in order */
export function checklistFor(
  { level, completed }: Pick<Initiate, "level" | "completed">,
  mandatory: Settings["mandatory"]
): ChecklistItem[] {
  return Object.entries(mandatory)
    .filter(([, item]) => item.levels.includes(level))
    .sort(([, a], [, b]) => a.order - b.order)
    .map(([id, { name, last, privateResult = false }]) => ({
      id,
      name,
      last,
      privateResult,
      completion: completed[id],
    }));
}

/** One person's private results, by mandatory event ID */
export function resultsOf(initiateId: string, results: Result[]): Record<string, Result> {
  const theirs = results.filter((result) => result.initiateId === initiateId);
  return Object.fromEntries(theirs.map((result) => [result.mandatoryId, result]));
}

export type Standing = {
  /** Everything is done except the ceremony itself */
  ready: boolean;
  /** What has to be done before the ceremony */
  missing: string[];
  finished: boolean;
};

/**
 * `results` are the person's private results by mandatory event ID. Only the admin has
 * them; without them, a recorded result counts as done whether or not they passed.
 */
export function standingOf(
  needs: Needs,
  checklist: ChecklistItem[],
  duesPaid: boolean,
  results?: Record<string, Pick<Result, "passed">>
): Standing {
  const isDone = ({ id, privateResult, completion }: ChecklistItem) =>
    results && privateResult ? results[id]?.passed === true : completion !== undefined;
  const describe = ({ id, name, privateResult }: ChecklistItem) =>
    privateResult && results?.[id]?.passed === false ? `${name} (not passed)` : name;

  const missed = checklist.filter((item) => !isDone(item));
  const missing = [
    ...listNeeds(needs),
    ...missed.filter((item) => !item.last).map(describe),
    ...(duesPaid ? [] : ["dues"]),
  ];
  const ready = missing.length === 0;
  return { ready, missing, finished: ready && missed.length === 0 };
}
