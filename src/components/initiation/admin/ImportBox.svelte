<script lang="ts">
  import type { ImportRow } from "../../../lib/initiation/import";

  type T = $$Generic;

  export let label: string;
  export let columns: string[];
  export let parse: (text: string) => ImportRow<T>[];
  export let save: (values: T[]) => Promise<void>;

  let text = "";
  let busy = false;
  let message = "";
  let failed = false;

  $: rows = parse(text);
  $: toSave = rows.filter((r) => r.status === "new" || r.status === "update");
  $: problems = rows.filter((r) => r.status === "problem").length;

  const statusText = { new: "New", update: "Update", unchanged: "No change", problem: "Problem" };

  async function handleSave() {
    busy = true;
    failed = false;
    try {
      const count = toSave.length;
      await save(toSave.map((r) => r.value as T));
      text = "";
      message = `Saved ${count} ${count === 1 ? "row" : "rows"}.`;
    } catch (e) {
      console.error(e);
      failed = true;
      message = "Nothing was saved. Please try again.";
    } finally {
      busy = false;
    }
  }
</script>

<label for="import-text">{label}</label>
<slot />
<textarea
  id="import-text"
  rows="5"
  spellcheck="false"
  bind:value={text}
  on:input={() => (message = "")}
/>

{#if rows.length > 0}
  <div class="table-container">
    <table>
      <thead>
        <tr>
          <th>Status</th>
          {#each columns as column}<th>{column}</th>{/each}
          <th>Notes</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row}
          <tr class:problem={row.status === "problem"}>
            <td>{statusText[row.status]}</td>
            {#each row.cells as cell}<td>{cell}</td>{/each}
            <td>{row.note}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if problems > 0}
    <p class="error">
      {problems === 1 ? "1 row has a problem" : `${problems} rows have problems`} and won't be
      saved. Fix the text above, or save the rest and add those later.
    </p>
  {/if}
  <button class="primary-button" disabled={busy || toSave.length === 0} on:click={handleSave}>
    {busy ? "Saving..." : `Save ${toSave.length} ${toSave.length === 1 ? "row" : "rows"}`}
  </button>
{/if}
{#if message}
  <p class:error={failed} role="status">{message}</p>
{/if}
