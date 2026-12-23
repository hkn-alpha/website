<script lang="ts">
  import { exportFiles } from "../../../lib/initiation/export";
  import type { ExportFile, Snapshot } from "../../../lib/initiation/export";

  export let snapshot: Snapshot;
  /** True once every file has been downloaded */
  export let allDownloaded = false;

  let downloaded: Record<string, boolean> = {};

  $: files = exportFiles(snapshot);
  $: allDownloaded = files.every((file) => downloaded[file.fileName]);

  // One button per file, because browsers can silently block several downloads at once
  function download({ fileName, csv }: ExportFile) {
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    downloaded = { ...downloaded, [fileName]: true };
  }
</script>

<ul>
  {#each files as file (file.fileName)}
    <li>
      <button class="link-button" on:click={() => download(file)}>
        Download {file.title.toLowerCase()}
      </button>
      {#if downloaded[file.fileName]}<span class="muted">✓ Downloaded</span>{/if}
    </li>
  {/each}
</ul>

<style>
  ul {
    list-style: none;
    margin: 0 0 20px;
    padding: 0;
  }

  li {
    margin-bottom: 12px;
  }
</style>
