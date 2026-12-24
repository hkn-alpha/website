import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import type { RulesTestEnvironment } from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { ADMIN, clearDatabase, startEnvironment } from "./helpers";

const ADA = "ada@illinois.edu";
const GRACE = "grace@illinois.edu";

const HOUR = 60 * 60 * 1000;
const fromNow = (hours: number) => Timestamp.fromMillis(Date.now() + hours * HOUR);

let env: RulesTestEnvironment;

beforeAll(async () => {
  setLogLevel("silent"); // Refused requests are expected here
  env = await startEnvironment();
});

afterAll(() => env.cleanup());

const event = (fields = {}) => ({
  name: "Event",
  kind: "event",
  category: "social",
  pointOptions: [2],
  opensAt: fromNow(-1),
  closesAt: fromNow(1),
  ...fields,
});

beforeEach(async () => {
  await clearDatabase(env);
  await asServer(async (db) => {
    const batch = writeBatch(db);
    const set = (path: string, data: object) => batch.set(doc(db, path), data);

    set(`admins/${ADMIN}`, {});
    set("settings/current", {
      semester: "Test",
      claimsOpen: true,
      mandatory: {
        meeting: { levels: ["undergraduate", "graduate"] },
        olympics: { levels: ["undergraduate"] },
      },
    });

    set(`initiates/${ADA}`, { name: "Ada", level: "undergraduate", initiateId: "ada1", completed: {}, duesPaid: false });
    set(`initiates/${GRACE}`, { name: "Grace", level: "graduate", initiateId: "grace1", completed: {}, duesPaid: false });
    // On the roster by mistake: only Illinois emails should get in
    set("initiates/someone@gmail.com", { name: "Gmail", level: "graduate", initiateId: "gmail1" });
    set("leaderboard/ada1", { name: "Ada", points: 3 });
    set("leaderboard/grace1", { name: "Grace", points: 5 });

    set("events/open", event());
    set("events/other", event());
    set("events/upcoming", event({ opensAt: fromNow(1), closesAt: fromNow(2) }));
    set("events/closed", event({ opensAt: fromNow(-3), closesAt: fromNow(-0.01) }));
    set("events/task", event({ kind: "task", pointOptions: [1, 2, 3], closesAt: null }));
    set("events/meeting1", event({ mandatoryId: "meeting" }));
    set("events/meeting2", event({ mandatoryId: "meeting" }));
    set("events/olympics", event({ mandatoryId: "olympics" }));
    set("events/removed", event({ mandatoryId: "no-longer-in-settings" }));
    for (const id of [
      "open", "other", "upcoming", "closed", "task",
      "meeting1", "meeting2", "olympics", "removed",
    ]) {
      set(`eventCodes/${id}`, { code: `CODE-${id}` });
    }

    set("claims/past_ada1", { eventId: "past", initiateId: "ada1", points: 3 });
    set("claims/past_grace1", { eventId: "past", initiateId: "grace1", points: 5 });
    set("adjustments/forAda", { initiateId: "ada1", points: 1 });
    set("adjustments/forGrace", { initiateId: "grace1", points: 1 });
    set("results/interview_ada1", { mandatoryId: "interview", initiateId: "ada1", passed: false, note: "" });
    await batch.commit();
  });
});

/** Reads and writes without any rules, for setting up and checking results */
async function asServer<T>(run: (db: any) => Promise<T>): Promise<T> {
  let result: T;
  await env.withSecurityRulesDisabled(async (context) => {
    result = await run(context.firestore());
  });
  return result!;
}

const signedIn = (email: string, email_verified = true): any =>
  env.authenticatedContext(email, { email, email_verified }).firestore();
const signedOut = (): any => env.unauthenticatedContext().firestore();

const read = (db: any, path: string) => getDoc(doc(db, path));
const list = (db: any, path: string) => getDocs(collection(db, path));

type ClaimOptions = {
  eventId?: string;
  initiateId?: string;
  email?: string;
  claimId?: string;
  /** Overrides fields of the claim document */
  claim?: object;
  /** How much the leaderboard total rises; null leaves it out of the save */
  raise?: number | null;
  lastClaimId?: string | null;
  /** The mandatory event it ticks off; the claim then gives no points */
  ticks?: string;
  /** Further changes to save along with the claim */
  extra?: [path: string, change: object][];
};

/** The same three writes the website makes, with parts that a cheater could change */
function submitClaim(db: any, options: ClaimOptions = {}) {
  const { eventId = "open", initiateId = "ada1", email = ADA } = options;
  const claimId = options.claimId ?? `${eventId}_${initiateId}`;
  const claim = {
    eventId,
    initiateId,
    points: options.ticks ? 0 : 2,
    code: `CODE-${eventId}`,
    selfReported: eventId === "task",
    mandatory: !!options.ticks,
    createdAt: serverTimestamp(),
    ...options.claim,
  };
  const raise = options.raise === undefined ? claim.points : options.raise;
  const lastClaimId = options.lastClaimId === undefined ? claimId : options.lastClaimId;

  const batch = writeBatch(db);
  batch.set(doc(db, `claims/${claimId}`), claim);
  if (lastClaimId !== null) {
    batch.update(doc(db, `initiates/${email}`), {
      lastClaimId,
      ...(options.ticks && { [`completed.${options.ticks}`]: { claimId } }),
    });
  }
  if (raise !== null) {
    batch.update(doc(db, `leaderboard/${initiateId}`), { points: increment(raise) });
  }
  for (const [path, change] of options.extra ?? []) batch.update(doc(db, path), change);
  return batch.commit();
}

describe("people without access", () => {
  const outsiders: [string, () => any][] = [
    ["signed out", signedOut],
    ["an unverified email on the roster", () => signedIn(ADA, false)],
    ["a verified email that is not on the roster", () => signedIn("eve@illinois.edu")],
    ["a non-Illinois email on the roster", () => signedIn("someone@gmail.com")],
    ["an unverified admin email", () => signedIn(ADMIN, false)],
  ];

  test.each(outsiders)("%s can't read anything", async (_, connect) => {
    const db = connect();
    for (const name of [
      "admins", "settings", "initiates", "events", "eventCodes",
      "claims", "adjustments", "results", "leaderboard",
    ]) {
      await assertFails(list(db, name));
    }
    await assertFails(read(db, "settings/current"));
    await assertFails(read(db, "events/open"));
    await assertFails(read(db, "claims/past_ada1"));
    await assertFails(read(db, "leaderboard/ada1"));
    await assertFails(read(db, `initiates/${GRACE}`));
  });

  test.each(outsiders)("%s can't claim points", async (_, connect) => {
    await assertFails(submitClaim(connect()));
  });

  test("an unverified email can't read its own roster entry", async () => {
    await assertFails(read(signedIn(ADA, false), `initiates/${ADA}`));
  });

  test("a verified email can find out that it isn't on the roster", async () => {
    const entry = await assertSucceeds(
      read(signedIn("eve@illinois.edu"), "initiates/eve@illinois.edu")
    );
    expect(entry.exists()).toBe(false);
  });

  test("removing someone from the roster ends their access", async () => {
    await assertSucceeds(read(signedIn(ADA), "events/open"));
    await asServer((db) => deleteDoc(doc(db, `initiates/${ADA}`)));
    await assertFails(read(signedIn(ADA), "events/open"));
    await assertFails(submitClaim(signedIn(ADA)));
  });
});

describe("what an initiate can read", () => {
  test("settings, events and the leaderboard", async () => {
    const db = signedIn(ADA);
    await assertSucceeds(read(db, "settings/current"));
    await assertSucceeds(list(db, "events"));
    await assertSucceeds(list(db, "leaderboard"));
  });

  test("their own roster entry, but nobody else's", async () => {
    const db = signedIn(ADA);
    await assertSucceeds(read(db, `initiates/${ADA}`));
    await assertFails(read(db, `initiates/${GRACE}`));
    await assertFails(list(db, "initiates"));
  });

  test.each([
    ["claims", "past_ada1", "past_grace1"],
    ["adjustments", "forAda", "forGrace"],
  ])("their own %s, but nobody else's", async (name, own, other) => {
    const db = signedIn(ADA);
    const belongingTo = (id: string) =>
      getDocs(query(collection(db, name), where("initiateId", "==", id)));

    await assertSucceeds(read(db, `${name}/${own}`));
    expect((await assertSucceeds(belongingTo("ada1"))).size).toBe(1);
    await assertFails(read(db, `${name}/${other}`));
    await assertFails(belongingTo("grace1"));
    await assertFails(list(db, name));
  });

  test("never event codes", async () => {
    const db = signedIn(ADA);
    await assertFails(read(db, "eventCodes/open"));
    await assertFails(list(db, "eventCodes"));
  });

  test("never private results, not even their own", async () => {
    const db = signedIn(ADA);
    await assertFails(read(db, "results/interview_ada1"));
    await assertFails(read(db, "results/interview_grace1"));
    await assertFails(list(db, "results"));
    await assertFails(getDocs(query(collection(db, "results"), where("initiateId", "==", "ada1"))));
  });

  test("never who the admins are", async () => {
    const db = signedIn(ADA);
    await assertFails(read(db, `admins/${ADMIN}`));
    await assertFails(list(db, "admins"));
  });
});

describe("what an initiate can't change", () => {
  test.each([
    "admins/ada@illinois.edu",
    "settings/current",
    "events/open",
    "events/new",
    "eventCodes/open",
    "initiates/friend@illinois.edu",
    "adjustments/new",
    "results/interview_ada1",
    "results/new",
    "leaderboard/new",
    "anything/else",
  ])("%s", async (path) => {
    await assertFails(setDoc(doc(signedIn(ADA), path), { points: 100 }));
  });

  test.each([
    { level: "graduate" },
    { duesPaid: true },
    { completed: { meeting: { claimId: "past_ada1" } } },
    { completed: { meeting: { reason: "Excused" } } },
    { initiateId: "grace1" },
    { name: "Someone Else" },
    { lastClaimId: "past_ada1" },
    { lastClaimId: "made-up" },
  ])("their roster entry: %o", async (change) => {
    await assertFails(updateDoc(doc(signedIn(ADA), `initiates/${ADA}`), change));
  });

  test("an existing claim", async () => {
    const claim = doc(signedIn(ADA), "claims/past_ada1");
    await assertFails(updateDoc(claim, { points: 50 }));
    await assertFails(deleteDoc(claim));
  });

  test("anyone's leaderboard entry without a claim", async () => {
    const db = signedIn(ADA);
    await assertFails(updateDoc(doc(db, "leaderboard/ada1"), { points: 100 }));
    await assertFails(updateDoc(doc(db, "leaderboard/ada1"), { name: "The Best" }));
    await assertFails(updateDoc(doc(db, "leaderboard/grace1"), { points: 0 }));
    await assertFails(deleteDoc(doc(db, "leaderboard/grace1")));
  });

  test("their total by pointing at a claim that was already counted", async () => {
    await assertSucceeds(submitClaim(signedIn(ADA)));
    const db = signedIn(ADA);
    await assertFails(updateDoc(doc(db, "leaderboard/ada1"), { points: increment(2) }));

    const batch = writeBatch(db);
    batch.update(doc(db, `initiates/${ADA}`), { lastClaimId: "past_ada1" });
    batch.update(doc(db, "leaderboard/ada1"), { points: increment(3) });
    await assertFails(batch.commit());
  });
});

describe("claiming points", () => {
  const totalFor = (id: string) =>
    asServer(async (db) => (await read(db, `leaderboard/${id}`)).data()!.points);

  test("a correct claim is saved and raises the total", async () => {
    await assertSucceeds(submitClaim(signedIn(ADA)));
    expect(await totalFor("ada1")).toBe(5);
    expect(await totalFor("grace1")).toBe(5);
  });

  test("different events, and different people at one event, can all be claimed", async () => {
    await assertSucceeds(submitClaim(signedIn(ADA)));
    await assertSucceeds(submitClaim(signedIn(ADA), { eventId: "other" }));
    await assertSucceeds(submitClaim(signedIn(GRACE), { email: GRACE, initiateId: "grace1" }));
    expect(await totalFor("ada1")).toBe(7);
    expect(await totalFor("grace1")).toBe(7);
  });

  test("a task with no closing time accepts any of its point values", async () => {
    await assertSucceeds(submitClaim(signedIn(ADA), { eventId: "task", claim: { points: 3 } }));
    expect(await totalFor("ada1")).toBe(6);
  });

  test("the same event can't be claimed twice", async () => {
    await assertSucceeds(submitClaim(signedIn(ADA)));
    await assertFails(submitClaim(signedIn(ADA)));
    await assertFails(submitClaim(signedIn(ADA), { claimId: "open_ada1_again" }));
    expect(await totalFor("ada1")).toBe(5);
  });

  test("no claims while the admin has paused them", async () => {
    await asServer((db) => updateDoc(doc(db, "settings/current"), { claimsOpen: false }));
    await assertFails(submitClaim(signedIn(ADA)));
  });

  const refused: [string, ClaimOptions][] = [
    ["the wrong code", { claim: { code: "CODE-wrong" } }],
    ["another event's code", { claim: { code: "CODE-other" } }],
    ["an event that hasn't started", { eventId: "upcoming" }],
    ["an event whose window has closed", { eventId: "closed" }],
    ["an event that doesn't exist", { eventId: "imaginary" }],
    ["more points than the event gives", { claim: { points: 10 } }],
    ["points outside a task's options", { eventId: "task", claim: { points: 4 } }],
    ["a flexible claim not marked self-reported", { eventId: "task", claim: { selfReported: false } }],
    ["a made-up claim time", { claim: { createdAt: fromNow(-1) } }],
    ["extra fields", { claim: { note: "hi" } }],
    ["a claim for someone else", { initiateId: "grace1" }],
    ["a claim filed under someone else's ID", { claimId: "open_grace1" }],
    ["a total raised by too much", { raise: 50 }],
    ["a total raised by too little", { raise: 1 }],
    ["a total left unchanged", { raise: null }],
    ["a claim missing from the roster entry", { lastClaimId: null }],
    ["a different claim on the roster entry", { lastClaimId: "past_ada1" }],
  ];

  test.each(refused)("refuses %s", async (_, options) => {
    await assertFails(submitClaim(signedIn(ADA), options));
    expect(await totalFor("ada1")).toBe(3);
  });

  test.each<[string, string, object]>([
    ["their level", `initiates/${ADA}`, { level: "graduate" }],
    ["whether they paid dues", `initiates/${ADA}`, { duesPaid: true }],
    ["their checklist", `initiates/${ADA}`, { "completed.meeting": { claimId: "open_ada1" } }],
    ["their leaderboard ID", `initiates/${ADA}`, { initiateId: "grace1" }],
    ["their leaderboard name", "leaderboard/ada1", { name: "The Best" }],
    ["someone else's roster entry", `initiates/${GRACE}`, { lastClaimId: "open_ada1" }],
    ["someone else's total", "leaderboard/grace1", { points: increment(2) }],
    ["an older claim", "claims/past_ada1", { points: 50 }],
  ])("a correct claim can't also change %s", async (_, path, change) => {
    await assertFails(submitClaim(signedIn(ADA), { extra: [[path, change]] }));
    expect(await totalFor("ada1")).toBe(3);
  });

  test("two claims can't be saved together while counting only one", async () => {
    const db = signedIn(ADA);
    const batch = writeBatch(db);
    for (const eventId of ["open", "other"]) {
      batch.set(doc(db, `claims/${eventId}_ada1`), {
        eventId,
        initiateId: "ada1",
        points: 2,
        code: `CODE-${eventId}`,
        selfReported: false,
        mandatory: false,
        createdAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, `initiates/${ADA}`), { lastClaimId: "open_ada1" });
    batch.update(doc(db, "leaderboard/ada1"), { points: increment(2) });
    await assertFails(batch.commit());
  });
});

describe("mandatory events", () => {
  const roster = (email: string) =>
    asServer(async (db) => (await read(db, `initiates/${email}`)).data()!);
  const totalFor = (id: string) =>
    asServer(async (db) => (await read(db, `leaderboard/${id}`)).data()!.points);
  const GRACES = { email: GRACE, initiateId: "grace1" };

  test("the first one is ticked off without points, and the next one gives points", async () => {
    const db = signedIn(ADA);
    await assertSucceeds(submitClaim(db, { eventId: "meeting1", ticks: "meeting" }));
    expect((await roster(ADA)).completed).toEqual({ meeting: { claimId: "meeting1_ada1" } });
    expect(await totalFor("ada1")).toBe(3);

    await assertFails(submitClaim(db, { eventId: "meeting2", ticks: "meeting" }));
    await assertSucceeds(submitClaim(db, { eventId: "meeting2" }));
    expect((await roster(ADA)).completed).toEqual({ meeting: { claimId: "meeting1_ada1" } });
    expect(await totalFor("ada1")).toBe(5);
  });

  test("each mandatory event is ticked off separately", async () => {
    const db = signedIn(ADA);
    await assertSucceeds(submitClaim(db, { eventId: "meeting1", ticks: "meeting" }));
    await assertSucceeds(submitClaim(db, { eventId: "olympics", ticks: "olympics" }));
    expect(Object.keys((await roster(ADA)).completed).sort()).toEqual(["meeting", "olympics"]);
  });

  test("graduates get points for the Olympics, which isn't mandatory for them", async () => {
    const db = signedIn(GRACE);
    await assertFails(submitClaim(db, { ...GRACES, eventId: "olympics", ticks: "olympics" }));
    await assertSucceeds(submitClaim(db, { ...GRACES, eventId: "olympics" }));
    expect(await totalFor("grace1")).toBe(7);
    expect((await roster(GRACE)).completed).toEqual({});
  });

  test("once excused by the admin, a meeting gives points", async () => {
    await asServer((db) =>
      updateDoc(doc(db, `initiates/${ADA}`), { "completed.meeting": { reason: "Sick" } })
    );
    await assertSucceeds(submitClaim(signedIn(ADA), { eventId: "meeting1" }));
    expect((await roster(ADA)).completed).toEqual({ meeting: { reason: "Sick" } });
  });

  test("an event whose mandatory entry was removed is an ordinary event", async () => {
    await assertSucceeds(submitClaim(signedIn(ADA), { eventId: "removed" }));
  });

  test.each<[string, ClaimOptions]>([
    ["points for the first one", { eventId: "meeting1" }],
    ["points while also ticking it off", { ticks: "meeting", claim: { points: 2 } }],
    ["ticking off a different one", { ticks: "olympics" }],
    ["ticking one off with an ordinary event", { eventId: "open", ticks: "meeting" }],
    ["ticking one off with the wrong code", { ticks: "meeting", claim: { code: "CODE-open" } }],
    [
      "ticking off two at once",
      { ticks: "meeting", extra: [[`initiates/${ADA}`, { "completed.olympics": { claimId: "meeting1_ada1" } }]] },
    ],
    ["passing it off as an ordinary event", { claim: { points: 0, mandatory: false } }],
    [
      "claiming it without ticking it off",
      { claim: { points: 0, mandatory: true } },
    ],
    [
      "writing something else on the checklist",
      { ticks: "meeting", extra: [[`initiates/${ADA}`, { "completed.meeting": { reason: "Excused" } }]] },
    ],
  ])("refuses %s", async (_, options) => {
    await assertFails(submitClaim(signedIn(ADA), { eventId: "meeting1", ...options }));
    expect((await roster(ADA)).completed).toEqual({});
    expect(await totalFor("ada1")).toBe(3);
  });
});

describe("the admin", () => {
  test.each([
    "settings", "initiates", "events", "eventCodes",
    "claims", "adjustments", "results", "leaderboard",
  ])("can read, add, change and delete %s", async (name) => {
    const db = signedIn(ADMIN);
    const entry = doc(db, `${name}/new`);
    await assertSucceeds(list(db, name));
    await assertSucceeds(setDoc(entry, { points: 1 }));
    await assertSucceeds(updateDoc(entry, { points: 2 }));
    await assertSucceeds(deleteDoc(entry));
  });

  test("can confirm being an admin, but can't add or remove admins", async () => {
    const db = signedIn(ADMIN);
    await assertSucceeds(read(db, `admins/${ADMIN}`));
    await assertFails(list(db, "admins"));
    await assertFails(setDoc(doc(db, "admins/friend@example.com"), {}));
    await assertFails(deleteDoc(doc(db, `admins/${ADMIN}`)));
  });

  test("loses access when removed from the admin list", async () => {
    await asServer((db) => deleteDoc(doc(db, `admins/${ADMIN}`)));
    await assertFails(list(signedIn(ADMIN), "claims"));
  });
});
