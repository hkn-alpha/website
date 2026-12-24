import type { WithId } from "./live";
import type { LeaderboardEntry } from "./types";

export type RankedEntry = WithId<LeaderboardEntry> & { rank: number };

/** Highest total first. Ties share a rank, and the next rank is skipped: 1, 2, 2, 4. */
export function rankEntries(entries: WithId<LeaderboardEntry>[]): RankedEntry[] {
  return [...entries]
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
    .map((entry) => ({
      ...entry,
      rank: 1 + entries.filter((other) => other.points > entry.points).length,
    }));
}
