<script lang="ts">
  import { watchCollection, watchDocument } from "../../../lib/initiation/live";
  import type {
    Adjustment,
    Claim,
    EventCode,
    Initiate,
    LeaderboardEntry,
    PointEvent,
    Result,
    Settings,
  } from "../../../lib/initiation/types";
  import ClaimsTab from "./ClaimsTab.svelte";
  import EventsTab from "./EventsTab.svelte";
  import ProgressTab from "./ProgressTab.svelte";
  import RosterTab from "./RosterTab.svelte";
  import SemesterTab from "./SemesterTab.svelte";
  import SettingsTab from "./SettingsTab.svelte";

  const settings = watchDocument<Settings>("settings/current");
  const roster = watchCollection<Initiate>("initiates");
  const leaderboard = watchCollection<LeaderboardEntry>("leaderboard");
  const events = watchCollection<PointEvent>("events");
  const codes = watchCollection<EventCode>("eventCodes");

  const claims = watchCollection<Claim>("claims");
  const adjustments = watchCollection<Adjustment>("adjustments");
  const results = watchCollection<Result>("results");

  const tabs = [
    "Events and tasks",
    "Progress and dues",
    "Claims",
    "Roster",
    "Semester",
    "Settings",
  ] as const;
  let tab: typeof tabs[number] = "Events and tasks";
</script>

<h1>HKN Admin</h1>

{#if $settings === undefined || !$roster || !$leaderboard || !$events || !$codes || !$claims || !$adjustments || !$results}
  <p role="status">Loading...</p>
{:else if $settings === null}
  <p>Before anything else, please check these settings and save them.</p>
  <SettingsTab settings={null} />
{:else}
  <div class="tabs">
    {#each tabs as name}
      <button aria-pressed={tab === name} on:click={() => (tab = name)}>{name}</button>
    {/each}
  </div>

  {#if tab === "Events and tasks"}
    <EventsTab
      events={$events}
      codes={$codes}
      settings={$settings}
    />
  {:else if tab === "Progress and dues"}
    <ProgressTab
      settings={$settings}
      roster={$roster}
      events={$events}
      claims={$claims}
      adjustments={$adjustments}
      results={$results}
    />
  {:else if tab === "Claims"}
    <ClaimsTab
      roster={$roster}
      events={$events}
      claims={$claims}
      adjustments={$adjustments}
    />
  {:else if tab === "Roster"}
    <RosterTab roster={$roster} leaderboard={$leaderboard} />
  {:else if tab === "Semester"}
    <SemesterTab settings={$settings} />
  {:else}
    <SettingsTab settings={$settings} />
  {/if}
{/if}
