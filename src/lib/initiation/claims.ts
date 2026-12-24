import { FirebaseError } from "firebase/app";
import { doc, increment, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { cleanCode, eventState } from "./events";
import type { WithId } from "./live";
import type { Claim, Initiate, PointEvent, Settings } from "./types";

type Person = Pick<Initiate, "level" | "completed">;

/**
 * Whether claiming this event would tick off a mandatory one, and so give no points.
 * Must agree with ticksOffMandatory in firestore.rules, which has the final say.
 */
export function ticksOff(
  event: Pick<PointEvent, "mandatoryId">,
  person: Person,
  mandatory: Settings["mandatory"]
): boolean {
  const id = event.mandatoryId;
  if (!id || !mandatory[id]) return false;
  return mandatory[id].levels.includes(person.level) && !person.completed[id];
}

/** Events that this person can claim right now */
export function claimableEvents(
  events: WithId<PointEvent>[],
  claims: Pick<Claim, "eventId">[],
  person: Person,
  mandatory: Settings["mandatory"],
  now: number
): WithId<PointEvent>[] {
  const claimed = new Set(claims.map((claim) => claim.eventId));
  return events
    .filter((event) => eventState(event, now) === "open" && !claimed.has(event.id))
    .filter((event) => event.pointOptions.length > 0 || ticksOff(event, person, mandatory))
    .sort((a, b) => a.name.localeCompare(b.name));
}

type ClaimRequest = {
  email: string;
  me: Initiate;
  event: WithId<PointEvent>;
  mandatory: Settings["mandatory"];
  /** Ignored when the event ticks off a mandatory one */
  points: number;
  code: string;
};

/** Saves a claim. Throws if the security rules refuse it, for example for a wrong code. */
export async function claimPoints(request: ClaimRequest): Promise<void> {
  const { email, me, event, mandatory, code } = request;
  const claimId = `${event.id}_${me.initiateId}`;
  const isMandatory = ticksOff(event, me, mandatory);
  const points = isMandatory ? 0 : request.points;

  // A transaction rather than a batch, so that a refused claim never appears on the
  // page for a moment, and being offline gives an error instead of waiting forever
  await runTransaction(db, async (transaction) => {
    transaction.set(doc(db, "claims", claimId), {
      eventId: event.id,
      initiateId: me.initiateId,
      points,
      code: cleanCode(code),
      selfReported: !isMandatory && event.pointOptions.length > 1,
      mandatory: isMandatory,
      createdAt: serverTimestamp(),
    });
    transaction.update(doc(db, "initiates", email), {
      lastClaimId: claimId,
      ...(isMandatory && { [`completed.${event.mandatoryId}`]: { claimId } }),
    });
    transaction.update(doc(db, "leaderboard", me.initiateId), { points: increment(points) });
  });
}

export function describeClaimError(e: unknown): string {
  // The rules never say which check failed, so that codes can't be worked out
  if (e instanceof FirebaseError && e.code === "permission-denied") {
    return "That claim wasn't accepted. Please check the code, and that you picked the right event.";
  }
  console.error(e);
  return "We couldn't save your claim. Please check your connection and try again.";
}
