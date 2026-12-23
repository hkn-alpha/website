<script lang="ts">
  import {
    claimableEvents,
    claimPoints,
    describeClaimError,
    ticksOff,
  } from "../../lib/initiation/claims";
  import { now } from "../../lib/initiation/events";
  import type { WithId } from "../../lib/initiation/live";
  import type { Claim, Initiate, PointEvent, Settings } from "../../lib/initiation/types";

  export let email: string;
  export let me: Initiate;
  export let settings: Settings;
  export let events: WithId<PointEvent>[];
  export let claims: Claim[];

  let eventId = "";
  let points: number | undefined;
  let code = "";
  let busy = false;
  let successMessage = "";
  let errorMessage = "";

  // Also updated when an event changes, not only when the clock does
  let time = Date.now();
  $: $now, events, (time = Date.now());

  $: claimable = claimableEvents(events, claims, me, settings.mandatory, time);
  $: groups = [
    { label: "Events", items: claimable.filter((e) => e.kind === "event") },
    { label: "Open tasks", items: claimable.filter((e) => e.kind === "task") },
  ].filter((group) => group.items.length > 0);
  // Undefined if the event closed while the form was being filled in
  $: event = claimable.find((e) => e.id === eventId);
  $: isMandatory = !!event && ticksOff(event, me, settings.mandatory);

  const plural = (count: number) => (count === 1 ? "point" : "points");

  function handleEventChange() {
    const options = claimable.find((e) => e.id === eventId)?.pointOptions ?? [];
    points = options.length === 1 ? options[0] : undefined;
    code = "";
    successMessage = "";
    errorMessage = "";
  }

  async function handleSubmit() {
    successMessage = "";
    errorMessage = "";
    if (!event) {
      errorMessage = "Please choose an event.";
      return;
    }

    // Read before saving, because the page updates as soon as the claim is saved
    const earned = points ?? 0;
    const result = isMandatory
      ? `${event.name} is ticked off your mandatory events.`
      : `You earned ${earned} ${event.category} ${plural(earned)} for ${event.name}.`;
    busy = true;
    try {
      await claimPoints({
        email,
        me,
        event,
        mandatory: settings.mandatory,
        points: earned,
        code,
      });
      successMessage = result;
      eventId = "";
      code = "";
    } catch (e) {
      errorMessage = describeClaimError(e);
    } finally {
      busy = false;
    }
  }
</script>

<h2>Claim an event or task</h2>

{#if !settings.claimsOpen}
  <p>The HKN board has paused claims for now. Please check back later.</p>
{:else if claimable.length === 0}
  <p>Nothing is open to claim right now.</p>
{:else}
  <form on:submit|preventDefault={handleSubmit}>
    <label for="claim-event">Event or task</label>
    <select
      id="claim-event"
      required
      disabled={busy}
      bind:value={eventId}
      on:change={handleEventChange}
    >
      <option value="" disabled>Choose one</option>
      {#each groups as group}
        <optgroup label={group.label}>
          {#each group.items as item (item.id)}
            <option value={item.id}>{item.name}</option>
          {/each}
        </optgroup>
      {/each}
    </select>

    {#if event}
      {#if isMandatory}
        <p class="note">This is mandatory, so it ticks off your checklist and gives no points.</p>
      {:else if event.pointOptions.length === 1}
        <p class="note">
          Worth {event.pointOptions[0]}
          {event.category}
          {plural(event.pointOptions[0])}.
        </p>
      {:else}
        <label for="claim-points">Points ({event.category})</label>
        <select id="claim-points" required disabled={busy} bind:value={points}>
          <option value={undefined} disabled>Choose the points you earned</option>
          {#each event.pointOptions as option}
            <option value={option}>{option}</option>
          {/each}
        </select>
        <p class="note">
          Choose honestly based on the time you put in. The board checks these claims.
        </p>
      {/if}
      <label for="claim-code">Code</label>
      <input
        id="claim-code"
        class="code"
        required
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        readonly={busy}
        bind:value={code}
      />
    {/if}

    <button class="primary-button" type="submit" disabled={busy || !event}>
      {busy ? "Checking..." : "Claim"}
    </button>
  </form>
{/if}
{#if errorMessage}
  <p class="error" role="alert">{errorMessage}</p>
{/if}
{#if successMessage}
  <p class="success" role="status">{successMessage}</p>
{/if}

<style>
  .code {
    text-transform: uppercase;
  }

  .success {
    color: #b8e0c2;
    margin-top: 20px;
  }
</style>
