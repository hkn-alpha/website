<script lang="ts">
  import { rankEntries } from "../../lib/initiation/leaderboard";
  import type { WithId } from "../../lib/initiation/live";
  import type { LeaderboardEntry } from "../../lib/initiation/types";

  export let entries: WithId<LeaderboardEntry>[];
  export let myId: string;
</script>

<h2>Leaderboard</h2>
<div class="table-container">
  <table>
    <thead>
      <tr><th>Rank</th><th>Name</th><th>Points</th></tr>
    </thead>
    <tbody>
      {#each rankEntries(entries) as { id, rank, name, points } (id)}
        <tr class:me={id === myId}>
          <td>{rank}</td>
          <td>{name}{id === myId ? " (you)" : ""}</td>
          <td>{points}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .me td {
    background-color: #2f3e59;
    font-weight: bold;
  }
</style>
