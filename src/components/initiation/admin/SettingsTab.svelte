<script lang="ts">
  import { DEFAULT_SETTINGS, saveSettings } from "../../../lib/initiation/admin";
  import type { Settings } from "../../../lib/initiation/types";

  /** null if they were never saved */
  export let settings: Settings | null;

  // A copy, so that typing doesn't change anything until it's saved
  const draft: Settings = JSON.parse(JSON.stringify(settings ?? DEFAULT_SETTINGS));

  // Edited as a list, and saved keyed by ID
  let mandatory = Object.entries(draft.mandatory)
    .sort(([, a], [, b]) => a.order - b.order)
    .map(([id, { name, levels, last, privateResult = false, otherwisePoints }]) => ({
      id,
      name,
      last,
      privateResult,
      otherwisePoints,
      undergraduate: levels.includes("undergraduate"),
      graduate: levels.includes("graduate"),
    }));

  function addMandatory() {
    mandatory = [
      ...mandatory,
      {
        id: crypto.randomUUID().replace(/-/g, ""),
        name: "",
        last: false,
        privateResult: false,
        otherwisePoints: null,
        undergraduate: true,
        graduate: true,
      },
    ];
  }

  function removeMandatory(id: string, name: string) {
    const warning = `Remove ${name || "this event"} from the list? It stops being mandatory for everyone once you save.`;
    if (confirm(warning)) mandatory = mandatory.filter((item) => item.id !== id);
  }

  const mandatoryById = (): Settings["mandatory"] =>
    Object.fromEntries(
      mandatory.map(({ id, name, last, privateResult, otherwisePoints, ...levels }, order) => [
        id,
        {
          name: name.trim(),
          last,
          privateResult,
          order,
          // An emptied number field gives undefined, which can't be saved
          otherwisePoints: otherwisePoints ?? null,
          levels: (["undergraduate", "graduate"] as const).filter((level) => levels[level]),
        },
      ])
    );

  let busy = false;
  let message = "";
  let failed = false;

  const levels = [
    { key: "undergraduate", title: "Undergraduate minimums" },
    { key: "graduate", title: "Graduate minimums" },
  ] as const;
  const minimums = [
    { key: "social", title: "Social" },
    { key: "service", title: "Service" },
    { key: "total", title: "Total" },
  ] as const;

  async function handleSubmit() {
    busy = true;
    message = "";
    try {
      await saveSettings({
        ...draft,
        semester: draft.semester.trim(),
        duesDeadline: draft.duesDeadline || null,
        duesAmount: draft.duesAmount ?? null,
        mandatory: mandatoryById(),
      });
      failed = false;
      message = "Settings saved.";
    } catch (e) {
      console.error(e);
      failed = true;
      message = "Nothing was saved. Please try again.";
    } finally {
      busy = false;
    }
  }
</script>

<form on:submit|preventDefault={handleSubmit} on:input={() => (message = "")}>
  <label for="semester">Semester</label>
  <input id="semester" placeholder="Spring 2027" required bind:value={draft.semester} />

  <label class="checkbox">
    <input type="checkbox" bind:checked={draft.claimsOpen} />
    Accept claims
  </label>
  <p class="note">Turn this off to pause every claim at once.</p>

  <label for="claim-window">Hours to claim points after an event ends</label>
  <input id="claim-window" type="number" min="1" required bind:value={draft.claimWindowHours} />
  <p class="note">Applies to events you add from now on. Existing events keep their closing time.</p>

  <label for="dues-amount">Dues in dollars (optional)</label>
  <input id="dues-amount" type="number" min="0" step="0.01" bind:value={draft.duesAmount} />

  <label for="dues-deadline">Last day to pay dues (optional)</label>
  <input id="dues-deadline" type="date" bind:value={draft.duesDeadline} />
  <p class="note">
    Initiates who haven't paid see the amount and date on their page, and are marked overdue
    after it. They're told to ask a board member or chair how to pay, so please don't put
    payment details on this site.
  </p>

  {#each levels as level}
    <h2>{level.title}</h2>
    <div class="fields">
      {#each minimums as minimum}
        <div>
          <label for={`${level.key}-${minimum.key}`}>{minimum.title}</label>
          <input
            id={`${level.key}-${minimum.key}`}
            type="number"
            min="0"
            step="any"
            required
            bind:value={draft.requirements[level.key][minimum.key]}
          />
        </div>
      {/each}
    </div>
  {/each}

  <h2>Mandatory events</h2>
  <p class="note">
    "Points otherwise" is a suggestion for new events. It's for people who don't need the
    event, or have already done it. Mark the ceremony as last, so people can be ready for it.
    Tick "Private result" for the interview, to record who passed. Only the admin sees results.
  </p>
  <div class="table-container">
    <table>
      <thead>
        <tr>
          <th>Name</th><th>Undergraduates</th><th>Graduates</th><th>Points otherwise</th>
          <th>Last</th><th>Private result</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {#each mandatory as item (item.id)}
          <tr>
            <td><input aria-label="Name" required bind:value={item.name} /></td>
            <td>
              <input
                type="checkbox"
                aria-label={`${item.name}: undergraduates`}
                bind:checked={item.undergraduate}
              />
            </td>
            <td>
              <input
                type="checkbox"
                aria-label={`${item.name}: graduates`}
                bind:checked={item.graduate}
              />
            </td>
            <td>
              <input
                type="number"
                min="0"
                step="any"
                aria-label={`${item.name}: points otherwise`}
                bind:value={item.otherwisePoints}
              />
            </td>
            <td>
              <input
                type="checkbox"
                aria-label={`${item.name}: last`}
                bind:checked={item.last}
              />
            </td>
            <td>
              <input
                type="checkbox"
                aria-label={`${item.name}: private result`}
                bind:checked={item.privateResult}
              />
            </td>
            <td>
              <button
                class="link-button"
                type="button"
                on:click={() => removeMandatory(item.id, item.name)}
              >
                Remove
              </button>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <div class="actions">
    <button class="link-button" type="button" on:click={addMandatory}>
      Add a mandatory event
    </button>
  </div>
  <p class="note">Changes apply to everyone right away.</p>

  <button class="primary-button" type="submit" disabled={busy}>
    {busy ? "Saving..." : "Save settings"}
  </button>
  {#if message}
    <p class:error={failed} class="saved" role="status">{message}</p>
  {/if}
</form>
