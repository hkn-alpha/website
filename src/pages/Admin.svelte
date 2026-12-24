<script lang="ts">
  import { Link } from "svelte-routing";
  import AccountForm from "../components/initiation/AccountForm.svelte";
  import AdminTools from "../components/initiation/admin/AdminTools.svelte";
  import Layout from "../components/initiation/Layout.svelte";
  import { refreshSession, session, signOut } from "../lib/initiation/session";
</script>

<Layout title="HKN Admin" wide={$session.status === "admin"}>
  {#if $session.status === "loading"}
    <p role="status">Loading...</p>
  {:else if $session.status === "signedOut"}
    <AccountForm forInitiates={false} />
  {:else}
    {#if $session.status === "admin"}
      <AdminTools />
    {:else if $session.status === "error"}
      <h1>Something Went Wrong</h1>
      <p role="alert">We couldn't load your account. Please check your connection.</p>
      <button class="primary-button" on:click={refreshSession}>Try again</button>
    {:else if $session.status === "unverified"}
      <h1>Verify Your Email</h1>
      <p>
        We haven't confirmed that <strong>{$session.email}</strong> is yours yet. Sign out,
        then choose "Forgot your password?" and open the link we email you.
      </p>
    {:else}
      <h1>Admins Only</h1>
      <p>
        <strong>{$session.email}</strong> isn't an admin account. If you're an initiate, go to
        the <Link to="/initiates">initiates page</Link>.
      </p>
    {/if}
    <div class="form-links">
      <button class="link-button" on:click={signOut}>Sign out</button>
    </div>
  {/if}
</Layout>
