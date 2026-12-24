<script lang="ts">
  import { eventState, formatDate, now } from "../../lib/initiation/events";
  import type { WithId } from "../../lib/initiation/live";
  import type { ChecklistItem } from "../../lib/initiation/points";
  import type { PointEvent } from "../../lib/initiation/types";

  export let items: ChecklistItem[];
  export let events: WithId<PointEvent>[];

  function describe({ id, completion }: ChecklistItem, time: number): string {
    if (completion) return "claimId" in completion ? "Done" : "Recorded by the board";
    const matching = events.filter((event) => event.mandatoryId === id);
    if (matching.some((event) => eventState(event, time) === "open")) return "Open to claim now";
    const upcoming = matching
      .filter((event) => eventState(event, time) === "upcoming")
      .map((event) => event.opensAt.toDate())
      .sort((a, b) => a.getTime() - b.getTime());
    return upcoming.length > 0 ? formatDate(upcoming[0]) : "Not done yet";
  }

  $: rows = items.map((item) => ({ ...item, text: describe(item, $now) }));
  $: done = items.filter((item) => item.completion).length;
</script>

<h2>Mandatory events ({done} of {items.length} done)</h2>
<ul>
  {#each rows as { id, name, completion, text } (id)}
    <li>
      <span class="mark" class:done={completion} aria-hidden="true">{completion ? "✓" : ""}</span>
      <span class="name">{name}</span>
      <span class="muted">{text}</span>
    </li>
  {/each}
</ul>
<p class="note">
  Missed one for a good reason? Ask a board member, who can record an excused absence.
</p>

<style>
  ul {
    list-style: none;
    margin: 0 0 12px;
    padding: 0;
  }

  li {
    align-items: center;
    border-bottom: 1px solid #546482;
    display: flex;
    gap: 12px;
    padding: 10px 0;
  }

  .name {
    flex: 1;
  }

  .mark {
    border: 2px solid #546482;
    border-radius: 50%;
    flex: none;
    font-size: 15px;
    height: 24px;
    line-height: 20px;
    text-align: center;
    width: 24px;
  }

  .mark.done {
    background-color: #b8e0c2;
    border-color: #b8e0c2;
    color: #0f2040;
  }

  .muted {
    text-align: right;
  }
</style>
