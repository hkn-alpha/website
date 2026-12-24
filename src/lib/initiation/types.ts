import type { Timestamp } from "firebase/firestore";

// The shape of each Firestore collection. Who can read and change them is
// decided in firestore.rules.

export type Level = "undergraduate" | "graduate";
export type Category = "social" | "service" | "flex";
export type Requirement = { social: number; service: number; total: number };

/** Something every initiate of the given levels must attend. It never gives points. */
export type MandatoryEvent = {
  name: string;
  levels: Level[];
  /** Position in the checklist */
  order: number;
  /** For the ceremony itself, which nobody can attend before being ready for it */
  last: boolean;
  /**
   * For the interview: the admin records privately whether each person passed.
   * Missing from settings saved before this was added.
   */
  privateResult?: boolean;
  /** Suggested points for people it isn't mandatory for, or who already did it */
  otherwisePoints: number | null;
};

/** settings/current */
export type Settings = {
  semester: string;
  /** The admin turns this off to pause all claims */
  claimsOpen: boolean;
  /** How long after an event ends its claims close, used when saving events */
  claimWindowHours: number;
  /** The last day to pay dues, such as "2027-02-05" */
  duesDeadline: string | null;
  /** In dollars. How to pay is never stored here; initiates ask the board. */
  duesAmount: number | null;
  requirements: Record<Level, Requirement>;
  /** Keyed by an ID that events refer to in `mandatoryId` */
  mandatory: Record<string, MandatoryEvent>;
};

/** How a mandatory event was ticked off: by a claim, or by the admin */
export type Completion = { claimId: string } | { reason: string };

/** initiates/{email}, with the email in lowercase */
export type Initiate = {
  name: string;
  level: Level;
  /** Random, so that the leaderboard doesn't expose emails */
  initiateId: string;
  /** Lets the security rules match a leaderboard change to its claim */
  lastClaimId?: string;
  /** Mandatory events ticked off so far, by ID */
  completed: Record<string, Completion>;
  /** Set by the admin; visible only to this person and the admin */
  duesPaid: boolean;
};

/** events/{eventId} */
export type PointEvent = {
  name: string;
  kind: "event" | "task";
  category: Category;
  /** The mandatory event this counts as, if any */
  mandatoryId: string | null;
  /**
   * More than one value lets the initiate choose, and marks claims self-reported.
   * Can be empty for a mandatory event.
   */
  pointOptions: number[];
  opensAt: Timestamp;
  /** null means open until the admin closes it */
  closesAt: Timestamp | null;
};

/** eventCodes/{eventId}, kept apart from events so that initiates can't read it */
export type EventCode = { code: string };

/** claims/{eventId}_{initiateId} */
export type Claim = {
  eventId: string;
  initiateId: string;
  points: number;
  code: string;
  selfReported: boolean;
  /** Ticked off a mandatory event, and so gave no points */
  mandatory: boolean;
  createdAt: Timestamp;
};

/** adjustments/{id}: corrections made by the admin; points can be negative */
export type Adjustment = {
  initiateId: string;
  category: Category;
  points: number;
  reason: string;
  createdAt: Timestamp;
};

/** results/{mandatoryId}_{initiateId}, which only the admin can read */
export type Result = {
  mandatoryId: string;
  initiateId: string;
  passed: boolean;
  note: string;
};

/** leaderboard/{initiateId}, visible to every initiate */
export type LeaderboardEntry = { name: string; points: number };
