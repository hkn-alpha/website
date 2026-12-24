import { describe, expect, test } from "vitest";
import { generateCode, parsePoints, toDateInput } from "../src/lib/initiation/events";
import { parseEvents, parseRoster } from "../src/lib/initiation/import";

describe("pasting a roster", () => {
  const parse = (text: string, current = new Map()) => parseRoster(text, current);

  test("reads rows copied from a spreadsheet and skips the header", () => {
    const rows = parse(
      "Name\tEmail\tLevel\r\nAda Fake\t Ada@Illinois.edu \tUndergraduate\r\nAlan Fake\talan@illinois.edu\tGrad\r\n\r\n"
    );
    expect(rows.map((r) => [r.status, r.value])).toEqual([
      ["new", { name: "Ada Fake", email: "ada@illinois.edu", level: "undergraduate" }],
      ["new", { name: "Alan Fake", email: "alan@illinois.edu", level: "graduate" }],
    ]);
  });

  test("reads commas, quoted names and columns in another order", () => {
    const [row] = parse('ada@illinois.edu,UG,"Fake, Ada"');
    expect(row.value).toEqual({ name: "Fake, Ada", email: "ada@illinois.edu", level: "undergraduate" });
  });

  test("finds what changed for people already on the roster", () => {
    const current = new Map([
      ["ada@illinois.edu", { name: "Ada", level: "undergraduate" as const }],
      ["alan@illinois.edu", { name: "Alan", level: "undergraduate" as const }],
    ]);
    const rows = parse("Ada\tada@illinois.edu\tU\nAlan F\talan@illinois.edu\tG", current);
    expect(rows.map((r) => [r.status, r.note])).toEqual([
      ["unchanged", ""],
      ["update", "name was Alan, level was undergraduate"],
    ]);
  });

  test.each([
    ["Ada\t\tundergraduate", "No email"],
    ["Ada\tada@gmail.com\tundergraduate", "Not an @illinois.edu email"],
    ["\tada@illinois.edu\tundergraduate", "No name"],
    ["Ada\tada@illinois.edu\t", "Level must be undergraduate or graduate"],
  ])("flags %j", (text, note) => {
    expect(parse(text)).toMatchObject([{ status: "problem", note }]);
    expect(parse(text)[0].value).toBeUndefined();
  });

  test("flags a repeated email", () => {
    const rows = parse("Ada\tada@illinois.edu\tU\nAda F\tADA@illinois.edu\tU");
    expect(rows.map((r) => r.status)).toEqual(["new", "problem"]);
  });
});

describe("pasting events", () => {
  const NOW = new Date("2027-01-20T12:00");
  const parse = (text: string, names: string[] = []) => parseEvents(text, names, { claimWindowHours: 72, mandatory }, NOW);
  const mandatory = {
    meeting: {
      name: "General Meeting",
      levels: ["undergraduate" as const],
      order: 1,
      last: false,
      otherwisePoints: 1,
    },
  };

  test("claims for an event close 72 hours after it ends", () => {
    const [row] = parse(
      "Name\tType\tCategory\tPoints\tStart\tEnd\tCode\nBowling\tEvent\tSocial\t2\t1/25/2027 6:00 PM\t1/25/2027 8:00 PM\tbowl-1"
    );
    expect(row.value).toEqual({
      name: "Bowling",
      kind: "event",
      category: "social",
      mandatoryId: null,
      pointOptions: [2],
      opensAt: new Date("2027-01-25T18:00"),
      closesAt: new Date("2027-01-28T20:00"),
      code: "BOWL-1",
    });
  });

  test("a task can have no dates and several point values", () => {
    const [row] = parse("Editing\ttask\tservice\t1, 2, 3");
    expect(row.value).toMatchObject({ pointOptions: [1, 2, 3], opensAt: NOW, closesAt: null, code: "" });
  });

  test("an event can count as a mandatory one, with or without other points", () => {
    const dates = "1/25/2027 6:00 PM\t1/25/2027 8:00 PM\t";
    const rows = parse(
      `Meeting 1\tevent\tsocial\t1\t${dates}\tgeneral meeting\n` +
        `Meeting 2\tevent\t\t\t${dates}\tGeneral Meeting`
    );
    expect(rows.map((r) => r.value)).toMatchObject([
      { mandatoryId: "meeting", pointOptions: [1] },
      { mandatoryId: "meeting", pointOptions: [] },
    ]);
  });

  test("a task's deadline is used as is, and lasts the whole day", () => {
    for (const day of ["2027-02-01", "2/1/2027"]) {
      const [row] = parse(`Editing\ttask\tservice\t1\t\t${day}`);
      expect(row.value!.closesAt).toEqual(new Date("2027-02-01T23:59"));
    }
  });

  test.each([
    ["\tevent\tsocial\t1", "No name"],
    ["bowling\tevent\tsocial\t1", "This name is already used"],
    ["X\tparty\tsocial\t1", "Type must be event or task"],
    ["X\tevent\tfun\t1", "Category must be social, service or flex"],
    ["X\tevent\tsocial\t1\t\t\t\tMeeting", "Counts as isn't on the mandatory list"],
    ["X\tevent\tsocial\t0", "Points must be a number, or a list like 1, 2, 3"],
    ["X\tevent\tsocial\t1", "Events need a start and end"],
    ["X\tevent\tsocial\t1\tsoon\t1/25/2027 8:00 PM", "Start isn't a date with a year"],
    ["X\tevent\tsocial\t1\t1/25 6:00 PM\t1/25 8:00 PM", "Start isn't a date with a year"],
    ["X\tevent\tsocial\t1\t1/25/2027 6:00 PM\t1/25/2027 5:00 PM", "The end must be after the start"],
  ])("flags %j", (text, note) => {
    expect(parse(text, ["Bowling"])).toMatchObject([{ status: "problem", note }]);
  });
});

test("point values", () => {
  expect(parsePoints("2")).toEqual([2]);
  expect(parsePoints("3, 1,2; 2")).toEqual([1, 2, 3]);
  for (const bad of ["", "two", "-1", "1, x"]) expect(parsePoints(bad)).toBeNull();
});

test("generated codes are readable and don't repeat", () => {
  const codes = Array.from({ length: 200 }, () => generateCode("social"));
  for (const code of codes) expect(code).toMatch(/^SOCIAL-[2-9A-HJ-NP-Z]{5}$/);
  expect(new Set(codes).size).toBe(200);
});

test("dates keep their local time in form fields", () => {
  expect(toDateInput(new Date("2027-01-25T18:05"))).toBe("2027-01-25T18:05");
});
