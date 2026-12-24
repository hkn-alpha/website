<script lang="ts">
  import { formatDate } from "../../lib/initiation/events";
  import type { WithId } from "../../lib/initiation/live";
  import type { Adjustment, Claim, PointEvent } from "../../lib/initiation/types";

  export let claims: WithId<Claim>[];
  export let adjustments: WithId<Adjustment>[];
  export let events: WithId<PointEvent>[];

  const signed = (points: number) => (points > 0 ? `+${points}` : String(points));

  $: eventById = new Map(events.map((event) => [event.id, event]));
  $: rows = [
    ...claims.map((claim) => {
      const event = eventById.get(claim.eventId);
      return {
        id: claim.id,
        createdAt: claim.createdAt,
        what: event?.name ?? "Deleted event",
        points: claim.mandatory
          ? "Mandatory"
          : `${signed(claim.points)} ${event?.category ?? ""}`,
      };
    }),
    ...adjustments.map((adjustment) => ({
      id: adjustment.id,
      createdAt: adjustment.createdAt,
      what: `Correction by the board: ${adjustment.reason}`,
      points: `${signed(adjustment.points)} ${adjustment.category}`,
    })),
  ].sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
</script>

<h2>Your history</h2>
{#if rows.length === 0}
  <p>Your claims will be listed here.</p>
{:else}
  <div class="table-container">
    <table>
      <thead>
        <tr><th>Event or task</th><th>Points</th><th>Date</th></tr>
      </thead>
      <tbody>
        {#each rows as row (row.id)}
          <tr>
            <td>{row.what}</td>
            <td class="nowrap">{row.points}</td>
            <td class="nowrap">{formatDate(row.createdAt.toDate())}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
