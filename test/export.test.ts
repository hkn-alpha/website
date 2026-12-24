import { Timestamp } from "firebase/firestore";
import { expect, test } from "vitest";
import { DEFAULT_SETTINGS } from "../src/lib/initiation/admin";
import { exportFiles } from "../src/lib/initiation/export";
import type { Snapshot } from "../src/lib/initiation/export";

const at = (time: string) => Timestamp.fromDate(new Date(time));

const snapshot: Snapshot = {
  settings: { ...DEFAULT_SETTINGS, semester: "Spring 2027" },
  roster: [
    {
      id: "grace@illinois.edu",
      name: "Grace",
      level: "graduate",
      initiateId: "g",
      duesPaid: false,
      completed: { election: { reason: 'Said "sick", excused' } },
    },
    {
      id: "ada@illinois.edu",
      name: "=Ada, Fake",
      level: "undergraduate",
      initiateId: "a",
      duesPaid: true,
      completed: { welcome: { claimId: "w_a" } },
    },
  ],
  events: [
    {
      id: "e",
      name: "Editing",
      kind: "task",
      category: "service",
      mandatoryId: null,
      pointOptions: [1, 2],
      opensAt: at("2027-02-01T09:00"),
      closesAt: null,
    },
    {
      id: "w",
      name: "Welcome",
      kind: "event",
      category: "social",
      mandatoryId: "welcome",
      pointOptions: [],
      opensAt: at("2027-01-29T17:00"),
      closesAt: at("2027-02-01T18:00"),
    },
  ],
  codes: [{ id: "e", code: "EDIT-1" }],
  claims: [
    { id: "e_a", eventId: "e", initiateId: "a", points: 2, code: "", selfReported: true, mandatory: false, createdAt: at("2027-02-03T10:05") },
    { id: "w_a", eventId: "w", initiateId: "a", points: 0, code: "", selfReported: false, mandatory: true, createdAt: at("2027-01-29T17:30") },
  ],
  adjustments: [
    { id: "x", initiateId: "a", category: "service", points: -1, reason: "Too many", createdAt: at("2027-02-04T12:00") },
  ],
  results: [
    { id: "interview_a", mandatoryId: "interview", initiateId: "a", passed: true, note: "" },
    { id: "interview_g", mandatoryId: "interview", initiateId: "g", passed: false, note: "Late" },
  ],
};

const [roster, claims, corrections, events] = exportFiles(snapshot);
const lines = (file: { csv: string }) => file.csv.replace("\uFEFF", "").trimEnd().split("\r\n");

test("files are named after the semester", () => {
  expect(roster.fileName).toBe("hkn-spring-2027-roster.csv");
  expect(new Set([roster, claims, corrections, events].map((f) => f.fileName)).size).toBe(4);
});

test("the roster has final totals, mandatory events, dues and what is missing", () => {
  expect(lines(roster)[0]).toBe(
    "Name,Email,Level,Social,Service,Flex,Total,Initiate Welcome,Initiate Olympics," +
      "General Meeting,Interview,HKN Election,HKN Initiation Ceremony,Dues paid,Status,Still needed"
  );
  // Text that a spreadsheet would run as a formula is made harmless
  expect(lines(roster)[1]).toBe(
    '"\'=Ada, Fake",ada@illinois.edu,undergraduate,0,1,0,1,Attended,Missing,Missing,Passed,Missing,' +
      "Missing,Yes,Not ready,12 social points; 11 service points; 6 more points of any kind; " +
      "Initiate Olympics; General Meeting; HKN Election"
  );
  expect(lines(roster)[2]).toContain('Missing,Not needed,Missing,Not passed: Late,"By hand: Said ""sick"", excused"');
});

test("claims and corrections are listed oldest first", () => {
  expect(lines(claims).slice(1)).toEqual([
    '2027-01-29 17:30,"\'=Ada, Fake",ada@illinois.edu,Welcome,,0,Yes,No',
    '2027-02-03 10:05,"\'=Ada, Fake",ada@illinois.edu,Editing,service,2,No,Yes',
  ]);
  // Negative numbers stay numbers
  expect(lines(corrections)[1]).toBe(
    '2027-02-04 12:00,"\'=Ada, Fake",ada@illinois.edu,service,-1,Too many'
  );
});

test("events include their code and how often they were claimed", () => {
  expect(lines(events).slice(1)).toEqual([
    "Welcome,event,social,Initiate Welcome,,2027-01-29 17:00,2027-02-01 18:00,,1",
    "Editing,task,service,,1 or 2,2027-02-01 09:00,,EDIT-1,1",
  ]);
});
