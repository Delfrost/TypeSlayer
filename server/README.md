# TypeSlayer API

Express serves the React build and the MongoDB-backed API. Run `npm ci`, copy `.env.example` to `.env`, and start with `npm start`. The default port is 5000.

## Production settings

| Setting | Purpose |
|---|---|
| `NODE_ENV=production` | Enables secure cookies and production error responses. Serve the site through HTTPS. |
| `MONGODB_URI` | MongoDB connection string. Use a database with a backup and restore procedure. |
| `JWT_SECRET` | Unique random session signing value of at least 32 characters. |
| `CLIENT_URL` | Exact public application origin, such as `https://play.example.com`. This also determines the destination in account recovery email. |
| `SMTP_URL`, `MAIL_FROM` | Transactional SMTP connection and verified sender for account recovery. |
| `TRUST_PROXY` | Exact number of trusted proxy hops when the host sits behind a proxy. |
| `SERVE_CLIENT=false` | Start the API by itself. The normal release serves `client/dist` and uses same-origin requests. |

Build the client with `npm run build` before starting the normal production server. Check `GET /api/health` after startup and point deployment readiness checks to it.

## Authentication and results

Registration and login return a user profile and set an HttpOnly session cookie. Send the cookie with subsequent requests. In production the cookie is Secure and uses SameSite=Lax. Password reset invalidates existing sessions.

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` | Create or end a session. |
| `GET /api/auth/profile`, `PUT /api/auth/profile` | Read or update the signed-in profile. |
| `POST /api/auth/email/request`, `POST /api/auth/email/verify` | Send or confirm a one-time email verification link. Ranked trials require a verified address when SMTP is configured. |
| `POST /api/auth/recovery/request`, `POST /api/auth/recovery/reset` | Request a one-time reset link and set a new password. |
| `DELETE /api/auth/account` | Confirm the current password and delete the account and its results. |
| `POST /api/games/session`, `GET /api/games/history`, `GET /api/games/stats` | Save and read personal campaign statistics. Include a UUID `submissionId` for each distinct run. |
| `POST /api/ranked/start`, `POST /api/ranked/:id/answer`, `POST /api/ranked/:id/finish` | Open a timed trial and submit each server-assigned prompt. The server calculates and stores ranking metrics. |
| `GET /api/leaderboard/top-scores`, `GET /api/leaderboard/top-wpm`, `GET /api/leaderboard/top-levels` | Read the public trial rankings. |

Use `npm test` for API validation and scoring tests. The client’s Playwright tests cover the production browser and database flows. Run `node test-api.js` against a disposable local database for an additional API smoke test.
