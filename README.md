# HKN Website

This repository hosts all content for the HKN Alpha Chapter website.

## Prerequisites and IDE Setup

To work on the HKN website, you should install Node. It is recommended to install Node with [NVM](https://github.com/nvm-sh/nvm). We recommend editing with [VS Code](https://code.visualstudio.com/) and the [Svelte](https://marketplace.visualstudio.com/items?itemName=svelte.svelte-vscode) extension, however anything that can edit Markdown, JSON, and JavaScript will work fine.

## Making Changes

**First time setup:**

1. Make sure you have a GitHub account and have configured the `git` cli.
2. Find what folder you want your local copy of the HKN website to live in, and in your terminal `cd` to this folder.
3. Run `git clone git@github.com:hkn-alpha/website`. You'll see a new folder called `website`.
4. `cd` into the `website` folder in your terminal.
5. Run `npm install`.

**To make your changes:**

1. Run `git checkout master; git pull`. This will update your local copy to have the most current version of the HKN website.
2. Run `git checkout -b <your name>/<branch-name>`, where `branch-name` describes what changes you're going to make. For example, if Ryan wants to update the list of leaders, he would run `git checkout -b ryan/update-leaders`.
3. Run `npm run dev`. This will open a local preview of your website at `http://localhost:5173`
4. Make changes locally. Whenever you save a file, the changes will be automatically applied to your local copy of the website.
5. When you're done, make a commit by running `git commit -m "description of what you did"`. You can create as many commits as you want: they're nice checkpoints.

**Now, to request review of your changes by an HKN lead:**

1. Run `git push origin <your name>/<branch-name>` matching what you did in step 2 above.
2. Open `https://github.com/hkn-alpha/website`. You'll see a popup prompting you to open a Pull Request. In the PR UI, set a title and description that describe what you did in more detail. Optionally, include screenshots if you think they would be helpful.
3. That's it! An HKN leader will review your change. Once they "merge" your PR (add your code to master copy), the website will automatically update. Your reviewer may ask you to make changes first. Follow the steps below to do that.

**Making changes to your PR:**

1. First make sure you are on the correct branch by running `git checkout <your name>/<branch name>` where `<your name>/<branch name>` corresond to the PR you want to edit.
2. Make your changes, and commit them like you normally would
3. Run `git push origin <your name>/<branch name>`. The PR will automatically update.

### PR Auto-approval

PRs which modify files listed in `approved_files.txt` are approved automatically without review. PRs must still be merged by an HKN website team member, but review is not required.

## Where is it?

Want to edit something you see on the website? Below is a (hopefully-updated) mapping of where you can find things. All files referenced are in the `src/content` folder.

1. Navigation links and socials links: `outside_links.ts`
2. Homepage header text: `Home/hero_text.md`
3. First blue section on homepage: `Home/main1.md`
4. List of leadership people: `Home/leadership.json`
5. Text above list of leaders: `Home/leadership_text.md`
6. Second blue section on homepage: `Home/main2.md`
7. Link to HKN nationals: `national_link.json`
8. Scheduled review sessions: `StudentServices/review_sessions.ts`
9. List of tutors: `StudentServices/tutors.ts`
10. Description of student services (below "Student Services" heading): `StudentServices/description.md`
11. Description of tutoring: `StudentServices/tutoring.md`
12. Where tutoring requests are sent: see "Tutoring Request Form" below

If the process to edit one of these files is non-obvious, you can find documentation in the file itself, and/or in the sections below.

### Uploading Images/Media

Images should be placed in the `public` folder with a descriptive name. You can reference images from that folder in Markdown like this:

```
![description of image](/image_name.jpg)
```

_Note that you do not need the `/public` prefix in Markdown._

Some dos:

- Use a descriptive name
- Compress images first (use [Squoosh](https://squoosh.app)). Use MozJPG and only drag the quality slider, and if absolutely necessary open Advanced and increase smoothing (but don't smooth too much!)

Some dont's:

- Delete images that are still in use (use Ctrl + F to find uses of a filename)
- Delete `logo.svg`, ever
- Delete anything that starts with `favicon` or is not an image file.

## Tutoring Request Form

The "Request a Tutor" form on the Student Services page posts to a Cloudflare Worker (`worker/`), which forwards the request to Discord. The Discord webhook URL lives only in a Worker secret, so it is never in this repo and never in the JavaScript we ship to visitors. Putting the webhook back into the site, even encrypted or injected from a GitHub secret at build time, would make it scrapable again: anything the browser can decrypt or read, a bot can too.

The Worker rebuilds the Discord message itself, so a caller cannot choose the username, the message content, or mentions. It only accepts `@illinois.edu` addresses and requests from our own origins.

**Deploying the Worker** (needed only when `worker/src/index.js` changes):

1. `cd worker`
2. `npx wrangler login` (once per machine, free Cloudflare account)
3. `npx wrangler deploy`

Wrangler prints a `*.workers.dev` URL. Put it in `WORKER_URL` in `src/content/StudentServices/tutoringRequest.ts`. That URL is public and fine to commit.

**Setting the webhook** (once, and again whenever the webhook is rotated):

```
npx wrangler secret put DISCORD_WEBHOOK_URL
```

Paste the webhook when prompted. It is stored on Cloudflare and survives later deploys. Never put it in `wrangler.toml`, a GitHub secret, a commit, or a PR. If a webhook is ever leaked, delete it in Discord and create a new one: deleting it is what actually stops the spam, since the old URL stays in git history forever.

**Testing locally:** create `worker/.dev.vars` (gitignored) containing `DISCORD_WEBHOOK_URL="..."`, then run `npx wrangler dev` in `worker/` alongside `npm run dev`. In dev the form posts to `http://127.0.0.1:8787` automatically.

## Initiate Accounts (in progress)

Board members who run the admin page should read the [Admin Setup Manual](docs/admin-manual.pdf). Its source and update instructions are in `docs/admin-manual/manual.html`.

Initiate accounts and point tracking use Firebase Authentication and Cloud Firestore. In development the site uses local emulators with made-up data, never the real project. You need Java 11 or newer.

1. `npm run emulators` starts them (leave it running). The first run downloads the emulators.
2. `npm run seed`, in a second terminal, resets them and fills them with test accounts, which it lists.
3. `npm run dev` starts the site as usual.

No real emails are sent. After signing up or resetting a password on the local site, run `npm run emails` to get the link that would have been emailed.

You can browse the test data at `http://127.0.0.1:4000`. It disappears when you stop the emulators.

Who can read and change what is decided in `firestore.rules`. After editing it, run `npm run test:rules`. It starts its own emulator, so stop `npm run emulators` first.

Merging doesn't put new rules on the live site. Someone with access to the Firebase project does that with `npx firebase deploy --only firestore:rules`. If a change needs new rules, do this before merging it.

This repo is public: never commit real names, emails, event codes or passwords, even for testing.

### Removing old sign-in accounts

Ending a semester on the admin page deletes everyone's data and access, but not their sign-in accounts (an email and a password). These can't open anything, so removing them is optional. It takes someone with access to the Firebase project: in the Firebase console, open Authentication > Users and delete them. **Keep the admin account.**

## Adding a New Page

You shouldn't have to do this too often after the initial creation of the website: it's far better to add a section to an existing page, since it reduces the maintenance burden. You should also consider how often your new page would need to be updated: if it needs frequent updating, will that updating _really_ happen?
If your answer is yes (a miracle!) follow these steps:

1. Create the content you want in a markdown file at `src/content/NameOfPage/content.md`
2. Create a file called `NameOfPage.svelte` in `src/pages`, and paste in the following as a starter:

```
<script>
import Content from "../content/NameOfPage/content.md";
import Footer from "../components/Footer";
import Nav from "../components/Nav";
</script>

<div class="container">
    <div class="footer-push>
        <Nav/>
        <div class="container">
            <Content/>
        </div>
    </div>
    <Footer/>
</div>

<style>
    .container {
        max-width: 746px;
        padding-left: 23px;
        padding-right: 23px;
        margin-left: auto;
        margin-right: auto;
        background-color: #0f2040;
    }

    .footer-push {
        min-height: calc(100vh - 70px);
    }
</style>
```

3. Add the URL to the page in `App.svelte` following what's already there.
4. If you want your page to appear on the navigation bar, open `components/Nav.svelte` and update the links there following the existing links for home and student services.
5. Copy-paste the search engine optimization snippet from Home/Student Services and update it for your page.

### Adding a Calendar to a Page

1. At the top of your markdown, add

```
<script>
    import events from "./path-to-calendar"
    import Events from "../Events.svelte"
</script>
```

2. Copy-paste the following where you want to insert the calendar:

```
<Events events={events}/>
```

That's it! If you want, you can set the `cutoffCount` and `cutoffDays` parameter to configure
how many upcoming events the calendar will show:

```
<Events maxCount={10} cutoff={5} cutoffDays={14} events={events}>
```

The above will show the 5 closest events, _or_ the up to 10 next events in the next 14 days, whichever is greater. _The values above are the default values._

## Search Engine Optimization

You _really_ shouldn't have to do this if I did my job properly. But if you want to change the snippet of text that Google shows below each page on our website, you can do it by finding the `.svelte` file for the page you want to change and finding and editing the `meta` value inside of `svelte:head` (these strings appear only once, use Ctrl/Cmd + F to get to the right place).
