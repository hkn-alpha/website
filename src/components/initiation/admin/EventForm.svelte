<script lang="ts">
  import { onDestroy } from "svelte";
  import { addEvents, updateEvent } from "../../../lib/initiation/admin";
  import type { WithId } from "../../../lib/initiation/live";
  import {
    claimDeadline,
    cleanCode,
    generateCode,
    parsePoints,
    toDateInput,
  } from "../../../lib/initiation/events";
  import type { Category, PointEvent, Settings } from "../../../lib/initiation/types";

  /** The event to change, or undefined to add a new one */
  export let event: WithId<PointEvent> | undefined;
  export let currentCode = "";
  export let otherNames: string[];
  export let settings: Settings;
  export let onDone: () => void;

  let name = event?.name ?? "";
  let kind: PointEvent["kind"] = event?.kind ?? "event";
  let category: Category = event?.category ?? "social";
  let mandatoryId = event?.mandatoryId ?? "";
  let points = event?.pointOptions.join(", ") ?? "";
  let starts = toDateInput(event?.opensAt.toDate() ?? new Date());
  let ends = "";
  let closes = event?.closesAt ? toDateInput(event.closesAt.toDate()) : "";
  let code = currentCode;
  // The list updates before saving finishes, so another form may be open by then,
  // and this one must not close it
  let open = true;
  onDestroy(() => (open = false));

  let busy = false;
  let errorMessage = "";

  const mandatoryEvents = Object.entries(settings.mandatory).sort(
    ([, a], [, b]) => a.order - b.order
  );

  function suggestPoints() {
    if (mandatoryId) points = String(settings.mandatory[mandatoryId].otherwisePoints ?? "");
  }

  function suggestClosing() {
    if (ends) closes = toDateInput(claimDeadline(new Date(ends), settings.claimWindowHours));
  }

  async function handleSubmit() {
    const pointOptions = mandatoryId && !points.trim() ? [] : parsePoints(points);
    const opensAt = new Date(starts);
    const closesAt = closes ? new Date(closes) : null;

    errorMessage = "";
    if (otherNames.some((n) => n.toLowerCase() === name.trim().toLowerCase())) {
      errorMessage = "Another event or task already has this name.";
    } else if (!pointOptions) {
      errorMessage = "Points must be a number, or a list like 1, 2, 3.";
    } else if (closesAt && closesAt <= opensAt) {
      errorMessage = "Claims must close after they open.";
    }
    if (errorMessage || !pointOptions) return;

    const draft = {
      name: name.trim(),
      kind,
      category,
      mandatoryId: mandatoryId || null,
      pointOptions,
      opensAt,
      closesAt,
      code: cleanCode(code),
    };
    busy = true;
    try {
      if (!event) {
        await addEvents([draft]);
      } else if (!(await updateEvent(event.id, draft))) {
        errorMessage =
          'People have already claimed this, so "Counts as" can\'t change. Tick people off in Progress and dues instead.';
        return;
      }
      if (open) onDone();
    } catch (e) {
      console.error(e);
      errorMessage = "Nothing was saved. Please try again.";
    } finally {
      busy = false;
    }
  }
</script>

<form class="panel" on:submit|preventDefault={handleSubmit}>
  <h2>{event ? `Edit ${event.name}` : "New event or task"}</h2>
  <div class="fields">
    <div>
      <label for="event-kind">Type</label>
      <select id="event-kind" bind:value={kind}>
        <option value="event">Event</option>
        <option value="task">Task</option>
      </select>
    </div>
    <div>
      <label for="event-mandatory">Counts as</label>
      <select id="event-mandatory" bind:value={mandatoryId} on:change={suggestPoints}>
        <option value="">Not mandatory</option>
        {#each mandatoryEvents as [id, { name }]}
          <option value={id}>{name}</option>
        {/each}
      </select>
    </div>
    <div>
      <label for="event-category">Category</label>
      <select id="event-category" bind:value={category}>
        <option value="social">Social</option>
        <option value="service">Service</option>
        <option value="flex">Flex</option>
      </select>
    </div>
  </div>

  <label for="event-name">Name</label>
  <input id="event-name" required bind:value={name} />

  <label for="event-points">{mandatoryId ? "Points otherwise (optional)" : "Points"}</label>
  <input id="event-points" required={!mandatoryId} bind:value={points} />
  {#if mandatoryId}
    <p class="note">
      This gives no points to people who need it. These points go to anyone else, such as
      graduates at the Olympics or people at their second General Meeting. Leave it empty to
      give none.
    </p>
  {/if}
  <p class="note">
    To let initiates choose, list the options, like 1, 2, 3. Those claims are marked
    self-reported.
    {#if event}
      Changing a single value also updates everyone who already claimed it.
    {/if}
  </p>

  <div class="fields">
    <div>
      <label for="event-starts">{kind === "event" ? "Starts" : "Opens"}</label>
      <input id="event-starts" type="datetime-local" required bind:value={starts} />
    </div>
    {#if kind === "event" && !event}
      <div>
        <label for="event-ends">Ends</label>
        <input
          id="event-ends"
          type="datetime-local"
          required
          min={starts}
          bind:value={ends}
          on:change={suggestClosing}
        />
      </div>
    {/if}
    <div>
      <label for="event-closes">
        {kind === "event" ? "Claims close" : "Claims close (optional)"}
      </label>
      <input
        id="event-closes"
        type="datetime-local"
        required={kind === "event"}
        bind:value={closes}
      />
    </div>
  </div>
  {#if kind === "event" && !event}
    <p class="note">Claims close {settings.claimWindowHours} hours after the end unless you change it.</p>
  {:else if kind === "task"}
    <p class="note">Without a closing time, the task stays open until you close it.</p>
  {/if}

  <label for="event-code">Code</label>
  <input id="event-code" spellcheck="false" autocomplete="off" bind:value={code} />
  <p class="note">
    Leave this empty to get a random code, or
    <button class="link-button" type="button" on:click={() => (code = generateCode(category))}>
      generate one now
    </button>. Random codes are the hardest to guess.
  </p>

  <div class="actions">
    <button class="primary-button" type="submit" disabled={busy}>
      {busy ? "Saving..." : "Save"}
    </button>
    <button class="link-button" type="button" on:click={onDone}>Cancel</button>
  </div>
  {#if errorMessage}
    <p class="error" role="alert">{errorMessage}</p>
  {/if}
</form>
