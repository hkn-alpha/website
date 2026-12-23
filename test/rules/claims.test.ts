import type { RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, Timestamp, updateDoc } from "firebase/firestore";
import { get } from "svelte/store";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../../src/lib/initiation/admin";
import { claimPoints, describeClaimError } from "../../src/lib/initiation/claims";
import { watchEntriesOf } from "../../src/lib/initiation/live";
import { signIn, signOut } from "../../src/lib/initiation/session";
import type { Initiate, Level, PointEvent } from "../../src/lib/initiation/types";
import { clearAccounts, clearDatabase, createVerifiedAccount, startEnvironment } from "./helpers";

// The website's own claiming code against the real security rules

const ADA = "ada@illinois.edu";
const { mandatory } = DEFAULT_SETTINGS;

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await startEnvironment();
});

afterAll(async () => {
  await signOut();
  await env.cleanup();
});

const asServer = async <T>(run: (db: any) => Promise<T>): Promise<T> => {
  let result: T;
  await env.withSecurityRulesDisabled(async (context) => {
    result = await run(context.firestore());
  });
  return result!;
};
const read = (path: string) =>
  asServer(async (db) => (await getDoc(doc(db, path))).data() as any);

const event = (id: string, fields: Partial<PointEvent> = {}) => ({
  id,
  name: id,
  kind: "event" as const,
  category: "social" as const,
  mandatoryId: null,
  pointOptions: [2],
  opensAt: Timestamp.fromMillis(Date.now() - 1000 * 60),
  closesAt: null,
  ...fields,
});
const events = {
  bowling: event("bowling"),
  editing: event("editing", { kind: "task", pointOptions: [1, 2, 3] }),
  meeting1: event("meeting1", { mandatoryId: "generalMeeting", pointOptions: [1] }),
  meeting2: event("meeting2", { mandatoryId: "generalMeeting", pointOptions: [1] }),
  olympics: event("olympics", { mandatoryId: "olympics" }),
};

async function setUp(level: Level) {
  await asServer(async (db) => {
    await setDoc(doc(db, "settings/current"), DEFAULT_SETTINGS);
    await setDoc(doc(db, `initiates/${ADA}`), {
      name: "Ada",
      level,
      initiateId: "ada1",
      completed: {},
      duesPaid: false,
    });
    await setDoc(doc(db, "leaderboard/ada1"), { name: "Ada", points: 0 });
    for (const { id, ...fields } of Object.values(events)) {
      await setDoc(doc(db, `events/${id}`), fields);
      await setDoc(doc(db, `eventCodes/${id}`), { code: "RIGHT" });
    }
  });
}

beforeEach(async () => {
  await signOut();
  await clearAccounts();
  await clearDatabase(env);
  await setUp("undergraduate");
  await createVerifiedAccount(ADA, "ada-password");
  await signIn(ADA, "ada-password");
});

const claim = async (id: keyof typeof events, points = 0, code = " right ") =>
  claimPoints({
    email: ADA,
    me: (await read(`initiates/${ADA}`)) as Initiate,
    event: events[id],
    mandatory,
    points,
    code,
  });
const total = async () => (await read("leaderboard/ada1")).points;

test("events and tasks add points", async () => {
  await claim("bowling", 2);
  await claim("editing", 3);
  expect(await total()).toBe(5);
  expect(await read("claims/bowling_ada1")).toMatchObject({ points: 2, selfReported: false });
  expect(await read("claims/editing_ada1")).toMatchObject({ points: 3, selfReported: true });
});

test("the first General Meeting is ticked off, and the second gives points", async () => {
  await claim("meeting1", 1);
  expect(await total()).toBe(0);
  await claim("meeting2", 1);
  expect(await total()).toBe(1);
  expect((await read(`initiates/${ADA}`)).completed).toEqual({
    generalMeeting: { claimId: "meeting1_ada1" },
  });
});

test("the Olympics tick off for undergraduates and give graduates points", async () => {
  await claim("olympics", 2);
  expect(await total()).toBe(0);

  await clearDatabase(env);
  await setUp("graduate");
  await claim("olympics", 2);
  expect(await total()).toBe(2);
});

test("a wrong code is explained, and never shows up on the page", async () => {
  const claims = watchEntriesOf("claims", "ada1");
  const seen: number[] = [];
  const stop = claims.subscribe((list) => list && seen.push(list.length));
  await vi.waitFor(() => expect(get(claims)).toEqual([]));

  const error = await claim("bowling", 2, "WRONG").catch((e) => e);
  expect(describeClaimError(error)).toContain("check the code");
  expect(new Set(seen)).toEqual(new Set([0]));

  await claim("bowling", 2);
  await vi.waitFor(() => expect(get(claims)).toHaveLength(1));
  stop();
});

test("nothing can be claimed twice, or while claims are paused", async () => {
  await claim("bowling", 2);
  await expect(claim("bowling", 2)).rejects.toThrow();
  await asServer((db) => updateDoc(doc(db, "settings/current"), { claimsOpen: false }));
  await expect(claim("editing", 1)).rejects.toThrow();
  expect(await total()).toBe(2);
});
