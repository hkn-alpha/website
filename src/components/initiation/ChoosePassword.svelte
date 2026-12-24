<script lang="ts">
  import {
    checkPasswordLink,
    choosePassword,
    describeError,
  } from "../../lib/initiation/session";

  /** The one-time code from the emailed link */
  export let code: string;
  /** Called when the person is signed in, or gives up on an expired link */
  export let onDone: () => void;

  // Keep these the same as the password policy in the Firebase console, under
  // Authentication > Settings, which is what enforces them
  const REQUIREMENTS =
    "at least 8 characters, with an uppercase letter, a lowercase letter and a number";
  const meetsRequirements = (value: string) =>
    value.length >= 8 && [/[A-Z]/, /[a-z]/, /[0-9]/].every((pattern) => pattern.test(value));

  let password = "";
  let confirmation = "";
  let busy = false;
  let errorMessage = "";

  const link = checkPasswordLink(code);

  async function handleSubmit(email: string) {
    errorMessage = "";
    if (!meetsRequirements(password)) {
      errorMessage = `Please use ${REQUIREMENTS}.`;
      return;
    }
    if (password !== confirmation) {
      errorMessage = "The two passwords don't match.";
      return;
    }

    busy = true;
    try {
      await choosePassword(code, email, password);
      onDone();
    } catch (e) {
      errorMessage = describeError(e);
    } finally {
      busy = false;
    }
  }
</script>

<h1>Choose Your HKN Password</h1>

{#await link}
  <p role="status">Checking your link...</p>
{:then email}
  <p>
    Please choose a new password just for this site.
    <strong>Don't reuse your university (NetID) password.</strong>
  </p>
  <form on:submit|preventDefault={() => handleSubmit(email)}>
    <label for="new-email">Email</label>
    <input id="new-email" type="email" autocomplete="username" readonly value={email} />
    <label for="new-password">New HKN password</label>
    <input
      id="new-password"
      type="password"
      autocomplete="new-password"
      required
      bind:value={password}
    />
    <p class="note">Use {REQUIREMENTS}.</p>
    <label for="confirm-password">Type it again</label>
    <input
      id="confirm-password"
      type="password"
      autocomplete="new-password"
      required
      bind:value={confirmation}
    />
    <button class="primary-button" type="submit" disabled={busy}>
      {busy ? "Please wait..." : "Save and sign in"}
    </button>
    {#if errorMessage}
      <p class="error" role="alert">{errorMessage}</p>
    {/if}
  </form>
{:catch e}
  <p class="error" role="alert">{describeError(e)}</p>
  <div class="form-links">
    <button class="link-button" on:click={onDone}>Go to sign in</button>
  </div>
{/await}
