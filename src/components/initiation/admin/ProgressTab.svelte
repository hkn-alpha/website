<script lang="ts">
  import { excuse, removeExcuse, setDuesPaid } from "../../../lib/initiation/admin";
  import type { RosterEntry } from "../../../lib/initiation/admin";
  import type { WithId } from "../../../lib/initiation/live";
  import { duesStatus, formatDay } from "../../../lib/initiation/dues";
  import { now } from "../../../lib/initiation/events";
  import {
    checklistFor,
    pointsNeeded,
    standingOf,
    sumPoints,
  } from "../../../lib/initiation/points";
  import type { ChecklistItem } from "../../../lib/initiation/points";
  import type { Adjustment, Claim, PointEvent, Settings } from "../../../lib/initiation/types";

  export let settings: Settings;
  export let roster: RosterEntry[];
  export let events: WithId<PointEvent>[];
  export let claims: Claim[];
  export let adjustments: Adjustment[];

  const filters = {
    everyone: "Everyone",
    unpaid: "Dues not paid",
    notReady: "Not ready",
    ready: "Ready for initiation",
  };
  let filter: keyof typeof filters = "everyone";
  let errorMessage = "";

  $: eventById = Object.fromEntries(events.map((e) => [e.id, e]));
  $: columns = Object.entries(settings.mandatory)
    .sort(([, a], [, b]) => a.order - b.order)
    .map(([id, { name }]) => ({ id, name }));
  $: people = [...roster]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((person) => {
      const isTheirs = (entry: { initiateId: string }) => entry.initiateId === person.initiateId;
      const totals = sumPoints(claims.filter(isTheirs), adjustments.filter(isTheirs), eventById);
      const needs = pointsNeeded(totals, settings.requirements[person.level]);
      const checklist = checklistFor(person, settings.mandatory);
      return {
        person,
        totals,
        checklist: new Map(checklist.map((item) => [item.id, item])),
        standing: standingOf(needs, checklist, person.duesPaid),
      };
    });
  $: shown = people.filter(
    ({ person, standing }) =>
      filter === "everyone" ||
      (filter === "unpaid" && !person.duesPaid) ||
      (filter === "notReady" && !standing.ready) ||
      (filter === "ready" && standing.ready)
  );
  $: paid = roster.filter((r) => r.duesPaid).length;
  $: ready = people.filter((p) => p.standing.ready).length;

  async function attempt(action: () => Promise<void>) {
    errorMessage = "";
    try {
      await action();
    } catch (e) {
      console.error(e);
      errorMessage = "That wasn't saved. Please try again.";
    }
  }

  function handleDues(person: RosterEntry, box: HTMLInputElement) {
    attempt(async () => {
      try {
        await setDuesPaid(person.id, box.checked);
      } catch (e) {
        box.checked = person.duesPaid;
        throw e;
      }
    });
  }

  function handleExcuse(person: RosterEntry, item: ChecklistItem) {
    const reason = prompt(`Why should ${item.name} be ticked off for ${person.name}?`)?.trim();
    if (reason) attempt(() => excuse(person.id, item.id, reason));
  }

  function handleRemoveExcuse(person: RosterEntry, item: ChecklistItem, reason: string) {
    if (confirm(`${item.name} was ticked off for ${person.name}: "${reason}". Undo this?`)) {
      attempt(() => removeExcuse(person.id, item.id));
    }
  }
</script>

<p>
  {paid} of {roster.length} paid dues. {ready} of {roster.length} ready for initiation.
  {#if settings.duesDeadline}
    Dues are due by {formatDay(settings.duesDeadline)}.
  {:else}
    No dues deadline is set. You can add one in Settings.
  {/if}
</p>
<p class="note">
  Ready means points, dues and every mandatory event except the ceremony are done. Tick
  "Dues" when someone pays. Choose "Tick off" to mark a mandatory event by hand, such as
  for an excused absence.
</p>

<label for="progress-filter">Show</label>
<select id="progress-filter" bind:value={filter}>
  {#each Object.entries(filters) as [value, text]}
    <option {value}>{text}</option>
  {/each}
</select>

{#if errorMessage}
  <p class="error" role="alert">{errorMessage}</p>
{/if}

{#if shown.length === 0}
  <p>Nobody to show.</p>
{:else}
  <div class="table-container">
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Dues</th>
          <th>Social</th>
          <th>Service</th>
          <th>Total</th>
          {#each columns as { name }}<th class="wrap">{name}</th>{/each}
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {#each shown as { person, totals, checklist, standing } (person.id)}
          <tr>
            <td>{person.name}{person.level === "graduate" ? " (grad)" : ""}</td>
            <td>
              <input
                type="checkbox"
                aria-label={`${person.name} paid dues`}
                checked={person.duesPaid}
                on:change={(e) => handleDues(person, e.currentTarget)}
              />
              {#if duesStatus(person.duesPaid, settings.duesDeadline, $now) === "overdue"}
                <span class="overdue">Overdue</span>
              {/if}
            </td>
            <td>{totals.social}</td>
            <td>{totals.service}</td>
            <td>{totals.total}</td>
            {#each columns as { id }}
              {@const item = checklist.get(id)}
              <td>
                {#if !item}
                  <span class="muted">Not needed</span>
                {:else if !item.completion}
                  <button class="link-button" on:click={() => handleExcuse(person, item)}>
                    Tick off
                  </button>
                {:else if "reason" in item.completion}
                  {@const { reason } = item.completion}
                  <button
                    class="link-button"
                    title={reason}
                    on:click={() => handleRemoveExcuse(person, item, reason)}
                  >
                    By hand
                  </button>
                {:else}
                  Attended
                {/if}
              </td>
            {/each}
            <td class="status">
              {#if standing.finished}
                Finished
              {:else if standing.ready}
                Ready
              {:else}
                Needs {standing.missing.join(", ")}
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

<style>
  .status {
    min-width: 220px;
  }
</style>
