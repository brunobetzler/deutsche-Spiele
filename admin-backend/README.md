# Owner editing and publishing

The public site remains on GitHub Pages. A small Node service on Render provides the owner login and publishing endpoints. It has one server-only dependency, `sanitize-html`; no framework or database is required.

## What is stored where

- **Publish** commits shared edits to the HTML page in the GitHub repository. Everyone receives these edits after the normal Pages deployment.
- Shared edits are embedded as inert JSON in the page. The loader applies them before the tables and speaking cards are built. Existing lesson data and generated source are retained, so the existing builders do not discard published changes.
- **Save draft** stays in that browser. It does not publish. If Publish detects an expired login, it saves the current draft automatically and offers Sign in again; the owner returns to the same page and editor after login.
- Existing browser drafts are never deleted by this upgrade. On the public site, **Export saved drafts** can recover them; import that JSON on the authenticated admin site, review the changes, then Publish.
- Unmatched old edits block publishing instead of silently being discarded. Keep the exported backup so those edits can be reviewed and transferred to the updated lesson.
- Owner sessions last up to eight hours, bounded by the GitHub token expiry. Sessions and OAuth state are in memory and expire. A Render restart signs the owner out; published content remains in GitHub. No GitHub token is returned to the browser or placed in the repository.

## Deploy the service

Use the root `render.yaml`, or create a Render **Web Service** connected to this repository:

| Setting | Value |
| --- | --- |
| Instance | **Free** |
| Root directory | `admin-backend` |
| Runtime | Node 24 |
| Build | `npm ci --ignore-scripts` |
| Start | `node server.mjs` |
| Health check | `/healthz` |
| Automatic deploys | Off |

The service can start before GitHub credentials are added. `/healthz` reports `configured: false` and sign-in remains disabled until setup is complete.

Do not add a payment method or upgrade a plan as part of this setup. Free services can sleep and have usage limits; check the workspace's existing billing settings before enabling the service.

## Register the GitHub App

In the **repository owner's** GitHub account, open Settings → Developer settings → GitHub Apps → New GitHub App.

1. Use a unique name such as `Deutsche Spiele Admin`.
2. Homepage URL: the new Render service's HTTPS URL.
3. Callback URL: that same URL followed by `/auth/callback`.
4. Disable webhooks and device flow. Keep user access tokens expiring.
5. Repository permissions: **Contents → Read and write**. Metadata read access is implicit. No workflow or administration permission is needed.
6. Limit installation to this account, then install the app on **only `deutsche-Spiele`**.
7. Generate a client secret. Add the **Client ID** and **client secret** directly in Render's secret environment variables as `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Do not paste secrets into chat or commit them.
8. Restart/deploy the Render service. `configured` should now be `true`.

`PUBLIC_ORIGIN` normally uses Render's automatically supplied `RENDER_EXTERNAL_URL`. Set `PUBLIC_ORIGIN` explicitly only if using a custom HTTPS admin domain, and update the GitHub callback URL to match exactly.

## Use it

Visit the Render service URL; it opens a view of the study website under the admin domain. Choose **Sign in with GitHub**. Only the configured repository's individual owner can become an editor.

Open a lesson → Edit → change the content → **Publish**. The result links to the GitHub commit. Allow the existing GitHub Pages deployment to complete before checking the public site. **Sign out** invalidates the session.

GitHub and Render login or authorization must be completed by the owner. Creating the GitHub App and granting repository write access requires their explicit review. Signing in as another GitHub user does not grant publishing rights.

## Verification and maintenance

```sh
node scripts/build-admin-pages.cjs
npm --prefix admin-backend ci --ignore-scripts
npm --prefix admin-backend test
node tests/study-editor-auth.test.cjs
node tests/study-editor-proxies.test.cjs
node tests/study-editor.test.cjs
```

Regenerate `pages.json` when adding or removing an editable content page. The server can write only those approved HTML paths, re-checks repository ownership on every write, sanitizes HTML, requires same-origin POST requests and a session CSRF value, and refuses stale published revisions. GitHub's blob SHA additionally prevents overwriting a concurrent repository update.

Shared edits can become stale when the underlying lesson wording changes. Preserve backups and reconcile those changes deliberately instead of deleting them. To undo a published version, revert its commit in GitHub; the page's source and history remain available there.

Official references: [GitHub App user access tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app), [repository contents API](https://docs.github.com/en/rest/repos/contents), [Render web services](https://render.com/docs/web-services), [Render Free limits](https://render.com/docs/free).
