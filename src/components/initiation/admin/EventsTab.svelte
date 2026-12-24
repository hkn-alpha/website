<script lang="ts">
  import { addEvents, closeEvent, deleteEvent } from "../../../lib/initiation/admin";
  import type { WithId } from "../../../lib/initiation/live";
  import { eventState, formatDate, now } from "../../../lib/initiation/events";
  import { EVENT_COLUMNS, parseEvents } from "../../../lib/initiation/import";
  import type { EventCode, PointEvent, Settings } from "../../../lib/initiation/types";
  import EventForm from "./EventForm.svelte";
  import ImportBox from "./ImportBox.svelte";

  export let events: WithId<PointEvent>[];
  export let codes: WithId<EventCode>[];
  export let settings: Settings;

  let panel: "none" | "one" | "import" = "none";
  let editing: WithId<PointEvent> | undefined;
  let errorMessage = "";

  const stateText = { upcoming: "Upcoming", open: "Open", closed: "Closed" };

  // Also updated when an event changes, so that closing one shows right away
  let time = Date.now();
  $: $now, events, (time = Date.now());

  $: codeFor = new Map(codes.map((c) => [c.id, c.code]));
  $: sorted = [...events].sort((a, b) => b.opensAt.toMillis() - a.opensAt.toMillis());
  $: groups = [
    { title: "Events", items: sorted.filter((e) => e.kind === "event") },
    { title: "Tasks", items: sorted.filter((e) => e.kind === "task") },
  ];

  function openForm(event?: WithId<PointEvent>) {
    editing = event;
    panel = "one";
    errorMessage = "";
  }

  async function attempt(action: () => Promise<void>) {
    errorMessage = "";
    try {
      await action();
    } catch (e) {
      console.error(e);
      errorMessage = "That didn't work. Please try again.";
    }
  }

  const handleClose = (event: WithId<PointEvent>) =>
    attempt(async () => {
      if (confirm(`Stop accepting claims for ${event.name}? You can reopen it with Edit.`)) {
        await closeEvent(event.id);
      }
    });

  const handleDelete = (event: WithId<PointEvent>) =>
    attempt(async () => {
      if (!confirm(`Delete ${event.name}? This can't be undone.`)) return;
      if (!(await deleteEvent(event.id))) {
        errorMessage = `${event.name} can't be deleted because people have claimed it. Close it instead.`;
      }
    });
</script>

<div class="actions">
  <button class="primary-button" on:click={() => openForm()}>Add one</button>
  <button class="primary-button" on:click={() => (panel = "import")}>Paste a list</button>
</div>

{#if panel === "one"}
  {#key editing}
    <EventForm
      event={editing}
      currentCode={editing && codeFor.get(editing.id)}
      otherNames={events.filter((e) => e.id !== editing?.id).map((e) => e.name)}
      {settings}
      onDone={() => (panel = "none")}
    />
  {/key}
{:else if panel === "import"}
  <div class="panel">
    <ImportBox
      label="Paste rows from a spreadsheet"
      columns={EVENT_COLUMNS}
      parse={(text) => parseEvents(text, events.map((e) => e.name), settings)}
      save={addEvents}
    >
      <p class="note">
        Keep the columns in this order: {EVENT_COLUMNS.join(", ")}. For example: Bowling, event,
        social, 2, 1/25/2027 6:00 PM, 1/25/2027 8:00 PM. Tasks can leave Start and End empty. An
        empty Code gets a random one. For a mandatory event, put its name from Settings under
        Counts as, and leave Points empty if it never gives any.
      </p>
    </ImportBox>
    <button class="link-button" on:click={() => (panel = "none")}>Close</button>
  </div>
{/if}
{#if errorMessage}
  <p class="error" role="alert">{errorMessage}</p>
{/if}

{#each groups as { title, items }}
  <h2>{title}</h2>
  {#if items.length === 0}
    <p>None yet.</p>
  {:else}
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Name</th><th>Status</th><th>Counts as</th><th>Points</th><th>Opens</th>
            <th>Claims close</th><th>Code</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {#each items as event (event.id)}
            {@const state = eventState(event, time)}
            <tr class:faded={state === "closed"}>
              <td>{event.name}</td>
              <td>{stateText[state]}</td>
              <td class="capitalized">
                {#if event.mandatoryId}
                  {settings.mandatory[event.mandatoryId]?.name ?? "Removed from Settings"}
                {:else}
                  {event.category}
                {/if}
              </td>
              <td>
                {#if !event.mandatoryId}
                  {event.pointOptions.join(", ")}
                {:else if event.pointOptions.length === 0}
                  0
                {:else}
                  0 (otherwise {event.pointOptions.join(", ")} {event.category})
                {/if}
              </td>
              <td class="nowrap">{formatDate(event.opensAt.toDate())}</td>
              <td class="nowrap">{event.closesAt ? formatDate(event.closesAt.toDate()) : "When you close it"}</td>
              <td><code>{codeFor.get(event.id) ?? "Missing"}</code></td>
              <td>
                <button class="link-button" on:click={() => openForm(event)}>Edit</button>
                {#if state === "open"}
                  <button class="link-button" on:click={() => handleClose(event)}>Close</button>
                {/if}
                <button class="link-button" on:click={() => handleDelete(event)}>Delete</button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
{/each}
