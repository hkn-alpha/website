<script lang="ts">
  import { addCorrection, removeClaim, removeCorrection } from "../../../lib/initiation/admin";
  import type { RosterEntry } from "../../../lib/initiation/admin";
  import { formatDate } from "../../../lib/initiation/events";
  import type { WithId } from "../../../lib/initiation/live";
  import type { Adjustment, Category, Claim, PointEvent } from "../../../lib/initiation/types";

  export let roster: RosterEntry[];
  export let events: WithId<PointEvent>[];
  export let claims: WithId<Claim>[];
  export let adjustments: WithId<Adjustment>[];

  const MOST_SHOWN = 100;

  const filters = {
    all: "Claims and corrections",
    selfReported: "Self-reported claims",
    corrections: "Corrections",
  };
  let filter: keyof typeof filters = "all";
  let personFilter = "";

  let formOpen = false;
  let initiateId = "";
  let category: Category = "social";
  let points: number | undefined;
  let reason = "";
  let busy = false;
  let errorMessage = "";

  const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

  $: people = [...roster].sort((a, b) => a.name.localeCompare(b.name));
  $: personById = new Map(roster.map((person) => [person.initiateId, person]));
  $: eventById = new Map(events.map((event) => [event.id, event]));
  $: rows = [
    ...claims.map((claim) => ({
      ...claim,
      kind: "claim" as const,
      what: eventById.get(claim.eventId)?.name ?? "Deleted event",
      category: eventById.get(claim.eventId)?.category ?? ("social" as Category),
    })),
    ...adjustments.map((adjustment) => ({
      ...adjustment,
      kind: "correction" as const,
      what: `Correction: ${adjustment.reason}`,
      mandatory: false,
      selfReported: false,
    })),
  ]
    .filter((row) => !personFilter || row.initiateId === personFilter)
    .filter(
      (row) =>
        filter === "all" ||
        (filter === "selfReported" && row.selfReported) ||
        (filter === "corrections" && row.kind === "correction")
    )
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());

  function openForm(row?: (typeof rows)[number]) {
    formOpen = true;
    initiateId = row?.initiateId ?? personFilter;
    category = row?.category ?? "social";
    points = undefined;
    reason = row ? `${row.what}: ` : "";
    errorMessage = "";
  }

  async function handleSubmit() {
    if (!points) {
      errorMessage = "Enter how many points to add, or a negative number to take away.";
      return;
    }
    busy = true;
    errorMessage = "";
    try {
      await addCorrection({ initiateId, category, points, reason: reason.trim() });
      formOpen = false;
    } catch (e) {
      console.error(e);
      errorMessage = "The correction wasn't saved. Please try again.";
    } finally {
      busy = false;
    }
  }

  async function handleRemove(row: (typeof rows)[number]) {
    const person = personById.get(row.initiateId);
    if (!person) return;
    const effect = row.mandatory
      ? "This unticks the mandatory event for them."
      : `This changes their total by ${signed(-row.points)}.`;
    const again =
      row.kind === "claim" ? " While the event is open, they can claim it again." : "";
    if (!confirm(`Remove "${row.what}" for ${person.name}?\n\n${effect}${again}`)) return;

    errorMessage = "";
    try {
      if (row.kind === "claim") await removeClaim(row.id, person);
      else await removeCorrection(row.id);
    } catch (e) {
      console.error(e);
      errorMessage = "Nothing was removed. Please try again.";
    }
  }
</script>

<div class="actions">
  <button class="primary-button" on:click={() => openForm()}>Add a correction</button>
</div>

{#if formOpen}
  <form class="panel" on:submit|preventDefault={handleSubmit}>
    <h2>New correction</h2>
    <label for="correction-person">Person</label>
    <select id="correction-person" required bind:value={initiateId}>
      <option value="" disabled>Choose someone</option>
      {#each people as person (person.id)}
        <option value={person.initiateId}>{person.name}</option>
      {/each}
    </select>
    <div class="fields">
      <div>
        <label for="correction-points">Points to add</label>
        <input id="correction-points" type="number" step="any" required bind:value={points} />
      </div>
      <div>
        <label for="correction-category">Category</label>
        <select id="correction-category" bind:value={category}>
          <option value="social">Social</option>
          <option value="service">Service</option>
          <option value="flex">Flex</option>
        </select>
      </div>
    </div>
    <p class="note">Use a negative number, such as -2, to take points away.</p>
    <label for="correction-reason">Reason</label>
    <input id="correction-reason" required bind:value={reason} />
    <p class="note">The initiate sees this reason in their history.</p>
    <div class="actions">
      <button class="primary-button" type="submit" disabled={busy}>
        {busy ? "Saving..." : "Save"}
      </button>
      <button class="link-button" type="button" on:click={() => (formOpen = false)}>Cancel</button>
    </div>
  </form>
{/if}
{#if errorMessage}
  <p class="error" role="alert">{errorMessage}</p>
{/if}

<div class="fields">
  <div>
    <label for="claims-filter">Show</label>
    <select id="claims-filter" bind:value={filter}>
      {#each Object.entries(filters) as [value, text]}
        <option {value}>{text}</option>
      {/each}
    </select>
  </div>
  <div>
    <label for="claims-person">For</label>
    <select id="claims-person" bind:value={personFilter}>
      <option value="">Everyone</option>
      {#each people as person (person.id)}
        <option value={person.initiateId}>{person.name}</option>
      {/each}
    </select>
  </div>
</div>

{#if rows.length === 0}
  <p>Nothing to show.</p>
{:else}
  {#if rows.length > MOST_SHOWN}
    <p class="note">
      Showing the newest {MOST_SHOWN} of {rows.length}. Choose a person to see all of theirs.
    </p>
  {/if}
  <div class="table-container">
    <table>
      <thead>
        <tr>
          <th>Date</th><th>Name</th><th>Event or task</th><th>Points</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {#each personFilter ? rows : rows.slice(0, MOST_SHOWN) as row (row.id)}
          <tr>
            <td class="nowrap">{formatDate(row.createdAt.toDate())}</td>
            <td>{personById.get(row.initiateId)?.name ?? "Not on the roster"}</td>
            <td>
              {row.what}
              {#if row.selfReported}<span class="muted">(self-reported)</span>{/if}
            </td>
            <td class="nowrap">
              {row.mandatory ? "Mandatory" : `${signed(row.points)} ${row.category}`}
            </td>
            <td>
              {#if row.kind === "claim" && !row.mandatory}
                <button class="link-button" on:click={() => openForm(row)}>Correct</button>
              {/if}
              <button class="link-button" on:click={() => handleRemove(row)}>Remove</button>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
