// Whole-semester admin actions: checking totals, exporting and clearing the data

import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";
import { exportFiles } from "./export";
import type { Snapshot } from "./export";
import type { WithId } from "./live";
import type { LeaderboardEntry, Settings } from "./types";

const settingsRef = () => doc(db, "settings/current");

export async function setClaimsOpen(claimsOpen: boolean): Promise<void> {
  await updateDoc(settingsRef(), { claimsOpen });
}

// Always from the server, so that nothing is missed or out of date
async function loadAll<T>(name: string): Promise<WithId<T>[]> {
  const { docs } = await getDocsFromServer(collection(db, name));
  return docs.map((d) => ({ ...(d.data() as T), id: d.id }));
}

export async function loadSnapshot(): Promise<Snapshot> {
  const [settings, roster, events, codes, claims, adjustments, results] = await Promise.all([
    getDocFromServer(settingsRef()),
    loadAll<Snapshot["roster"][number]>("initiates"),
    loadAll<Snapshot["events"][number]>("events"),
    loadAll<Snapshot["codes"][number]>("eventCodes"),
    loadAll<Snapshot["claims"][number]>("claims"),
    loadAll<Snapshot["adjustments"][number]>("adjustments"),
    loadAll<Snapshot["results"][number]>("results"),
  ]);
  return {
    settings: settings.data() as Settings,
    roster,
    events,
    codes,
    claims,
    adjustments,
    results,
  };
}

/**
 * Rebuilds every leaderboard total from claims and corrections, and returns how many
 * were wrong. Claims are paused for a moment, so that none is missed halfway through.
 */
export async function recalculateTotals(): Promise<number> {
  const { claimsOpen } = (await getDocFromServer(settingsRef())).data() as Settings;
  if (claimsOpen) await setClaimsOpen(false);
  try {
    const [{ roster, claims, adjustments }, leaderboard] = await Promise.all([
      loadSnapshot(),
      loadAll<LeaderboardEntry>("leaderboard"),
    ]);

    const totals = new Map<string, number>();
    for (const { initiateId, points } of [...claims, ...adjustments]) {
      totals.set(initiateId, (totals.get(initiateId) ?? 0) + points);
    }

    const batch = writeBatch(db);
    let corrected = 0;
    for (const { name, initiateId } of roster) {
      const points = totals.get(initiateId) ?? 0;
      if (leaderboard.find((entry) => entry.id === initiateId)?.points === points) continue;
      batch.set(doc(db, "leaderboard", initiateId), { name, points });
      corrected++;
    }
    await batch.commit();
    return corrected;
  } finally {
    if (claimsOpen) await setClaimsOpen(true);
  }
}

const SEMESTER_COLLECTIONS = [
  // First, because this is what ends everyone's access
  "initiates",
  "claims",
  "adjustments",
  "results",
  "leaderboard",
  "eventCodes",
  "events",
];

/** Whether the data still matches what was exported */
export async function isUnchanged(exported: Snapshot): Promise<boolean> {
  const contents = (snapshot: Snapshot) => exportFiles(snapshot).map((file) => file.csv);
  return contents(await loadSnapshot()).join() === contents(exported).join();
}

/**
 * Deletes everything about the semester except the point requirements and the list of
 * mandatory events. This can't be undone. If it is interrupted, running it again
 * deletes the rest.
 */
export async function deleteSemester(): Promise<void> {
  for (const name of SEMESTER_COLLECTIONS) {
    const { docs } = await getDocsFromServer(collection(db, name));
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      for (const { ref } of docs.slice(i, i + 400)) batch.delete(ref);
      await batch.commit();
    }
  }
  // Last, so that claims stay paused until everything is gone
  await updateDoc(settingsRef(), {
    semester: "",
    duesDeadline: null,
    claimsOpen: true,
  });
}
