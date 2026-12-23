<script lang="ts">
  import { Link, navigate } from "svelte-routing";
  import AccountForm from "../components/initiation/AccountForm.svelte";
  import ChoosePassword from "../components/initiation/ChoosePassword.svelte";
  import InitiateHome from "../components/initiation/InitiateHome.svelte";
  import Layout from "../components/initiation/Layout.svelte";
  import { refreshSession, session, signOut } from "../lib/initiation/session";

  // The emailed link opens this page as /initiates?mode=resetPassword&oobCode=...
  const params = new URLSearchParams(window.location.search);
  let passwordCode = params.get("mode") === "resetPassword" ? params.get("oobCode") : null;

  function leavePasswordLink() {
    passwordCode = null;
    navigate("/initiates", { replace: true });
  }
</script>

<Layout title="HKN Initiates">
  {#if passwordCode}
    <ChoosePassword code={passwordCode} onDone={leavePasswordLink} />
  {:else if $session.status === "loading"}
    <p role="status">Loading...</p>
  {:else if $session.status === "signedOut"}
    <AccountForm />
  {:else}
    {#if $session.status === "error"}
      <h1>Something Went Wrong</h1>
      <p role="alert">We couldn't load your account. Please check your connection.</p>
      <button class="primary-button" on:click={refreshSession}>Try again</button>
    {:else if $session.status === "unverified"}
      <h1>Verify Your Email</h1>
      <p>
        We haven't confirmed that <strong>{$session.email}</strong> is yours yet. Sign out,
        then choose "Create your account" to get a new link.
      </p>
    {:else if $session.status === "notOnRoster"}
      <h1>You're Not on the Roster</h1>
      <p>
        You're signed in as <strong>{$session.email}</strong>, but that email isn't on this
        semester's initiate roster. If you're a current initiate, please ask the HKN board
        to add it.
      </p>
      <button class="primary-button" on:click={refreshSession}>Check again</button>
    {:else if $session.status === "admin"}
      <h1>HKN Admin</h1>
      <p>You're signed in as the admin. Go to the <Link to="/admin">admin page</Link>.</p>
    {:else}
      <InitiateHome email={$session.email} initiateId={$session.initiate.initiateId} />
    {/if}
    <div class="form-links">
      <button class="link-button" on:click={signOut}>Sign out</button>
    </div>
  {/if}
</Layout>
