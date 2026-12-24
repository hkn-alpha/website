<script lang="ts">
  import { watchCollection, watchDocument, watchEntriesOf } from "../../lib/initiation/live";
  import {
    checklistFor,
    describeNeeds,
    pointsNeeded,
    standingOf,
    sumPoints,
  } from "../../lib/initiation/points";
  import type {
    Adjustment,
    Claim,
    Initiate,
    LeaderboardEntry,
    PointEvent,
    Settings,
  } from "../../lib/initiation/types";
  import Checklist from "./Checklist.svelte";
  import ClaimForm from "./ClaimForm.svelte";
  import DuesNotice from "./DuesNotice.svelte";
  import History from "./History.svelte";
  import Leaderboard from "./Leaderboard.svelte";
  import ProgressBar from "./ProgressBar.svelte";

  export let email: string;
  export let initiateId: string;

  const me = watchDocument<Initiate>(`initiates/${email}`);
  const settings = watchDocument<Settings>("settings/current");
  const events = watchCollection<PointEvent>("events");
  const leaderboard = watchCollection<LeaderboardEntry>("leaderboard");
  const claims = watchEntriesOf<Claim>("claims", initiateId);
  const adjustments = watchEntriesOf<Adjustment>("adjustments", initiateId);

  $: totals = sumPoints(
    $claims ?? [],
    $adjustments ?? [],
    Object.fromEntries(($events ?? []).map((event) => [event.id, event]))
  );
  $: required = $me && $settings ? $settings.requirements[$me.level] : undefined;
  $: checklist = $me && $settings ? checklistFor($me, $settings.mandatory) : [];
</script>

{#if $settings === null}
  <h1>Not Ready Yet</h1>
  <p>The HKN board is still setting up this semester. Please check back soon.</p>
{:else if !$me || !$settings || !required || !$events || !$leaderboard || !$claims || !$adjustments}
  <p role="status">Loading...</p>
{:else}
  {@const needs = pointsNeeded(totals, required)}
  {@const standing = standingOf(needs, checklist, $me.duesPaid)}
  <h1>Welcome, {$me.name}!</h1>

  {#if standing.finished}
    <p>You've finished everything. Welcome to HKN!</p>
  {:else if standing.ready}
    <!-- Doesn't say they're ready: that can also depend on a result only the admin sees -->
    <p>
      You've done everything on your list before the ceremony. The board will confirm who is
      ready for initiation.
    </p>
  {/if}
  <DuesNotice
    paid={$me.duesPaid}
    deadline={$settings.duesDeadline ?? null}
    amount={$settings.duesAmount ?? null}
  />

  <h2>Your points</h2>
  <ProgressBar label="Social" earned={totals.social} required={required.social} />
  <ProgressBar label="Service" earned={totals.service} required={required.service} />
  <ProgressBar
    label="Total"
    note={totals.flex > 0 ? `(includes ${totals.flex} flex)` : ""}
    earned={totals.total}
    required={required.total}
  />
  <p>{describeNeeds(needs)}</p>

  <ClaimForm
    {email}
    me={$me}
    settings={$settings}
    events={$events}
    claims={$claims}
  />
  <Checklist items={checklist} events={$events} />
  <History claims={$claims} adjustments={$adjustments} events={$events} />
  <Leaderboard entries={$leaderboard} myId={initiateId} />
{/if}
