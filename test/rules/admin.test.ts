import type { RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, doc, getDoc, getDocs, setDoc, Timestamp } from "firebase/firestore";
import { get } from "svelte/store";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import {
  addCorrection,
  addEvents,
  closeEvent,
  excuse,
  removeExcuse,
  setDuesPaid,
  DEFAULT_SETTINGS,
  deleteEvent,
  removeClaim,
  removeCorrection,
  removePerson,
  removeResult,
  savePeople,
  saveResult,
  saveSettings,
  updateEvent,
} from "../../src/lib/initiation/admin";
import type { RosterEntry } from "../../src/lib/initiation/admin";
import { exportFiles } from "../../src/lib/initiation/export";
import { watchCollection, watchDocument } from "../../src/lib/initiation/live";
import { signIn, signOut } from "../../src/lib/initiation/session";
import {
  deleteSemester,
  isUnchanged,
  loadSnapshot,
  recalculateTotals,
  setClaimsOpen,
} from "../../src/lib/initiation/semester";
import type { Level } from "../../src/lib/initiation/types";
import { ADMIN, clearAccounts, clearDatabase, createVerifiedAccount, startEnvironment } from "./helpers";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await startEnvironment();
});

afterAll(async () => {
  await signOut();
  await env.cleanup();
});

beforeEach(async () => {
  await signOut();
  await clearAccounts();
  await clearDatabase(env);
  await asServer((db) => setDoc(doc(db, `admins/${ADMIN}`), {}));
  await createVerifiedAccount(ADMIN, "admin-password");
  await signIn(ADMIN, "admin-password");
});

async function asServer<T>(run: (db: any) => Promise<T>): Promise<T> {
  let result: T;
  await env.withSecurityRulesDisabled(async (context) => {
    result = await run(context.firestore());
  });
  return result!;
}

const read = (path: string) =>
  asServer(async (db) => (await getDoc(doc(db, path))).data() as any);
const list = (name: string) =>
  asServer(async (db) =>
    (await getDocs(collection(db, name))).docs.map((d) => ({ ...d.data(), id: d.id } as any))
  );
const write = (path: string, data: object) => asServer((db) => setDoc(doc(db, path), data));

const person = (name: string, level: Level = "undergraduate") => ({
  name,
  email: `${name.toLowerCase()}@illinois.edu`,
  level,
});

const draft = (fields = {}) => ({
  name: "Bowling",
  kind: "event" as const,
  category: "social" as const,
  mandatoryId: null as string | null,
  pointOptions: [2],
  opensAt: new Date("2027-01-25T18:00"),
  closesAt: new Date("2027-01-28T20:00") as Date | null,
  code: "bowl-1",
  ...fields,
});

test("importing people gives each a roster entry and a leaderboard entry", async () => {
  await savePeople([person("Ada"), person("Alan", "graduate")], []);
  const [ada, alan] = await list("initiates");
  expect(ada).toMatchObject({ id: "ada@illinois.edu", name: "Ada", level: "undergraduate" });
  expect(alan.initiateId).not.toBe(ada.initiateId);
  expect(await read(`leaderboard/${ada.initiateId}`)).toEqual({ name: "Ada", points: 0 });
});

test("a whole semester's roster and events can be imported at once", async () => {
  await savePeople(Array.from({ length: 300 }, (_, i) => person(`Person${i}`)), []);
  await addEvents(Array.from({ length: 100 }, (_, i) => draft({ name: `Event ${i}` })));
  expect(await list("initiates")).toHaveLength(300);
  expect(await list("leaderboard")).toHaveLength(300);
  expect(await list("eventCodes")).toHaveLength(100);
});

test("importing again updates people without changing their points", async () => {
  await savePeople([person("Ada")], []);
  const roster: RosterEntry[] = await list("initiates");
  const { initiateId } = roster[0];
  await write(`leaderboard/${initiateId}`, { name: "Ada", points: 7 });
  await setDuesPaid("ada@illinois.edu", true);
  await excuse("ada@illinois.edu", "olympics", "Injured");

  await savePeople([{ ...person("Ada", "graduate"), name: "Ada L" }, person("Grace")], roster);
  expect(await read("initiates/ada@illinois.edu")).toEqual({
    name: "Ada L",
    level: "graduate",
    initiateId,
    duesPaid: true,
    completed: { olympics: { reason: "Injured" } },
  });
  expect(await read(`leaderboard/${initiateId}`)).toEqual({ name: "Ada L", points: 7 });
  expect(await list("initiates")).toHaveLength(2);
});

test("removing someone deletes their records and nobody else's", async () => {
  await savePeople([person("Ada"), person("Grace")], []);
  const [ada, grace]: RosterEntry[] = await list("initiates");
  for (const { initiateId } of [ada, grace]) {
    await write(`claims/e_${initiateId}`, { eventId: "e", initiateId, points: 1 });
    await write(`adjustments/${initiateId}`, { initiateId, points: 1 });
    await write(`results/interview_${initiateId}`, { initiateId, passed: true });
  }

  await removePerson(ada);
  for (const name of ["initiates", "leaderboard", "claims", "adjustments", "results"]) {
    const left = await list(name);
    expect(left, name).toHaveLength(1);
    expect(JSON.stringify(left[0])).toContain(grace.initiateId);
  }
});

test("events are saved with their code kept apart, or a generated one", async () => {
  await addEvents([draft(), draft({ name: "Editing", kind: "task", closesAt: null, code: "" })]);
  const events = await list("events");
  const bowling = events.find((e) => e.name === "Bowling");
  const editing = events.find((e) => e.name === "Editing");
  expect(bowling).not.toHaveProperty("code");
  expect(bowling.closesAt.toDate()).toEqual(new Date("2027-01-28T20:00"));
  expect(editing.closesAt).toBeNull();
  expect(await read(`eventCodes/${bowling.id}`)).toEqual({ code: "BOWL-1" });
  expect((await read(`eventCodes/${editing.id}`)).code).toMatch(/^SOCIAL-.{5}$/);
});

test("fixing an event's points also fixes the points people already claimed", async () => {
  await addEvents([draft()]);
  const [{ id }] = await list("events");
  await write(`claims/${id}_a`, { eventId: id, initiateId: "a", points: 2 });
  await write("claims/other_a", { eventId: "other", initiateId: "a", points: 5 });
  await write("leaderboard/a", { name: "Ada", points: 7 });

  await updateEvent(id, draft({ pointOptions: [3] }));
  expect((await read(`claims/${id}_a`)).points).toBe(3);
  expect((await read("claims/other_a")).points).toBe(5);
  expect((await read("leaderboard/a")).points).toBe(8);

  // Once initiates can choose, what they claimed is left alone
  await updateEvent(id, draft({ pointOptions: [1, 2] }));
  expect((await read(`claims/${id}_a`)).points).toBe(3);
});

test("mandatory events can be ticked off by hand, and undone", async () => {
  await savePeople([person("Ada")], []);
  const completed = async () => (await read("initiates/ada@illinois.edu")).completed;
  await excuse("ada@illinois.edu", "welcome", "Class conflict");
  await excuse("ada@illinois.edu", "election", "Voted remotely");
  await removeExcuse("ada@illinois.edu", "welcome");
  expect(await completed()).toEqual({ election: { reason: "Voted remotely" } });
});

test("a private result looks the same to the initiate whether or not they passed", async () => {
  await savePeople([person("Ada"), person("Grace")], []);
  const [ada, grace]: RosterEntry[] = await list("initiates");
  await saveResult(ada, "interview", { passed: true, note: "" });
  await saveResult(grace, "interview", { passed: false, note: "Private" });

  const own = async ({ id }: RosterEntry) => (await read(`initiates/${id}`)).completed;
  expect(await own(ada)).toEqual({ interview: { reason: "Recorded by the board" } });
  expect(await own(grace)).toEqual(await own(ada));
  expect(await read(`results/interview_${grace.initiateId}`)).toEqual({
    mandatoryId: "interview",
    initiateId: grace.initiateId,
    passed: false,
    note: "Private",
  });

  await removeResult(grace, "interview");
  expect(await own(grace)).toEqual({});
  expect(await list("results")).toHaveLength(1);
});

test("a private result doesn't replace or undo a claim", async () => {
  const { ada, initiateId } = await setUpAda();
  await saveResult(ada, "generalMeeting", { passed: true, note: "" });
  await removeResult(ada, "generalMeeting");
  expect((await read("initiates/ada@illinois.edu")).completed.generalMeeting).toEqual({
    claimId: `meeting_${initiateId}`,
  });
});

test("changing a mandatory event's points leaves the claims that ticked it off", async () => {
  await addEvents([draft({ mandatoryId: "generalMeeting" })]);
  const [{ id }] = await list("events");
  await write(`claims/${id}_a`, { eventId: id, initiateId: "a", points: 0, mandatory: true });
  await write(`claims/${id}_b`, { eventId: id, initiateId: "b", points: 2, mandatory: false });
  await write("leaderboard/a", { name: "Ada", points: 0 });
  await write("leaderboard/b", { name: "Bob", points: 2 });

  expect(await updateEvent(id, draft({ mandatoryId: "generalMeeting", pointOptions: [3] }))).toBe(true);
  expect((await read(`claims/${id}_a`)).points).toBe(0);
  expect((await read("leaderboard/a")).points).toBe(0);
  expect((await read("leaderboard/b")).points).toBe(3);

  // Checklists would be wrong if it stopped counting as a meeting now
  expect(await updateEvent(id, draft({ name: "Changed" }))).toBe(false);
  expect((await read(`events/${id}`)).name).toBe("Bowling");
});

test("an event can be closed, but only deleted if nobody claimed it", async () => {
  await addEvents([draft({ closesAt: null }), draft({ name: "Unclaimed" })]);
  const events = await list("events");
  const claimed = events.find((e) => e.name === "Bowling").id;
  const unclaimed = events.find((e) => e.name === "Unclaimed").id;
  await write(`claims/${claimed}_a`, { eventId: claimed, initiateId: "a", points: 2 });

  await closeEvent(claimed);
  expect((await read(`events/${claimed}`)).closesAt.toMillis()).toBeLessThanOrEqual(Date.now());

  expect(await deleteEvent(claimed)).toBe(false);
  expect(await deleteEvent(unclaimed)).toBe(true);
  expect((await list("events")).map((e) => e.id)).toEqual([claimed]);
  expect((await list("eventCodes")).map((e) => e.id)).toEqual([claimed]);
});

test("the page sees saved changes without reloading", async () => {
  const settings = watchDocument("settings/current");
  const events = watchCollection<{ name: string }>("events");
  const stop = [settings.subscribe(() => {}), events.subscribe(() => {})];
  // Events from earlier tests are still being dropped from memory at first
  await vi.waitFor(() => {
    expect(get(settings)).toBeNull();
    expect(get(events)).toEqual([]);
  });

  await saveSettings({ ...DEFAULT_SETTINGS, semester: "Spring" });
  await addEvents([draft()]);
  await vi.waitFor(() => {
    expect(get(settings)).toMatchObject({ semester: "Spring", claimWindowHours: 72 });
    expect(get(events)).toMatchObject([{ name: "Bowling" }]);
  });
  stop.forEach((unsubscribe) => unsubscribe());
});

/** Ada on the roster with a claim for one event, and a ticked off General Meeting */
async function setUpAda() {
  await saveSettings({ ...DEFAULT_SETTINGS, semester: "Spring 2027", duesAmount: 12 });
  await savePeople([person("Ada")], []);
  await addEvents([draft()]);
  const [ada]: RosterEntry[] = await list("initiates");
  const [{ id: eventId }] = await list("events");
  const { initiateId } = ada;
  const claim = { eventId, initiateId, code: "X", selfReported: false, createdAt: Timestamp.now() };
  await write(`claims/${eventId}_${initiateId}`, { ...claim, points: 2, mandatory: false });
  await write(`claims/meeting_${initiateId}`, {
    ...claim,
    eventId: "meeting",
    points: 0,
    mandatory: true,
  });
  await write("initiates/ada@illinois.edu", {
    name: "Ada",
    level: "undergraduate",
    initiateId,
    duesPaid: true,
    completed: {
      generalMeeting: { claimId: `meeting_${initiateId}` },
      welcome: { reason: "Sick" },
    },
  });
  await write(`leaderboard/${initiateId}`, { name: "Ada", points: 2 });
  const total = async () => (await read(`leaderboard/${initiateId}`)).points;
  return { ada, initiateId, eventId, total };
}

test("corrections change the total, and can be undone only once", async () => {
  const { initiateId, total } = await setUpAda();
  await addCorrection({ initiateId, category: "social", points: -1, reason: "Left early" });
  expect(await total()).toBe(1);

  const [{ id }] = await list("adjustments");
  await Promise.all([removeCorrection(id), removeCorrection(id)]);
  expect(await total()).toBe(2);
  expect(await list("adjustments")).toEqual([]);
});

test("removing a claim takes back its points only once", async () => {
  const { ada, initiateId, eventId, total } = await setUpAda();
  const id = `${eventId}_${initiateId}`;
  await Promise.all([removeClaim(id, ada), removeClaim(id, ada)]);
  expect(await total()).toBe(0);
  expect(await list("claims")).toHaveLength(1);
});

test("removing a mandatory claim unticks just that event", async () => {
  const { ada, initiateId, total } = await setUpAda();
  await removeClaim(`meeting_${initiateId}`, ada);
  expect((await read("initiates/ada@illinois.edu")).completed).toEqual({
    welcome: { reason: "Sick" },
  });
  expect(await total()).toBe(2);
});

test("recalculating fixes wrong totals and leaves claims open or paused as before", async () => {
  const { initiateId, total } = await setUpAda();
  await addCorrection({ initiateId, category: "flex", points: 3, reason: "Helped out" });
  await write(`leaderboard/${initiateId}`, { name: "Ada", points: 99 });

  expect(await recalculateTotals()).toBe(1);
  expect(await total()).toBe(5);
  expect(await recalculateTotals()).toBe(0);
  expect((await read("settings/current")).claimsOpen).toBe(true);

  await setClaimsOpen(false);
  await recalculateTotals();
  expect((await read("settings/current")).claimsOpen).toBe(false);
});

test("a change after the export is noticed", async () => {
  const { initiateId } = await setUpAda();
  const snapshot = await loadSnapshot();
  expect(await isUnchanged(snapshot)).toBe(true);
  expect(exportFiles(snapshot)[0].csv).toContain("Ada,ada@illinois.edu,undergraduate,2,0,0,2");

  await addCorrection({ initiateId, category: "social", points: 1, reason: "Late fix" });
  expect(await isUnchanged(snapshot)).toBe(false);

  const latest = await loadSnapshot();
  await saveResult(latest.roster[0], "interview", { passed: true, note: "" });
  expect(await isUnchanged(latest)).toBe(false);
});

test("ending a semester deletes its data, and keeps the requirements and the admin", async () => {
  const { ada } = await setUpAda();
  await saveResult(ada, "interview", { passed: true, note: "" });
  await savePeople(Array.from({ length: 450 }, (_, i) => person(`Person${i}`)), []);
  await setClaimsOpen(false);
  await deleteSemester();

  const deleted = [
    "initiates", "claims", "adjustments", "results", "leaderboard", "events", "eventCodes",
  ];
  for (const name of deleted) {
    expect(await list(name), name).toEqual([]);
  }
  expect(await read("settings/current")).toEqual({
    ...DEFAULT_SETTINGS,
    semester: "",
    duesAmount: 12,
  });
  expect(await list("admins")).toHaveLength(1);
});
