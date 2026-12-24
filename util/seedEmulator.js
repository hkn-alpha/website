// Resets the local Firebase emulators and fills them with made-up data.
// Start them first with `npm run emulators`, then run `npm run seed`.
// Never put real names, emails or codes here: this repo is public.

import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setLogLevel, Timestamp, writeBatch } from "firebase/firestore";

// Must match the local config in src/lib/firebase.ts
const PROJECT_ID = "demo-hkn";
const HOST = "127.0.0.1";
const AUTH_URL = `http://${HOST}:9099`;
const PASSWORD = "local-only";

const ADMIN_EMAIL = "fake-admin@example.com";

const HOUR = 60 * 60 * 1000;
const hoursFromNow = (hours) => Timestamp.fromMillis(Date.now() + hours * HOUR);

const settings = {
  semester: "Test Semester",
  claimsOpen: true,
  claimWindowHours: 72,
  // Ten days from now
  duesDeadline: new Date(Date.now() + 10 * 24 * HOUR).toISOString().slice(0, 10),
  duesAmount: 12,
  requirements: {
    undergraduate: { social: 12, service: 12, total: 30 },
    graduate: { social: 6, service: 6, total: 15 },
  },
  // The same as DEFAULT_SETTINGS in src/lib/initiation/admin.ts
  mandatory: {
    welcome: { name: "Initiate Welcome", levels: ["undergraduate", "graduate"], order: 1, last: false, otherwisePoints: null },
    olympics: { name: "Initiate Olympics", levels: ["undergraduate"], order: 2, last: false, otherwisePoints: 2 },
    generalMeeting: { name: "General Meeting", levels: ["undergraduate", "graduate"], order: 3, last: false, otherwisePoints: 1 },
    interview: { name: "Interview", levels: ["undergraduate", "graduate"], order: 4, last: false, privateResult: true, otherwisePoints: null },
    election: { name: "HKN Election", levels: ["undergraduate", "graduate"], order: 5, last: false, otherwisePoints: null },
    ceremony: { name: "HKN Initiation Ceremony", levels: ["undergraduate", "graduate"], order: 6, last: true, otherwisePoints: null },
  },
};

// `account` is the state of the person's sign-in account
const initiates = [
  { id: "i1", name: "Ada Fake", level: "undergraduate", account: "verified" },
  { id: "i2", name: "Grace Fake", level: "undergraduate", account: "verified" },
  { id: "i3", name: "Alan Fake", level: "graduate", account: "verified" },
  { id: "i4", name: "Unverified Fake", level: "undergraduate", account: "unverified" },
  { id: "i5", name: "Newcomer Fake", level: "undergraduate", account: "none" },
].map((i) => ({
  ...i,
  email: `fake-${i.name.split(" ")[0].toLowerCase()}@illinois.edu`,
}));

const NOT_ON_ROSTER_EMAIL = "fake-outsider@illinois.edu";

// Events close 72 hours after they end. A null closing time means open until closed.
const events = [
  { id: "e1", name: "Welcome Social", kind: "event", category: "social", pointOptions: [12], opens: -500, closes: -426, code: "SOCIAL-AAAA2" },
  { id: "e2", name: "Review Session", kind: "event", category: "service", pointOptions: [12], opens: -400, closes: -326, code: "SERVICE-BBBB3" },
  { id: "e3", name: "Company Talk", kind: "event", category: "flex", pointOptions: [6], opens: -300, closes: -226, code: "FLEX-CCCC4" },
  { id: "e4", name: "Friday Activity", kind: "event", category: "social", pointOptions: [1], opens: -4, closes: 70, code: "SOCIAL-DDDD5" },
  { id: "e5", name: "Outreach Night", kind: "event", category: "service", pointOptions: [2], opens: 48, closes: 122, code: "SERVICE-EEEE6" },
  { id: "m1", name: "Initiate Welcome", kind: "event", category: "social", mandatoryId: "welcome", pointOptions: [], opens: -520, closes: -446, code: "WELCOME-GGGG8" },
  { id: "m2", name: "General Meeting 1", kind: "event", category: "social", mandatoryId: "generalMeeting", pointOptions: [1], opens: -350, closes: -276, code: "MEETING-HHHH9" },
  { id: "m3", name: "General Meeting 2", kind: "event", category: "social", mandatoryId: "generalMeeting", pointOptions: [1], opens: -5, closes: 69, code: "MEETING-JJJJ2" },
  { id: "m4", name: "Initiate Olympics", kind: "event", category: "social", mandatoryId: "olympics", pointOptions: [2], opens: -6, closes: 68, code: "OLYMPICS-KKKK3" },
  { id: "t1", name: "Worksheet Editing, Week 3", kind: "task", category: "service", pointOptions: [1, 2, 3], opens: -100, closes: null, code: "TASK-FFFF7" },
];

const claims = [
  { eventId: "e1", initiateId: "i1", points: 12 },
  { eventId: "t1", initiateId: "i1", points: 2 },
  { eventId: "e1", initiateId: "i2", points: 12 },
  { eventId: "e2", initiateId: "i2", points: 12 },
  { eventId: "e3", initiateId: "i2", points: 6 },
  { eventId: "e2", initiateId: "i3", points: 12 },
  { eventId: "m1", initiateId: "i1", mandatory: true, points: 0 },
  { eventId: "m1", initiateId: "i2", mandatory: true, points: 0 },
  { eventId: "m2", initiateId: "i2", mandatory: true, points: 0 },
];

const excuses = [
  { initiateId: "i2", mandatoryId: "olympics", reason: "Injured" },
  { initiateId: "i2", mandatoryId: "interview", reason: "Recorded by the board" },
  { initiateId: "i1", mandatoryId: "interview", reason: "Recorded by the board" },
  { initiateId: "i2", mandatoryId: "election", reason: "Voted remotely" },
];

// Private results, which only the admin can see
const results = [
  { mandatoryId: "interview", initiateId: "i1", passed: false, note: "Made-up note" },
  { mandatoryId: "interview", initiateId: "i2", passed: true, note: "" },
];

const paidDues = ["i2", "i3"];

const adjustments = [
  { id: "a1", initiateId: "i1", category: "social", points: -1, reason: "Left early" },
];

async function requireEmulators() {
  try {
    await Promise.all([fetch(AUTH_URL), fetch(`http://${HOST}:8080`)]);
  } catch {
    console.error("The emulators aren't running. Start them with: npm run emulators");
    process.exit(1);
  }
}

async function authRequest(method, path, body) {
  const response = await fetch(`${AUTH_URL}${path}`, {
    method,
    // The auth emulator accepts this fixed token in place of admin credentials
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`Auth emulator: ${response.status} ${await response.text()}`);
  }
}

async function seedAccounts() {
  await authRequest("DELETE", `/emulator/v1/projects/${PROJECT_ID}/accounts`);

  const accounts = [
    { email: ADMIN_EMAIL, emailVerified: true },
    { email: NOT_ON_ROSTER_EMAIL, emailVerified: true },
    ...initiates
      .filter((i) => i.account !== "none")
      .map((i) => ({ email: i.email, emailVerified: i.account === "verified" })),
  ];
  for (const account of accounts) {
    await authRequest(
      "POST",
      `/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts`,
      { ...account, password: PASSWORD }
    );
  }
}

async function seedFirestore() {
  const env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { host: HOST, port: 8080 },
  });

  try {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      const batch = writeBatch(db);
      const set = (path, data) => batch.set(doc(db, path), data);

      set(`admins/${ADMIN_EMAIL}`, {});
      set("settings/current", settings);

      for (const { id, name, kind, category, mandatoryId = null, pointOptions, opens, closes, code } of events) {
        set(`events/${id}`, {
          name,
          kind,
          category,
          mandatoryId,
          pointOptions,
          opensAt: hoursFromNow(opens),
          closesAt: closes === null ? null : hoursFromNow(closes),
        });
        set(`eventCodes/${id}`, { code });
      }

      for (const { id, name, email, level } of initiates) {
        const total = [...claims, ...adjustments]
          .filter((entry) => entry.initiateId === id)
          .reduce((sum, entry) => sum + entry.points, 0);
        const completed = {};
        for (const { eventId, initiateId, mandatory } of claims) {
          if (!mandatory || initiateId !== id) continue;
          const { mandatoryId } = events.find((e) => e.id === eventId);
          completed[mandatoryId] = { claimId: `${eventId}_${id}` };
        }
        for (const { initiateId, mandatoryId, reason } of excuses) {
          if (initiateId === id) completed[mandatoryId] = { reason };
        }
        const duesPaid = paidDues.includes(id);
        set(`initiates/${email}`, { name, level, initiateId: id, completed, duesPaid });
        set(`leaderboard/${id}`, { name, points: total });
      }

      for (const { eventId, initiateId, points, mandatory = false } of claims) {
        const event = events.find((e) => e.id === eventId);
        set(`claims/${eventId}_${initiateId}`, {
          eventId,
          initiateId,
          points,
          code: event.code,
          selfReported: event.pointOptions.length > 1,
          mandatory,
          createdAt: hoursFromNow(event.opens + 1),
        });
      }

      for (const { id, ...adjustment } of adjustments) {
        set(`adjustments/${id}`, { ...adjustment, createdAt: hoursFromNow(-1) });
      }

      for (const result of results) {
        set(`results/${result.mandatoryId}_${result.initiateId}`, result);
      }

      await batch.commit();
    });
  } finally {
    await env.cleanup();
  }
}

setLogLevel("error");
await requireEmulators();
await seedAccounts();
await seedFirestore();

console.log(`Emulators filled with test data. Every account's password is "${PASSWORD}".\n`);
console.log(`  Admin          ${ADMIN_EMAIL}`);
for (const { email, level, account } of initiates) {
  const note = { verified: level, unverified: "email not verified", none: "no account yet" };
  console.log(`  Initiate       ${email} (${note[account]})`);
}
console.log(`  Not on roster  ${NOT_ON_ROSTER_EMAIL}`);
