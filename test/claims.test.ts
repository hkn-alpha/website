import { Timestamp } from "firebase/firestore";
import { expect, test } from "vitest";
import { DEFAULT_SETTINGS } from "../src/lib/initiation/admin";
import { claimableEvents, ticksOff } from "../src/lib/initiation/claims";
import { rankEntries } from "../src/lib/initiation/leaderboard";
import type { Initiate, PointEvent } from "../src/lib/initiation/types";

const { mandatory } = DEFAULT_SETTINGS;
const NOW = new Date("2027-02-01T12:00").getTime();
const at = (hours: number) => Timestamp.fromMillis(NOW + hours * 60 * 60 * 1000);

const person = (level: Initiate["level"], ...done: string[]) => ({
  level,
  completed: Object.fromEntries(done.map((id) => [id, { claimId: "x" }])),
});

const event = (id: string, fields: Partial<PointEvent> = {}) => ({
  id,
  name: id,
  kind: "event" as const,
  category: "social" as const,
  mandatoryId: null,
  pointOptions: [1],
  opensAt: at(-1),
  closesAt: at(1),
  ...fields,
});

test("a mandatory event is ticked off once, and only by those who need it", () => {
  const olympics = { mandatoryId: "olympics" };
  expect(ticksOff(olympics, person("undergraduate"), mandatory)).toBe(true);
  expect(ticksOff(olympics, person("undergraduate", "olympics"), mandatory)).toBe(false);
  expect(ticksOff(olympics, person("graduate"), mandatory)).toBe(false);
  expect(ticksOff({ mandatoryId: "removed" }, person("graduate"), mandatory)).toBe(false);
  expect(ticksOff({ mandatoryId: null }, person("graduate"), mandatory)).toBe(false);
});

test("only open, unclaimed events are offered", () => {
  const events = [
    event("open"),
    event("claimed"),
    event("upcoming", { opensAt: at(1), closesAt: at(2) }),
    event("closed", { closesAt: at(-0.1) }),
    event("a task", { kind: "task", closesAt: null }),
  ];
  const offered = claimableEvents(
    events,
    [{ eventId: "claimed" }],
    person("undergraduate"),
    mandatory,
    NOW
  );
  expect(offered.map((e) => e.id)).toEqual(["a task", "open"]);
});

test("a mandatory event without points is offered only to those who still need it", () => {
  const election = [event("election", { mandatoryId: "election", pointOptions: [] })];
  const offered = (...done: string[]) =>
    claimableEvents(election, [], person("graduate", ...done), mandatory, NOW).length;
  expect(offered()).toBe(1);
  expect(offered("election")).toBe(0);
});

test("ties share a rank, and names break ties in the order shown", () => {
  const entries = [
    { id: "a", name: "Zoe", points: 5 },
    { id: "b", name: "Ada", points: 5 },
    { id: "c", name: "Bob", points: 9 },
    { id: "d", name: "Cy", points: 0 },
  ];
  expect(rankEntries(entries).map((e) => [e.rank, e.name])).toEqual([
    [1, "Bob"],
    [2, "Ada"],
    [2, "Zoe"],
    [4, "Cy"],
  ]);
});
