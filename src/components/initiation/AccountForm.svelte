<script lang="ts">
  import { isIllinoisEmail } from "../../lib/initiation/email";
  import { describeError, sendPasswordLink, signIn } from "../../lib/initiation/session";

  type Mode = "signIn" | "signUp" | "reset";

  /** Off on the admin page, where initiates' instructions would be confusing */
  export let forInitiates = true;

  let mode: Mode = "signIn";

  const text = {
    signIn: { heading: "Sign In", button: "Sign in" },
    signUp: { heading: "Create Your Account", button: "Email me a link" },
    reset: { heading: "Reset Your Password", button: "Email me a link" },
  };

  let email = "";
  let password = "";
  let busy = false;
  let linkSent = false;
  let errorMessage = "";

  function switchTo(next: Mode) {
    mode = next;
    password = "";
    linkSent = false;
    errorMessage = "";
  }

  async function handleSubmit() {
    errorMessage = "";
    if (mode === "signUp" && !isIllinoisEmail(email)) {
      errorMessage = "Please use your Illinois email (ending in @illinois.edu).";
      return;
    }

    busy = true;
    try {
      if (mode === "signIn") {
        await signIn(email, password);
      } else {
        await sendPasswordLink(email);
        linkSent = true;
      }
    } catch (e) {
      errorMessage = describeError(e);
    } finally {
      busy = false;
    }
  }
</script>

<h1>{linkSent ? "Check Your Inbox" : text[mode].heading}</h1>

{#if linkSent}
  <p role="status">
    We sent a link to <strong>{email.trim()}</strong>. Open it to choose your HKN
    password, then come back here to sign in.
  </p>
  <!-- Firebase's own email is used for both, and it only mentions resetting -->
  {#if mode === "signUp"}
    <p>The email says "reset your password", even though your account is new.</p>
  {/if}
  <p>
    <strong>Can't find it?</strong> Check your spam or junk folder first.
    {#if isIllinoisEmail(email)}
      Illinois also holds some emails in a
      <a href="https://go.illinois.edu/spamdigest" target="_blank" rel="noreferrer">
        separate quarantine</a
      >.
    {/if}
  </p>
  <div class="form-links">
    <button class="link-button" on:click={() => switchTo(mode)}>
      Use a different email or send it again
    </button>
    <button class="link-button" on:click={() => switchTo("signIn")}>Back to sign in</button>
  </div>
{:else}
  {#if mode === "signUp"}
    <p>
      Accounts are for current HKN initiates. Enter the Illinois email that received your
      initiation invitation, and we'll send you a link to choose a password.
    </p>
    <p class="note">
      Your name and point total will be visible to other initiates on the leaderboard.
    </p>
  {:else if mode === "reset"}
    <p>Enter your email and we'll send you a link to choose a new password.</p>
  {/if}

  <form on:submit|preventDefault={handleSubmit}>
    <label for="account-email">{forInitiates ? "Illinois email" : "Admin email"}</label>
    <input
      id="account-email"
      type="email"
      autocomplete="username"
      spellcheck="false"
      required
      bind:value={email}
    />
    {#if mode === "signIn"}
      <label for="account-password">HKN password</label>
      <input
        id="account-password"
        type="password"
        autocomplete="current-password"
        required
        bind:value={password}
      />
      <p class="note">This is not your university (NetID) password.</p>
    {/if}
    <button class="primary-button" type="submit" disabled={busy}>
      {busy ? "Please wait..." : text[mode].button}
    </button>
    {#if errorMessage}
      <p class="error" role="alert">{errorMessage}</p>
    {/if}
  </form>

  <div class="form-links">
    {#if mode === "signIn"}
      {#if forInitiates}
        <button class="link-button" on:click={() => switchTo("signUp")}>
          First time here? Create your account
        </button>
      {/if}
      <button class="link-button" on:click={() => switchTo("reset")}>
        Forgot your password?
      </button>
    {:else}
      <button class="link-button" on:click={() => switchTo("signIn")}>Back to sign in</button>
    {/if}
  </div>
{/if}
