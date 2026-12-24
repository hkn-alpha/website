<script lang="ts">
  import { removePerson, savePeople } from "../../../lib/initiation/admin";
  import type { RosterEntry } from "../../../lib/initiation/admin";
  import type { WithId } from "../../../lib/initiation/live";
  import { cleanEmail, isIllinoisEmail } from "../../../lib/initiation/email";
  import { parseRoster } from "../../../lib/initiation/import";
  import type { Person } from "../../../lib/initiation/import";
  import type { LeaderboardEntry, Level } from "../../../lib/initiation/types";
  import ImportBox from "./ImportBox.svelte";

  export let roster: RosterEntry[];
  export let leaderboard: WithId<LeaderboardEntry>[];

  let panel: "none" | "one" | "import" = "none";
  let name = "";
  let email = "";
  let level: Level = "undergraduate";
  let editing = false;
  let errorMessage = "";
  let busy = false;
  let formsOpened = 0;

  $: byEmail = new Map(roster.map((r) => [r.id, r]));
  $: points = new Map(leaderboard.map((l) => [l.id, l.points]));
  $: sorted = [...roster].sort((a, b) => a.name.localeCompare(b.name));

  const saveImport = (people: Person[]) => savePeople(people, roster);

  function openForm(person?: RosterEntry) {
    panel = "one";
    busy = false;
    formsOpened++;
    editing = !!person;
    name = person?.name ?? "";
    email = person?.id ?? "";
    level = person?.level ?? "undergraduate";
    errorMessage = "";
  }

  async function handleSubmit() {
    errorMessage = "";
    const person = { name: name.trim(), email: cleanEmail(email), level };
    if (!isIllinoisEmail(person.email)) {
      errorMessage = "The email must end in @illinois.edu.";
    } else if (!editing && byEmail.has(person.email)) {
      errorMessage = "That email is already on the roster.";
    } else {
      // The list updates before saving finishes, so another form may be open by then,
      // and this one must not close it
      const thisForm = formsOpened;
      busy = true;
      try {
        await savePeople([person], roster);
        if (thisForm === formsOpened) panel = "none";
      } catch (e) {
        console.error(e);
        errorMessage = `${person.name} wasn't saved. Please try again.`;
      } finally {
        if (thisForm === formsOpened) busy = false;
      }
    }
  }

  async function handleRemove(person: RosterEntry) {
    const total = points.get(person.initiateId) ?? 0;
    const warning =
      `Remove ${person.name} (${total} points)?\n\n` +
      "They will lose access, and their claims and points will be deleted. This can't be undone.";
    if (!confirm(warning)) return;
    errorMessage = "";
    try {
      await removePerson(person);
    } catch (e) {
      console.error(e);
      errorMessage = `${person.name} couldn't be removed. Please try again.`;
    }
  }
</script>

<div class="actions">
  <button class="primary-button" on:click={() => openForm()}>Add one person</button>
  <button class="primary-button" on:click={() => (panel = "import")}>Paste a list</button>
</div>

{#if panel === "one"}
  <form class="panel" on:submit|preventDefault={handleSubmit}>
    <label for="person-name">Name, as shown on the leaderboard</label>
    <input id="person-name" required bind:value={name} />
    <label for="person-email">Illinois email</label>
    <input id="person-email" type="email" required readonly={editing} bind:value={email} />
    {#if editing}
      <p class="note">To change an email, remove this person and add them again.</p>
    {/if}
    <label for="person-level">Level</label>
    <select id="person-level" bind:value={level}>
      <option value="undergraduate">Undergraduate</option>
      <option value="graduate">Graduate</option>
    </select>
    <div class="actions">
      <button class="primary-button" type="submit" disabled={busy}>
        {busy ? "Saving..." : "Save"}
      </button>
      <button class="link-button" type="button" on:click={() => (panel = "none")}>Cancel</button>
    </div>
  </form>
{:else if panel === "import"}
  <div class="panel">
    <ImportBox
      label="Paste rows from a spreadsheet"
      columns={["Name", "Email", "Level"]}
      parse={(text) => parseRoster(text, byEmail)}
      save={saveImport}
    >
      <p class="note">
        Each row needs a full name, an @illinois.edu email, and undergraduate or graduate. Pasting
        an updated list is safe: nobody is removed and no points change.
      </p>
    </ImportBox>
    <button class="link-button" on:click={() => (panel = "none")}>Close</button>
  </div>
{/if}
{#if errorMessage}
  <p class="error" role="alert">{errorMessage}</p>
{/if}

{#if sorted.length === 0}
  <p>Nobody is on the roster yet.</p>
{:else}
  <p>{sorted.length} {sorted.length === 1 ? "person" : "people"} on the roster</p>
  <div class="table-container">
    <table>
      <thead>
        <tr><th>Name</th><th>Email</th><th>Level</th><th>Points</th><th>Actions</th></tr>
      </thead>
      <tbody>
        {#each sorted as person (person.id)}
          <tr>
            <td>{person.name}</td>
            <td>{person.id}</td>
            <td>{person.level === "graduate" ? "Graduate" : "Undergraduate"}</td>
            <td>{points.get(person.initiateId) ?? 0}</td>
            <td>
              <button class="link-button" on:click={() => openForm(person)}>Edit</button>
              <button class="link-button" on:click={() => handleRemove(person)}>Remove</button>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
