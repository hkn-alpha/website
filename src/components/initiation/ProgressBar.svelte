<script lang="ts">
  export let label: string;
  export let earned: number;
  export let required: number;
  export let note = "";

  $: percent = required > 0 ? Math.min(100, Math.max(0, (earned / required) * 100)) : 100;
  $: done = earned >= required;
</script>

<div class="progress">
  <div class="text">
    <span>{label}{#if note}<span class="muted">&nbsp;{note}</span>{/if}</span>
    <span>{earned} of {required}{done ? " ✓" : ""}</span>
  </div>
  <div
    class="track"
    role="progressbar"
    aria-label={`${label} points`}
    aria-valuemin={0}
    aria-valuemax={required}
    aria-valuenow={Math.min(required, Math.max(0, earned))}
    aria-valuetext={`${earned} of ${required}`}
  >
    <div class="fill" class:done style={`width: ${percent}%`} />
  </div>
</div>

<style>
  .progress {
    margin-bottom: 18px;
  }

  .text {
    display: flex;
    justify-content: space-between;
    font-size: 18px;
    margin-bottom: 6px;
  }

  .track {
    background-color: #2f3e59;
    border-radius: 7px;
    height: 14px;
    overflow: hidden;
  }

  .fill {
    background-color: #e84a27;
    height: 100%;
    transition: width 0.4s;
  }

  .fill.done {
    background-color: #b8e0c2;
  }
</style>
