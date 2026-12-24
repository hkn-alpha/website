<script lang="ts">
  import type { Snapshot } from "../../../lib/initiation/export";
  import {
    deleteSemester,
    isUnchanged,
    loadSnapshot,
    recalculateTotals,
    setClaimsOpen,
  } from "../../../lib/initiation/semester";
  import type { Settings } from "../../../lib/initiation/types";
  import ExportFiles from "./ExportFiles.svelte";

  export let settings: Settings;

  let busy = false;
  let message = "";
  let failed = false;

  let copy: Snapshot | undefined;

  // Ending the semester
  let final: Snapshot | undefined;
  let allDownloaded = false;
  let saved = false;
  let typedName = "";
  let deleting = false;
  let deletedName = "";

  // The semester has no name until Settings is saved, and a blank box must never confirm this
  $: nameToType = final?.settings.semester || "delete everything";
  $: canDelete = allDownloaded && saved && typedName.trim() === nameToType;

  async function attempt(action: () => Promise<string>, failure: string) {
    busy = true;
    failed = false;
    message = "";
    try {
      message = await action();
    } catch (e) {
      console.error(e);
      failed = true;
      message = failure;
    } finally {
      busy = false;
    }
  }

  const handleRecalculate = () =>
    attempt(async () => {
      const corrected = await recalculateTotals();
      if (corrected === 0) return "Every total was already right.";
      return corrected === 1 ? "Fixed 1 total." : `Fixed ${corrected} totals.`;
    }, "The totals weren't checked. Please try again, and make sure Accept claims is still ticked in Settings.");

  const handleCopy = () =>
    attempt(async () => {
      copy = await loadSnapshot();
      return "";
    }, "We couldn't prepare the files. Please try again.");

  const handleStart = () =>
    attempt(async () => {
      await setClaimsOpen(false);
      final = await loadSnapshot();
      saved = false;
      typedName = "";
      return "";
    }, "We couldn't prepare the files. Please try again.");

  const handleCancel = () =>
    attempt(async () => {
      await setClaimsOpen(true);
      final = undefined;
      return "Nothing was deleted, and claims are open again.";
    }, "Claims are still paused. Please try again.");

  const handleDelete = () =>
    attempt(async () => {
      if (!final) return "";
      // After a failed attempt some data is already gone, so it can't match any more
      if (!deleting && !(await isUnchanged(final))) {
        final = await loadSnapshot();
        saved = false;
        typedName = "";
        throw new Error("The data changed after the export");
      }
      const { semester } = final.settings;
      deleting = true;
      await deleteSemester();
      deleting = false;
      final = undefined;
      copy = undefined;
      deletedName = semester || "The semester";
      return "";
    }, "");
</script>

{#if deletedName}
  <p role="status">
    <strong>{deletedName} has ended.</strong> Its people, claims, results, events and codes are
    deleted. The files you saved are now the only record. To prepare the next semester, open
    Settings.
  </p>
{:else}
  {#if !final}
    <h2>Check totals</h2>
    <p>
      Compares everyone's leaderboard total with their claims and corrections, and fixes any that
      are wrong. This is safe to use at any time.
    </p>
    <button class="primary-button" disabled={busy} on:click={handleRecalculate}>
      Recalculate totals
    </button>

    <h2>Export a copy</h2>
    <p>Spreadsheets of the semester so far. Nothing on the site changes.</p>
    {#if copy}
      {#key copy}
        <ExportFiles snapshot={copy} />
      {/key}
    {/if}
    <button class="primary-button" disabled={busy} on:click={handleCopy}>
      {copy ? "Refresh the files" : "Prepare the files"}
    </button>
  {/if}

  <h2>End {settings.semester || "the semester"}</h2>
  {#if !final}
    {#if !settings.claimsOpen}
      <p>
        <strong>Claims are paused.</strong> If you aren't ending the semester, tick "Accept claims"
        in Settings to open them again.
      </p>
    {/if}
    <p>
      Use this after the initiation ceremony. It pauses claims, gives you every record to keep, and
      then deletes the semester from the site. Initiates lose access.
    </p>
    <button class="primary-button" disabled={busy} on:click={handleStart}>
      Start ending the semester
    </button>
  {:else}
    <p>
      Claims are paused. Nothing has been deleted yet, and you can still cancel. The files contain
      names, emails, points and private results, so keep them in the board's Drive and don't share
      them publicly.
    </p>
    <h3>1. Download all four files</h3>
    <!-- Starts over if the files had to be made again -->
    {#key final}
      <ExportFiles snapshot={final} bind:allDownloaded />
    {/key}

    <h3>2. Check them</h3>
    <label class="checkbox">
      <input type="checkbox" bind:checked={saved} />
      I opened all four files, and they're saved in the board's Drive
    </label>

    <h3>3. Delete the semester</h3>
    <p>
      This permanently deletes {final.roster.length}
      {final.roster.length === 1 ? "person" : "people"}, {final.claims.length} claims and {final
        .events.length} events and tasks. It can't be undone.
    </p>
    <label for="semester-name">Type <strong>{nameToType}</strong> to confirm</label>
    <input id="semester-name" autocomplete="off" bind:value={typedName} />
    <div class="actions">
      <button class="primary-button" disabled={busy || !canDelete} on:click={handleDelete}>
        {busy ? "Please wait..." : deleting ? "Delete the rest" : "Delete the semester"}
      </button>
      {#if !deleting}
        <button class="link-button" disabled={busy} on:click={handleCancel}>Cancel</button>
      {/if}
    </div>
    {#if failed && !message}
      <p class="error" role="alert">
        {#if deleting}
          Some data couldn't be deleted. Check your connection, then choose "Delete the rest".
        {:else}
          Nothing was deleted, because something changed after the files were made or the connection
          failed. Please download and check the new files, then try again.
        {/if}
      </p>
    {/if}
  {/if}
{/if}
{#if message}
  <p class:error={failed} class="saved" role="status">{message}</p>
{/if}

<style>
  h3 {
    font-size: 18px;
    margin: 25px 0 10px;
  }
</style>
