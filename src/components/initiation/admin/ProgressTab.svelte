<script lang="ts">
  import {
    excuse,
    removeExcuse,
    removeResult,
    saveResult,
    setDuesPaid,
  } from "../../../lib/initiation/admin";
  import type { RosterEntry } from "../../../lib/initiation/admin";
  import type { WithId } from "../../../lib/initiation/live";
  import { duesStatus, formatDay } from "../../../lib/initiation/dues";
  import { now } from "../../../lib/initiation/events";
  import {
    checklistFor,
    pointsNeeded,
    resultsOf,
    standingOf,
    sumPoints,
  } from "../../../lib/initiation/points";
  import type { ChecklistItem } from "../../../lib/initiation/points";
  import type {
    Adjustment,
    Claim,
    PointEvent,
    Result,
    Settings,
  } from "../../../lib/initiation/types";

  export let settings: Settings;
  export let roster: RosterEntry[];
  export let events: WithId<PointEvent>[];
  export let claims: Claim[];
  export let adjustments: Adjustment[];
  export let results: Result[];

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
      const theirResults = resultsOf(person.initiateId, results);
      return {
        person,
        totals,
        results: theirResults,
        checklist: new Map(checklist.map((item) => [item.id, item])),
        standing: standingOf(needs, checklist, person.duesPaid, theirResults),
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

  function handleResult(
    person: RosterEntry,
    item: ChecklistItem,
    current: Result | undefined,
    box: HTMLSelectElement
  ) {
    const { value } = box;
    const undo = () => (box.value = resultValue(current));
    if (!value && !confirm(`Clear ${person.name}'s ${item.name} result, and any note on it?`)) {
      undo();
      return;
    }
    attempt(async () => {
      try {
        await (value
          ? saveResult(person, item.id, { passed: value === "passed", note: current?.note ?? "" })
          : removeResult(person, item.id));
      } catch (e) {
        undo();
        throw e;
      }
    });
  }

  const resultValue = (result: Result | undefined) =>
    result ? (result.passed ? "passed" : "notPassed") : "";

  function handleNote(person: RosterEntry, item: ChecklistItem, { passed, note }: Result) {
    const typed = prompt(`Private note on ${person.name}'s ${item.name}. Only the admin sees it.`, note);
    if (typed !== null) attempt(() => saveResult(person, item.id, { passed, note: typed.trim() }));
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
{#if Object.values(settings.mandatory).some((item) => item.privateResult)}
  <p class="note">
    Passed, not passed and notes are private: initiates only see that it was recorded. Someone who
    hasn't passed isn't ready.
  </p>
{/if}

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
          <th>Status</th>
          <th>Dues</th>
          <th>Social</th>
          <th>Service</th>
          <th>Total</th>
          {#each columns as { name }}<th class="wrap">{name}</th>{/each}
        </tr>
      </thead>
      <tbody>
        {#each shown as { person, totals, checklist, results, standing } (person.id)}
          <tr>
            <td>{person.name}{person.level === "graduate" ? " (grad)" : ""}</td>
            <td class="status">
              {#if standing.finished}
                Finished
              {:else if standing.ready}
                Ready
              {:else}
                Needs {standing.missing.join(", ")}
              {/if}
            </td>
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
                {:else if item.privateResult}
                  {@const result = results[id]}
                  <select
                    aria-label={`${person.name}: ${item.name} result`}
                    value={resultValue(result)}
                    on:change={(e) => handleResult(person, item, result, e.currentTarget)}
                  >
                    <option value="">Not recorded</option>
                    <option value="passed">Passed</option>
                    <option value="notPassed">Not passed</option>
                  </select>
                  {#if result}
                    <button
                      class="link-button"
                      title={result.note}
                      on:click={() => handleNote(person, item, result)}
                    >
                      {result.note ? "Edit note" : "Add note"}
                    </button>
                  {/if}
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
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

<style>
  td select {
    min-width: 160px;
  }

  .status {
    min-width: 220px;
  }
</style>
