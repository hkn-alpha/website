// Everything the admin page saves. The security rules refuse all of this
// to anyone who isn't an admin.

import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  runTransaction,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";
import { cleanCode, generateCode } from "./events";
import type { EventDraft } from "./events";
import type { Person } from "./import";
import type { WithId } from "./live";
import type {
  Adjustment,
  Claim,
  Initiate,
  MandatoryEvent,
  PointEvent,
  Result,
  Settings,
} from "./types";

/** `id` is the person's email */
export type RosterEntry = WithId<Initiate>;

function mandatoryEvent(
  name: string,
  order: number,
  otherwisePoints: number | null = null
): MandatoryEvent {
  return { name, order, otherwisePoints, levels: ["undergraduate", "graduate"], last: false };
}

export const DEFAULT_SETTINGS: Settings = {
  semester: "",
  claimsOpen: true,
  claimWindowHours: 72,
  duesDeadline: null,
  duesAmount: null,
  requirements: {
    undergraduate: { social: 12, service: 12, total: 30 },
    graduate: { social: 6, service: 6, total: 15 },
  },
  mandatory: {
    welcome: mandatoryEvent("Initiate Welcome", 1),
    olympics: {
      ...mandatoryEvent("Initiate Olympics", 2, 2),
      levels: ["undergraduate"],
    },
    generalMeeting: mandatoryEvent("General Meeting", 3, 1),
    interview: { ...mandatoryEvent("Interview", 4), privateResult: true },
    election: mandatoryEvent("HKN Election", 5),
    ceremony: { ...mandatoryEvent("HKN Initiation Ceremony", 6), last: true },
  },
};

export async function saveSettings(settings: Settings): Promise<void> {
  await setDoc(doc(db, "settings/current"), settings);
}

// ---- Roster ----

/** Adds new people and updates existing ones, without touching anyone's points */
export async function savePeople(people: Person[], roster: RosterEntry[]): Promise<void> {
  const batch = writeBatch(db);
  for (const { name, email, level } of people) {
    const existing = roster.find((r) => r.id === email);
    const initiateId = existing?.initiateId ?? doc(collection(db, "leaderboard")).id;
    const entry = doc(db, "initiates", email);
    const leaderboardEntry = doc(db, "leaderboard", initiateId);
    if (existing) {
      batch.update(entry, { name, level });
      batch.update(leaderboardEntry, { name });
    } else {
      batch.set(entry, { name, level, initiateId, completed: {}, duesPaid: false });
      batch.set(leaderboardEntry, { name, points: 0 });
    }
  }
  await batch.commit();
}

export async function setDuesPaid(email: string, duesPaid: boolean): Promise<void> {
  await updateDoc(doc(db, "initiates", email), { duesPaid });
}

/** Ticks off a mandatory event by hand, such as for an excused absence */
export async function excuse(email: string, mandatoryId: string, reason: string): Promise<void> {
  await updateDoc(doc(db, "initiates", email), `completed.${mandatoryId}`, { reason });
}

export async function removeExcuse(email: string, mandatoryId: string): Promise<void> {
  await updateDoc(doc(db, "initiates", email), `completed.${mandatoryId}`, deleteField());
}

const resultRef = (mandatoryId: string, initiateId: string) =>
  doc(db, "results", `${mandatoryId}_${initiateId}`);

/**
 * Records privately whether someone passed, such as their interview. Their own
 * checklist is ticked off the same way for either result, so it doesn't reveal it.
 */
export async function saveResult(
  { id: email, initiateId }: RosterEntry,
  mandatoryId: string,
  { passed, note }: Pick<Result, "passed" | "note">
): Promise<void> {
  const result: Result = { mandatoryId, initiateId, passed, note };
  // A transaction, so that it can't replace a claim made at the same moment
  await runTransaction(db, async (transaction) => {
    const personRef = doc(db, "initiates", email);
    const { completed } = (await transaction.get(personRef)).data() as Initiate;
    transaction.set(resultRef(mandatoryId, initiateId), result);
    if (!completed[mandatoryId]) {
      transaction.update(personRef, `completed.${mandatoryId}`, {
        reason: "Recorded by the board",
      });
    }
  });
}

export async function removeResult(
  { id: email, initiateId }: RosterEntry,
  mandatoryId: string
): Promise<void> {
  await runTransaction(db, async (transaction) => {
    const personRef = doc(db, "initiates", email);
    const { completed } = (await transaction.get(personRef)).data() as Initiate;
    const completion = completed[mandatoryId];
    transaction.delete(resultRef(mandatoryId, initiateId));
    if (completion && "reason" in completion) {
      transaction.update(personRef, `completed.${mandatoryId}`, deleteField());
    }
  });
}

/** Removes someone's access and deletes everything recorded about them */
export async function removePerson({ id: email, initiateId }: RosterEntry): Promise<void> {
  const belongsToThem = where("initiateId", "==", initiateId);
  const records = await Promise.all(
    ["claims", "adjustments", "results"].map((name) =>
      getDocs(query(collection(db, name), belongsToThem))
    )
  );

  const batch = writeBatch(db);
  batch.delete(doc(db, "initiates", email));
  batch.delete(doc(db, "leaderboard", initiateId));
  for (const { ref } of records.flatMap(({ docs }) => docs)) batch.delete(ref);
  await batch.commit();
}

// ---- Corrections ----

/** Adds or, with a negative number, takes away points. The initiate sees the reason. */
export async function addCorrection(correction: Omit<Adjustment, "createdAt">): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(collection(db, "adjustments")), { ...correction, createdAt: Timestamp.now() });
  batch.update(doc(db, "leaderboard", correction.initiateId), {
    points: increment(correction.points),
  });
  await batch.commit();
}

// The two removals below are transactions, so that clicking twice can't take the
// points away twice

export async function removeCorrection(id: string): Promise<void> {
  await runTransaction(db, async (transaction) => {
    const ref = doc(db, "adjustments", id);
    const correction = (await transaction.get(ref)).data() as Adjustment | undefined;
    if (!correction) return;
    transaction.delete(ref);
    transaction.update(doc(db, "leaderboard", correction.initiateId), {
      points: increment(-correction.points),
    });
  });
}

/** Takes back a claim's points, or unticks the mandatory event it ticked off */
export async function removeClaim(id: string, person: RosterEntry): Promise<void> {
  await runTransaction(db, async (transaction) => {
    const claimRef = doc(db, "claims", id);
    const personRef = doc(db, "initiates", person.id);
    const claim = (await transaction.get(claimRef)).data() as Claim | undefined;
    const { completed } = (await transaction.get(personRef)).data() as Initiate;
    if (!claim) return;

    transaction.delete(claimRef);
    transaction.update(doc(db, "leaderboard", claim.initiateId), {
      points: increment(-claim.points),
    });
    for (const [mandatoryId, completion] of Object.entries(completed)) {
      if ("claimId" in completion && completion.claimId === id) {
        transaction.update(personRef, `completed.${mandatoryId}`, deleteField());
      }
    }
  });
}

// ---- Events and tasks ----

const eventFields = ({ code, opensAt, closesAt, ...rest }: EventDraft) => ({
  ...rest,
  opensAt: Timestamp.fromDate(opensAt),
  closesAt: closesAt && Timestamp.fromDate(closesAt),
});

const codeFields = ({ code, category }: EventDraft) => ({
  code: cleanCode(code) || generateCode(category),
});

export async function addEvents(drafts: EventDraft[]): Promise<void> {
  const batch = writeBatch(db);
  for (const draft of drafts) {
    const event = doc(collection(db, "events"));
    batch.set(event, eventFields(draft));
    batch.set(doc(db, "eventCodes", event.id), codeFields(draft));
  }
  await batch.commit();
}

const claimsFor = (eventId: string) =>
  getDocs(query(collection(db, "claims"), where("eventId", "==", eventId)));

/**
 * Saves changes to an event. If it has one fixed point value, people who already
 * claimed it get the new value too. Where initiates choose, their choice is kept.
 *
 * Returns false, without saving, if this would change which mandatory event it counts
 * as after people have claimed it, because their checklists would then be wrong.
 */
export async function updateEvent(eventId: string, draft: EventDraft): Promise<boolean> {
  const [current, claims] = await Promise.all([
    getDoc(doc(db, "events", eventId)),
    claimsFor(eventId),
  ]);
  const { mandatoryId } = current.data() as PointEvent;
  if (mandatoryId !== draft.mandatoryId && !claims.empty) return false;

  const batch = writeBatch(db);
  batch.update(doc(db, "events", eventId), eventFields(draft));
  batch.set(doc(db, "eventCodes", eventId), codeFields(draft));

  if (draft.pointOptions.length === 1) {
    const [points] = draft.pointOptions;
    for (const claimDoc of claims.docs) {
      const claim = claimDoc.data() as Claim;
      if (claim.mandatory || claim.points === points) continue;
      batch.update(claimDoc.ref, { points });
      batch.update(doc(db, "leaderboard", claim.initiateId), {
        points: increment(points - claim.points),
      });
    }
  }
  await batch.commit();
  return true;
}

export async function closeEvent(eventId: string): Promise<void> {
  await updateDoc(doc(db, "events", eventId), { closesAt: Timestamp.now() });
}

/** Returns false, without deleting, if anyone has claimed the event */
export async function deleteEvent(eventId: string): Promise<boolean> {
  if (!(await claimsFor(eventId)).empty) return false;
  const batch = writeBatch(db);
  batch.delete(doc(db, "events", eventId));
  batch.delete(doc(db, "eventCodes", eventId));
  await batch.commit();
  return true;
}
