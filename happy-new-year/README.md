# New Year Wishes

New Year Wishes is a full-stack application for creating a personal New Year
tree and collecting sealed messages from friends. The project is split into a
Next.js frontend (`happy-new-year/`) and an Express/MongoDB API (`backend/`).

## Features

- Register and sign in with email and password; Google sign-in is available
  when OAuth credentials are configured.
- Verify email addresses before creating a tree.
- Create a tree with a public slug, display name, and greeting.
- Share a public tree page and let visitors send named or anonymous wishes.
- Keep wishes sealed until the configured reveal time. The public tree exposes
  the wish count and unlock status, not locked wish contents or sender details.
- Let the tree owner view messages after they unlock.
- Send verification and password-reset emails through the backend email queue.
- Render a fixed-camera Christmas tree experience inside React Three Fiber,
  with interactive 3D wish envelopes and a graceful WebGL fallback.

## Project layout

```text
backend/
  app.js                 Express API entry point
  config/                MongoDB connection
  controllers/           HTTP request handlers
  middleware/            Authentication and origin validation
  models/                Mongoose models
  routers/               Auth, tree, and message API routes
  services/              Auth, tree, message, email, and unlock logic
happy-new-year/
  app/                   Next.js App Router pages and API proxy routes
  app/__components/      React UI, tree experience, and 3D components
  app/__lib/             Server actions and backend API helpers
  public/                Static frontend assets
```

The two directories are separate npm projects. Install dependencies and run
commands from the directory named in each section below.

## Requirements

- A compatible Node.js runtime and npm.
- MongoDB, either local or hosted.
- An SMTP account for verification and password-reset emails.

## Local setup

### 1. Configure and start the backend

Create `backend/.env` and provide real values for the required settings:

```env
PORT=4000
NODE_ENV=development
DB_URL=mongodb://127.0.0.1:27017/new-year-wishes
APP_PUBLIC_URL=http://localhost:3000
TRUSTED_ORIGINS=http://localhost:3000
JWT_ACCESS_SECRET=replace-with-a-long-random-secret
EMAIL_JOB_ENCRYPTION_KEY=replace-with-a-base64-encoded-32-byte-key
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=replace-with-smtp-username
SMTP_PASS=replace-with-smtp-password
EMAIL_FROM="New Year Wishes <noreply@example.com>"
APP_NAME="New Year Wishes"
```

Generate secret values locally; do not commit them:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Use the first output for `JWT_ACCESS_SECRET` and the second for
`EMAIL_JOB_ENCRYPTION_KEY`. The email encryption key must decode to exactly 32
bytes. SMTP settings are validated when the backend starts.

Other backend settings:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port; defaults to `4000` |
| `NODE_ENV` | Set to `production` for secure cookies and production error responses |
| `JWT_ACCESS_EXPIRES_IN` | Access-token lifetime; defaults to `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh-session lifetime; defaults to `7d` |
| `COOKIE_SAME_SITE` | Cookie `SameSite` policy; defaults to `lax` |
| `COOKIE_DOMAIN` | Optional cookie domain |
| `ACCESS_TOKEN_COOKIE_NAME` | Access-cookie name; defaults to `accessToken` |
| `REFRESH_TOKEN_COOKIE_NAME` | Refresh-cookie name; defaults to `refreshToken` |
| `REFRESH_TOKEN_COOKIE_PATH` | Refresh-cookie path; defaults to `/api` |
| `SMTP_SECURE` | Enable implicit SMTP TLS when set to `true` |
| `SMTP_TLS_CA_PATH` | Optional path to a custom SMTP CA certificate |
| `APP_NAME` | Email branding; defaults to `New Year` |

Install and start the API from the workspace root:

```bash
cd backend
npm install
npm start
```

The API listens on port `4000` by default. It connects to MongoDB and starts an
email-job worker during startup.

### 2. Configure and start the frontend

Create `happy-new-year/.env.local`:

```env
AUTH_API_URL=http://localhost:4000
```

Then, from the workspace root:

```bash
cd happy-new-year
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The frontend's Next.js
route handlers proxy requests to the backend and forward the authentication
cookies. `AUTH_API_URL` defaults to `http://localhost:4000`.

### Optional Google sign-in

Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` in
`backend/.env`. The local callback is:

```text
http://localhost:3000/api/auth/google/callback
```

Register the callback URL in Google Cloud Console. See the
[Google OAuth setup guide](../backend/GOOGLE_OAUTH_SETUP.md) for the full
configuration.

## Public deployment (Vercel + Render)

The frontend and API are separate Node.js projects. Create a Vercel project
with `happy-new-year/` as its root directory, and a Render web service with
`backend/` as its root directory.

### Render API

- Build command: `npm install`
- Start command: `npm start`
- Set `NODE_ENV` to `production`.
- Set `DB_URL` to the production MongoDB connection string.
- Set `JWT_ACCESS_SECRET` to a long, random secret.
- Set `EMAIL_JOB_ENCRYPTION_KEY` to a base64-encoded random 32-byte key.
- Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM`.
  SMTP settings are required for the API to start because it sends verification
  and password-reset email.
- Set `APP_PUBLIC_URL` to the Vercel site's origin, for example
  `https://your-app.vercel.app`.
- Set `TRUSTED_ORIGINS` to the exact Vercel origin.
- Render supplies `PORT`; do not hardcode it.

### Vercel frontend

- Set `AUTH_API_URL` to the Render service origin, for example
  `https://your-api.onrender.com` (no path suffix).
- Do not use a `NEXT_PUBLIC_` prefix for this server-only backend URL.

### Optional production Google sign-in

Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on Render. Set
`GOOGLE_CALLBACK_URL` to `https://your-app.vercel.app/api/auth/google/callback`
and `GOOGLE_STATE_COOKIE_PATH` to `/api/auth/google/callback`. Register that
exact callback URL in Google Cloud Console. The frontend proxies Google
sign-in through its own origin so login cookies work across Vercel and Render.

Add secrets through the Vercel and Render environment-variable dashboards; do
not commit `.env` files or credential files. `backend/.gitignore` excludes
local environment and credential files.

## Application pages

| Page | Purpose |
| --- | --- |
| `/` | Landing page |
| `/register` | Create an account |
| `/login` | Sign in |
| `/verify-email` | Verify an email address or request another verification email |
| `/dashboard` | Redirect to tree selection when needed, or view the signed-in owner's tree |
| `/tree/new` | Choose a licensed model and create a tree (verified account required) |
| `/t/[slug]` | Public tree page for viewing and sending wishes |
| `/tree/[slug]` | Backwards-compatible public tree URL |

The backend also exposes forgot-password and reset-password endpoints. A
dedicated password-reset page is not currently included in the frontend.

## API overview

The Express API is mounted at `/api/v1`. Tree creation and owner wish reads
require a valid session; creation additionally requires a verified email.
Sending a wish is intentionally available to guests without an account.

### Authentication

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Register and queue a verification email |
| `POST` | `/api/v1/auth/login` | Sign in |
| `POST` | `/api/v1/auth/refresh` | Rotate the refresh session |
| `POST` | `/api/v1/auth/logout` | Sign out of the current session |
| `POST` | `/api/v1/auth/logout-all` | Revoke all sessions |
| `GET` | `/api/v1/auth/me` | Get the signed-in account |
| `POST` | `/api/v1/auth/verify-email` | Verify an email token |
| `POST` | `/api/v1/auth/resend-verification` | Request another verification email |
| `POST` | `/api/v1/auth/forgot-password` | Request a password-reset email |
| `POST` | `/api/v1/auth/reset-password` | Reset a password with a token |
| `GET` | `/api/v1/auth/google` | Start Google sign-in |
| `GET` | `/api/v1/auth/google/callback` | Complete Google sign-in |

### Trees and wishes

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/trees/catalog` | Get available tree choices and license credits |
| `GET` | `/api/v1/trees/check-slug/:slug` | Check whether a public slug is available |
| `POST` | `/api/v1/trees` | Create the signed-in owner's selected tree |
| `GET` | `/api/v1/trees/me` | Get the signed-in owner's tree |
| `PATCH` | `/api/v1/trees/me` | Update the owner's tree |
| `GET` | `/api/v1/trees/:slug` | Get public tree details, model config, count, and unlock status |
| `GET` | `/api/v1/trees/:slug/wishes` | Get unlocked wishes (owner only) |
| `POST` | `/api/v1/trees/:slug/wishes` | Send a named or anonymous wish (no login required) |
| `GET` | `/api/v1/public/trees/:slug` | Legacy public tree details endpoint |
| `POST` | `/api/v1/public/trees/:slug/messages` | Legacy public wish submission endpoint |
| `GET` | `/api/v1/messages/me/count` | Get the owner's wish count and unlock status |
| `GET` | `/api/v1/messages/me` | Get the owner's wishes after they unlock |

Wishes are limited to 500 characters; named senders may use up to 50 characters
for their name. Zod validates request shapes and limits, the service sanitizes
text, and wish submissions are rate limited to five per IP per minute. The
public tree endpoint returns no message content or sender information. The
reveal timestamp is currently configured in
[`backend/services/unlock.service.js`](../backend/services/unlock.service.js);
update it for each New Year season.

`backend/lib/trees.js` is the authoritative tree catalog. Only entries marked
available are selectable; each stored tree references a `treeId`, not a model
file path. Add a new tree and its verified license/credit there before making
it available.

The Next.js frontend exposes same-origin proxy routes so normal app actions do
not call the backend directly from the browser:

| Method | Frontend route | Backend route |
| --- | --- | --- |
| `GET` | `/api/trees/catalog` | `/api/v1/trees/catalog` |
| `POST` | `/api/trees` | `/api/v1/trees` |
| `GET` | `/api/trees/:slug` | `/api/v1/trees/:slug` |
| `GET`, `POST` | `/api/trees/:slug/wishes` | `/api/v1/trees/:slug/wishes` |
| `GET`, `POST` | `/api/owner/tree` | `/api/v1/trees/me`, `/api/v1/trees` |
| `GET` | `/api/owner/messages/count` | `/api/v1/messages/me/count` |
| `GET` | `/api/owner/messages` | `/api/v1/messages/me` |
| `GET`, `POST` | `/api/public/trees/:slug` | `/api/v1/public/trees/:slug`, `/api/v1/public/trees/:slug/messages` |

Guests can submit wishes from the public tree without signing in. Their tree
view is otherwise read-only: no envelope opening or pointer rotation. Tree
creation and private wish reads remain authenticated.

## Christmas tree viewer

The tree is rendered entirely inside the app's React Three Fiber canvas; it
does not use a Sketchfab iframe. The front-facing camera is fixed, with no
orbit, pan, or zoom controls. Pointer movement (including touch movement)
gently turns and tilts the tree while preserving the camera position.

The default model is
[`public/2.5k_followers_christmas_special.glb`](happy-new-year/public/2.5k_followers_christmas_special.glb),
“2.5k Followers Christmas Special” by [Mateusz Woliński
(@jeandiz)](https://sketchfab.com/jeandiz), sourced from
[Sketchfab](https://sketchfab.com/3d-models/25k-followers-christmas-special-1fd1cdc4c2d94ecfa8d80a25f1818e8c)
and licensed under [Creative Commons Attribution 4.0
(CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). The model is
modified for this app with normalized framing, custom lighting, tree sway, and
wish envelopes. The separate “Christmas-tree-01” model linked earlier is not
the bundled asset.

`NEXT_PUBLIC_TREE_MODEL_URL` in `happy-new-year/.env.local` sets the fallback
model URL when no catalog selection is provided. Selectable models use the
paths in `backend/lib/trees.js`; add an authorized GLB under
`happy-new-year/public/` and update its catalog entry to change a selection.
The loaded model is cloned, centered, and uniformly scaled to a 3.95-unit
height. The tree picker currently offers `classic` and `festive`; the latter uses
[`public/models/christmas-tree-rh.glb`](happy-new-year/public/models/christmas-tree-rh.glb),
“Christmas Tree 2” by rhcreations, licensed under CC BY 4.0 and normalized for
this app. A third option stays unavailable until a suitable licensed asset is
added. If a selected model fails to load, the in-app Botanical tree is shown
with a retry control. Check the license and redistribution terms before
hosting a replacement model.

Wish envelopes use deterministic Fibonacci-spiral candidates and raycasts to
place them on the loaded tree surface. Anchors are stored in tree-local space
and attach to the nearest detected bone when a rig is available. The bundled
GLB has no skeleton or embedded animation, so its subtle height-weighted shader
sway and matching envelope-anchor movement are canopy-level deformation, not
independent branch rigging. The Botanical fallback has animated branch groups.
Envelopes swing separately, stop propagation before tree shaking, and invoke
the existing sealed-wish dialog without exposing locked message contents or
sender information.

The room uses warm key and cool fill lighting, an environment map without a
visible environment background, and contact shadows. The canvas keeps its
WebGL fallback, fixed responsive framing, and keyboard-accessible envelope
controls. Device pixel ratio is capped at 1.5, and envelopes switch to
instanced meshes above 60 wishes.

The bundled GLB is about 19.6 MB and contains roughly 650 mesh objects and 11
PNG textures. It has no bones or animations and is not Draco-compressed, so
initial loading and draw-call cost may be noticeable on lower-end mobile
devices despite the capped pixel ratio. The loader supports Draco-compressed
models, but loading with Draco enabled does not compress this bundled file.

## Security and privacy notes

- Keep `.env` and `.env.local` files out of source control. Never put secrets
  in `NEXT_PUBLIC_*` variables.
- Authentication uses HTTP-only cookies, refresh-session rotation, and
  origin validation for authenticated state-changing API requests. Tree
  creation and private wish reads require authentication; public wish sending
  is limited and validated server-side.
- Configure `TRUSTED_ORIGINS` with the exact frontend origins used in each
  environment.
- The Express API trusts one proxy hop for client-IP rate limiting; keep the API
  reachable only through the Next.js proxy or configure the trusted proxy for
  your deployment.
- Verification and password-reset job payloads are encrypted in storage using
  `EMAIL_JOB_ENCRYPTION_KEY`.
- Public tree responses expose tree details, wish count, and unlock status only;
  owners retrieve message content after the reveal time.

## Development commands

Run these from `happy-new-year/`:

```bash
npm run dev
npm run lint
npm run build
npm start
```

Run these from `backend/`:

```bash
npm start
```

The backend package does not currently have an automated test suite configured.
