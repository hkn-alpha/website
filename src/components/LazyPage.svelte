<script>
  // Loads a page only when it's visited, so the rest of the site stays small
  export let load;

  const page = load();
</script>

{#await page then module}
  <svelte:component this={module.default} />
{:catch}
  <p>We couldn't load this page. Please check your connection and refresh.</p>
{/await}
