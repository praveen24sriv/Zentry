# Zentry

[Open Zentry](https://zentry-praveen.appwrite.network/) · [Read the sample post](https://zentry-praveen.appwrite.network/post/the-world-literally-runs-on-trust) · [Deployments](https://github.com/praveen24sriv/Zentry/deployments)

Zentry is a blogging platform for reading public stories, writing private drafts and publishing illustrated posts. The React frontend and the Appwrite backend run on the same Appwrite project.

![Zentry homepage with the illustrated landscape and Testing story](docs/home.jpg)

## Reading and writing

- Browse the newest published stories or search titles without signing in.
- Create an account, then open **Write** to add a title, URL slug, rich text and a cover image.
- Choose **Private draft** to save a work in progress. Saving opens **Library → Drafts**. Drafts can be saved without a cover and reopen in the editor. All and My stories show only published posts.
- Use the bookmark icon beside the author at the end of a published story to bookmark it under **Library → Saved**. Bookmarks use Appwrite account preferences.
- Confirm your email from the editor and select **Published** to share the story. Edit the title or body later without changing its URL.
- Use the initial in the upper-right corner to check the signed-in name or log out. As the reader scrolls, the sticky header collapses the Zentry wordmark to a single Z.

- Hearts and bookmarks update immediately. Tapping again reverses the action. After 800 ms of inactivity the client sends changed selections for the article together. Canceled taps make no write. Navigation attempts an early flush. Pending choices can be retried in the same tab.
- One private row per account, story version and action prevents duplicate likes even on concurrent requests. Rows store a hashed key and a story reference without names. Existing private bookmarks remain in Saved and public save counts start at rollout.

## Screenshots

| Reading a published story | Signed-in mobile home |
| --- | --- |
| <img src="docs/story.jpg" alt="Testing post with its pixel-art cover and story text" width="680"> | <img src="docs/mobile.jpg" alt="Mobile homepage with the account initial, Library and Write controls" width="200"> |

| Dark mode | Mobile dark mode |
| --- | --- |
| <img src="docs/dark-home.jpg" alt="Dark mode with the Testing story" width="680"> | <img src="docs/dark-mobile.jpg" alt="Signed-in mobile homepage in dark mode" width="200"> |

## Performance and themes

- Each page load starts in light mode. Switch to dark mode from the header while browsing.
- Home and Library render nine stories per page. A tenth row controls **Load more**. The cursor follows the last displayed story. Lists request only the ID, creation date, title, status and cover ID. Articles load separately.
- Title searches wait 300 ms before querying Appwrite. Filters run on the database. Loading placeholders reserve space while requests complete.
- An in-memory cache holds up to 24 result pages for 30 seconds and shares identical in-flight requests. Local saves, deletes and logout clear it. Returning readers may see a stale card briefly after another author changes a post.
- New covers accept JPEG, PNG and WebP up to 5 MiB and 25 megapixels. The browser generates WebP versions with maximum edges of 1600 and 560 pixels. Feed cards lazy-load thumbnails. Older uploads keep their original URL. Both new files follow the story visibility and deletion lifecycle.

## Publishing and abuse controls

The editor checks email verification before publishing, allows private drafts and checks for ten existing stories created within the past 24 hours. It also spaces new stories by 30 seconds in the current browser. Signup uses a honeypot and a simple arithmetic prompt for fast submissions or repeated errors.

These checks run in the client. They are bypassable by direct API calls and do not replace server-side quotas, enforced verification, CAPTCHA or private moderation. Appwrite row and file permissions remain the access boundary. Add the deployed hostname as a web platform and allow the **/verify** callback.

## Export and backup

The account menu offers **Export my stories** as JSON. This includes text, metadata and image IDs, not image binaries.

For an operator backup, run [backup.mjs](ZENTRY/scripts/backup.mjs) from a trusted host using Node 22.12+ and installed dependencies. Supply a read-only Appwrite key with document and file list/read access in `APPWRITE_BACKUP_KEY` and an absolute private directory outside the repo in `ZENTRY_BACKUP_DIR`. Never prefix that key with VITE or commit it. The script targets this production project and saves a timestamped manifest and files. It excludes Auth accounts. Incomplete runs end in `.partial`.

[Weekly cron example](ZENTRY/scripts/weekly.cron) runs Sundays at 03:00 host time after you configure paths and install it. Scheduling is **not enabled by default**. Protect the environment file and backup destination, set retention and test recovery. Each full download consumes bandwidth.

## Architecture

| Layer | Implementation |
| --- | --- |
| Interface | React 19, Vite, Tailwind CSS, Newsreader, DM Sans and Lucide |
| Routing and state | React Router, Redux Toolkit and React Hook Form |
| Editing | Quill 2, loaded on demand when the editor opens |
| Rendering | DOMPurify sanitizes stored HTML before html-react-parser renders it |
| Backend | Appwrite Auth, Databases and Storage |
| Hosting | Appwrite Sites with an index.html fallback for client-side routes |

**Quill replaced TinyMCE.** The editor ships with the app and needs no separate cloud editor key. The production build loads the editor JavaScript and styles separately from the reader interface.

### Access model

Guests can read published posts. Signed-in users can create posts and upload images. The application assigns read permission to the author for drafts and to everyone for published stories. Update and delete permissions are assigned to the author. Appwrite enforces access on each row and file. Hiding the edit controls is only a UI convenience.

## Run locally

Use Node.js 22.12+ and npm. Application files live in the uppercase `ZENTRY/` directory.

```sh
git clone https://github.com/praveen24sriv/Zentry.git
cd Zentry/ZENTRY
npm ci
npm run dev
```

Set up a separate development project before testing writes. The client configuration in [conf.js](ZENTRY/src/conf/conf.js) falls back to the public production identifiers when variables are missing.

### Appwrite configuration

1. Register the development hostname as a web platform and enable email/password authentication.
2. Create a posts table with text fields `title`, `featuredImage`, `status`, `userID` and a medium-text field `content`. The row ID is the story slug. Status values are `active` and `inactive`.
3. Create a storage bucket for cover images. Enable row security on the table and file security on the bucket. Grant signed-in users **Create** only at the table and bucket level. Avoid global read permissions so drafts stay private.
4. Create a Responses table with required text `thread`, row security on and no client access. Set the database and table IDs in `counters/src/main.js`. Deploy `counters/` as a Node.js 22 Appwrite function with entrypoint `src/main.js`, public execution for totals and only `rows.read` and `rows.write` scopes. Keep the dynamic key server-side. The function validates the session JWT for writes and only processes published stories. Run `node counters/test.mjs` for mocked concurrency and access tests.
5. Create `ZENTRY/.env.local` with the public identifiers below. Never put an Appwrite server key in a Vite variable.

```dotenv
VITE_APPWRITE_ENDPOINT=https://<region>.cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=
VITE_APPWRITE_DATABASE_ID=
VITE_APPWRITE_COLLECTION_ID=
VITE_COUNTERS_FUNCTION=
VITE_APPWRITE_BUCKET_ID=
```

## Build and deploy

From `ZENTRY/`, run `npm run build` and then `npm run preview` to inspect the production build. The output directory is `dist/`.

The live site uses manual Appwrite Sites deployments. For the existing prebuilt upload configuration, archive the contents of `dist/` with `tar -czf ../zentry.tar.gz -C dist index.html assets`. Upload the archive under **Sites → Zentry → Deployments**. Keep the fallback file set to `index.html`. A GitHub push alone does not publish the site. After activation, compare the live index with the local build, then commit the SHA-256 of dist/index.html in [.github/appwrite-index.sha256](.github/appwrite-index.sha256). The [release workflow](.github/workflows/appwrite-release.yml) verifies the served HTML and records the production URL in GitHub Deployments.

## Verification

Use separate author and guest browser sessions. Save a draft with a cover, check that its direct link is private, publish it and confirm the guest can read the updated text and image. Return it to draft status and check that guest access is revoked. Delete only the test post and confirm its cover is removed.

## License

[MIT](LICENSE) · [Praveen Raj Srivastav](https://github.com/praveen24sriv)
