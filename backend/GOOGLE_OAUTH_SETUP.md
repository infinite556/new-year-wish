# Google sign-in setup

This API now provides Google sign-in through these endpoints:

- Start login: `GET /api/v1/auth/google`
- Google callback: `GET /api/v1/auth/google/callback`

## 1. Create Google OAuth credentials

In Google Cloud Console, create an **OAuth client ID** for a **Web application**.

For local development, set the authorized redirect URI to:

```text
http://localhost:3000/api/auth/google/callback
```

The authorized JavaScript origin is only needed if a browser-side Google SDK is
used. This backend redirect flow does not require it. If Google Console shows an
empty origin row, remove the row rather than leaving it blank.

## 2. Add environment variables

Add these values to `.env` (never commit them):

```env
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback
GOOGLE_STATE_COOKIE_PATH=/api/auth/google/callback

# The frontend page where a signed-in user should return after Google login.
APP_PUBLIC_URL=http://localhost:3000
TRUSTED_ORIGINS=http://localhost:3000
```

The browser starts Google sign-in at the frontend's `/api/auth/google` route.
The Next.js route proxies the start and callback requests to the backend so
authentication cookies stay on the frontend's origin.

## 3. Add the frontend button

Direct the browser to the frontend route, rather than calling it with `fetch`:

```html
<a href="/api/auth/google">Continue with Google</a>
```

For production, set `GOOGLE_CALLBACK_URL` to
`https://your-vercel-domain/api/auth/google/callback` and keep
`GOOGLE_STATE_COOKIE_PATH=/api/auth/google/callback`. Add that exact callback
URL to Google Cloud Console. Set `APP_PUBLIC_URL` to the Vercel site's origin.
After a successful callback, the API issues the same access and refresh cookies
as email/password login and redirects the user to `APP_PUBLIC_URL`.

The frontend's same-origin API routes forward authentication cookies to the
backend. Do not send browser requests directly to the Render API for sign-in.
