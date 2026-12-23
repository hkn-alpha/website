<script lang="ts">
  import "./initiation.css";
  import Footer from "../Footer.svelte";
  import Nav from "../Nav.svelte";

  export let title: string;
  /** For pages with large tables */
  export let wide = false;
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="initiation">
  <Nav />
  <div class="content" class:wide>
    <slot />
  </div>
  <Footer />
</div>
