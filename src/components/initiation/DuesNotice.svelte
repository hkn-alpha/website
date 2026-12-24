<script lang="ts">
  import { duesStatus, formatDay } from "../../lib/initiation/dues";
  import { now } from "../../lib/initiation/events";

  export let paid: boolean;
  export let deadline: string | null;
  export let amount: number | null;

  $: dues = amount ? `initiation dues ($${amount})` : "initiation dues";
  $: status = duesStatus(paid, deadline, $now);
</script>

{#if status === "paid"}
  <p>Your initiation dues are paid. Thank you!</p>
{:else}
  <div class="notice" class:overdue={status === "overdue"} role="status">
    {#if status === "overdue" && deadline}
      <strong>Your {dues} are overdue.</strong>
      They were due on {formatDay(deadline)}. Please pay them as soon as you can.
    {:else}
      <strong>Your {dues} aren't paid yet.</strong>
      {#if deadline}Please pay them by {formatDay(deadline)}.{/if}
    {/if}
    <p>To find out how to pay, contact an HKN board member or chair.</p>
    <p class="note">If you just paid, this changes once the board has recorded it.</p>
  </div>
{/if}
