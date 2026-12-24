import { describe, expect, test } from "vitest";
import { DEFAULT_SETTINGS } from "../src/lib/initiation/admin";
import { duesStatus, formatDay } from "../src/lib/initiation/dues";
import {
  checklistFor,
  describeNeeds,
  isComplete,
  pointsNeeded,
  standingOf,
  sumPoints,
} from "../src/lib/initiation/points";
import type { Category } from "../src/lib/initiation/types";

const UNDERGRADUATE = { social: 12, service: 12, total: 30 };
const GRADUATE = { social: 6, service: 6, total: 15 };

const earned = (social: number, service: number, flex: number) => ({
  social,
  service,
  flex,
  total: social + service + flex,
});

describe("adding up points", () => {
  const events: Record<string, { category: Category }> = {
    party: { category: "social" },
    tutoring: { category: "service" },
    talk: { category: "flex" },
  };

  test("nothing claimed yet", () => {
    expect(sumPoints([], [], events)).toEqual(earned(0, 0, 0));
  });

  test("claims count toward their event's category and the total", () => {
    const claims = [
      { eventId: "party", points: 2 },
      { eventId: "party", points: 1 },
      { eventId: "tutoring", points: 3 },
      { eventId: "talk", points: 4 },
    ];
    expect(sumPoints(claims, [], events)).toEqual(earned(3, 3, 4));
  });

  test("corrections can add or remove points", () => {
    const claims = [{ eventId: "party", points: 5 }];
    const adjustments = [
      { category: "social" as const, points: -2 },
      { category: "flex" as const, points: 1 },
    ];
    expect(sumPoints(claims, adjustments, events)).toEqual(earned(3, 0, 1));
  });

  test("a claim for a deleted event still counts toward the total", () => {
    const totals = sumPoints([{ eventId: "deleted", points: 2 }], [], events);
    expect(totals).toEqual({ social: 0, service: 0, flex: 0, total: 2 });
  });
});

describe("what is still needed", () => {
  test.each([
    ["exactly enough with flex", earned(12, 12, 6), UNDERGRADUATE],
    ["extra social and service instead of flex", earned(15, 15, 0), UNDERGRADUATE],
    ["more than enough", earned(20, 20, 10), UNDERGRADUATE],
    ["graduate minimums", earned(6, 6, 3), GRADUATE],
  ])("done: %s", (_, totals, required) => {
    expect(isComplete(pointsNeeded(totals, required))).toBe(true);
  });

  test.each([
    ["starting out", earned(0, 0, 0), UNDERGRADUATE, { social: 12, service: 12, any: 6 }],
    ["starting out as a graduate", earned(0, 0, 0), GRADUATE, { social: 6, service: 6, any: 3 }],
    ["30 points, but short on social", earned(10, 14, 6), UNDERGRADUATE, { social: 2, service: 0, any: 0 }],
    ["flex can't replace social or service", earned(0, 0, 30), UNDERGRADUATE, { social: 12, service: 12, any: 0 }],
    ["both minimums met, but short overall", earned(12, 12, 0), UNDERGRADUATE, { social: 0, service: 0, any: 6 }],
    ["missing social points also raise the total", earned(10, 12, 0), UNDERGRADUATE, { social: 2, service: 0, any: 6 }],
    ["graduate total isn't enough for an undergraduate", earned(6, 6, 3), UNDERGRADUATE, { social: 6, service: 6, any: 3 }],
  ])("not done: %s", (_, totals, required, needs) => {
    expect(pointsNeeded(totals, required)).toEqual(needs);
    expect(isComplete(needs)).toBe(false);
  });
});

describe("the message shown to initiates", () => {
  test.each([
    [{ social: 0, service: 0, any: 0 }, "You've met all the point requirements!"],
    [{ social: 2, service: 0, any: 0 }, "You still need 2 social points."],
    [{ social: 0, service: 1, any: 0 }, "You still need 1 service point."],
    [{ social: 0, service: 0, any: 6 }, "You still need 6 points of any kind."],
    [{ social: 1, service: 0, any: 1 }, "You still need 1 social point and 1 more point of any kind."],
    [
      { social: 12, service: 12, any: 6 },
      "You still need 12 social points, 12 service points and 6 more points of any kind.",
    ],
  ])("%o", (needs, message) => {
    expect(describeNeeds(needs)).toBe(message);
  });
});

describe("mandatory events and readiness", () => {
  const { mandatory } = DEFAULT_SETTINGS;
  const NOTHING_NEEDED = { social: 0, service: 0, any: 0 };
  const done = (...ids: string[]) =>
    Object.fromEntries(ids.map((id) => [id, { claimId: `${id}_1` }]));
  const BEFORE_CEREMONY = done("welcome", "olympics", "generalMeeting", "interview", "election");

  test("undergraduates have six, and graduates skip the Olympics", () => {
    const names = (level: "undergraduate" | "graduate") =>
      checklistFor({ level, completed: {} }, mandatory).map((item) => item.name);
    expect(names("undergraduate")).toEqual([
      "Initiate Welcome",
      "Initiate Olympics",
      "General Meeting",
      "Interview",
      "HKN Election",
      "HKN Initiation Ceremony",
    ]);
    expect(names("graduate")).toHaveLength(5);
    expect(names("graduate")).not.toContain("Initiate Olympics");
  });

  const standing = (completed: object, duesPaid = true, needs = NOTHING_NEEDED) =>
    standingOf(
      needs,
      checklistFor({ level: "undergraduate", completed: completed as any }, mandatory),
      duesPaid
    );

  test("someone is ready before the ceremony, and finished after it", () => {
    expect(standing(BEFORE_CEREMONY)).toEqual({ ready: true, missing: [], finished: false });
    expect(standing({ ...BEFORE_CEREMONY, ceremony: { reason: "Attended" } }).finished).toBe(true);
  });

  test("points, mandatory events and dues are all needed", () => {
    expect(standing(done("welcome"), false, { social: 2, service: 0, any: 0 })).toEqual({
      ready: false,
      missing: ["2 social points", "Initiate Olympics", "General Meeting", "Interview", "HKN Election", "dues"],
      finished: false,
    });
    expect(standing(BEFORE_CEREMONY, false).ready).toBe(false);
  });

  test("the admin sees that a private result must be a pass", () => {
    const missing = (results?: Record<string, { passed: boolean }>) => {
      const checklist = checklistFor(
        { level: "undergraduate", completed: BEFORE_CEREMONY },
        mandatory
      );
      return standingOf(NOTHING_NEEDED, checklist, true, results).missing;
    };
    expect(missing({ interview: { passed: true } })).toEqual([]);
    expect(missing({ interview: { passed: false } })).toEqual(["Interview (not passed)"]);
    expect(missing({})).toEqual(["Interview"]);
    // The initiate's own page has no results, and must not hint at one
    expect(missing()).toEqual([]);
  });
});

test("dues can be paid until the end of the last day", () => {
  const at = (time: string) => new Date(time).getTime();
  expect(duesStatus(false, "2027-02-05", at("2027-02-05T23:30"))).toBe("due");
  expect(duesStatus(false, "2027-02-05", at("2027-02-06T00:01"))).toBe("overdue");
  expect(duesStatus(true, "2027-02-05", at("2027-02-06T00:01"))).toBe("paid");
  expect(duesStatus(false, null, at("2027-02-06T00:01"))).toBe("due");
  expect(formatDay("2027-02-05")).toBe("Friday, February 5");
});
