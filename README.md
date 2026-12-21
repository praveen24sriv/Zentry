# Zentry

[Open Zentry](https://zentry-praveen.appwrite.network/) · [Read the sample post](https://zentry-praveen.appwrite.network/post/testing) · [Deployments](https://github.com/praveen24sriv/Zentry/deployments)

Zentry is a blogging platform for reading public stories, writing private drafts and publishing illustrated posts. The React frontend and the Appwrite backend run on the same Appwrite project.

![Zentry homepage with the illustrated landscape and Testing story](docs/home.jpg)

## Reading and writing

- Browse the newest published stories or search titles without signing in.
- Create an account, then open **Write** to add a title, URL slug, rich text and a cover image.
- Choose **Private draft** to save a work in progress. Find it again under **Library → Drafts**.
- Select **Published** to share the story. Edit the title or body later without changing its URL.
- Use the initial in the upper-right corner to check the signed-in name or log out. As the reader scrolls, the sticky header collapses the Zentry wordmark to a single Z.

## Screenshots

| Reading a published story | Signed-in mobile home |
| --- | --- |
| <img src="docs/story.jpg" alt="Testing post with its pixel-art cover and story text" width="680"> | <img src="docs/mobile.jpg" alt="Mobile homepage with the account initial, Library and Write controls" width="200"> |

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
4. Create `ZENTRY/.env.local` with the public identifiers below. Never put an Appwrite server key in a Vite variable.

```dotenv
VITE_APPWRITE_ENDPOINT=https://<region>.cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=
VITE_APPWRITE_DATABASE_ID=
VITE_APPWRITE_COLLECTION_ID=
VITE_APPWRITE_BUCKET_ID=
```

## Build and deploy

From `ZENTRY/`, run `npm run build` and then `npm run preview` to inspect the production build. The output directory is `dist/`.

The live site uses manual Appwrite Sites deployments. For the existing prebuilt upload configuration, archive the contents of `dist/` with `tar -czf ../zentry.tar.gz -C dist index.html assets`. Upload the archive under **Sites → Zentry → Deployments**. Keep the fallback file set to `index.html`. A GitHub push alone does not publish the site.

## Verification

Use separate author and guest browser sessions. Save a draft with a cover, check that its direct link is private, publish it and confirm the guest can read the updated text and image. Return it to draft status and check that guest access is revoked. Delete only the test post and confirm its cover is removed.

## License

[MIT](LICENSE) · [Praveen Raj Srivastav](https://github.com/praveen24sriv)
