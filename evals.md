# TypeSlayer gameplay and account evaluations

## Results

| Evaluation | Expected result | Result |
| --- | --- | --- |
| Enemy spawns above the arena | The word stays hidden while the enemy is off-screen and while its full label would clip at the top. | Passed in a live Phaser scene. All three labels started hidden at `y = -50`. No label appeared before it fit above the enemy. |
| Enemies enter together | Each label appears as a full word. Adjacent labels remain readable. | Passed in Phaser with `CINDER`, `GLACIER`, and `THUNDER` entering on three nearby lanes. No visible labels overlapped. |
| Browser signup and sign-in | Registration creates a session. Reload preserves it. Sign-out clears it. | Passed on the local production build with MongoDB, including a Secure HttpOnly session cookie. |
| Account verification and recovery | Local mail contains working verification and reset links. Sign-in works with the new password. A used reset link is rejected. | Passed against a loopback SMTP mailbox. |
| Saved runs | The first submission saves, the same submission can be retried safely, and history contains one result. | Passed against the local production API. |
| Unavailable account service | The Pages proxy rejects missing or invalid routing, and the sign-in UI explains that guest play is still available. | Passed in proxy unit tests and Chromium. The browser displayed the outage message and opened a guest chapter. |
| Account deletion | The API deletes the account and invalidates its session. | Passed with an independent disposable account. A combined test reached the shared authentication rate limit, so deletion was checked separately. |
| Build and automated regression tests | Lint, build, client tests, and server tests succeed. | Passed. 33 client tests and 6 server tests. |
| Full browser suite | Campaign, chapter selection, reduced motion, accounts, save retry, ranked trials, and practice pass. | Passed. All 9 Playwright tests completed against the local production build in about 6 minutes. |
| Production account connectivity | Cloudflare forwards `/api/health` to a running account API and receives a successful response. | Blocked. The live Pages project returned 503 with “Game services are not configured.” |

## Reproduce locally

From `client`, run `npm run lint`, `npm run test -- --run`, and `npm run build`. From `server`, run `npm test`. To run the full browser suite, set `MONGODB_URI` to a disposable test database and run `npm run test:e2e -- --workers 1` from `client` with Playwright Chromium installed. Playwright starts its own production server and serves the built client.

For manual review, start the API with `npm start` from `server`. Set `MONGODB_URI` to a test database, set `JWT_SECRET` to a new random value, and set `CLIENT_URL` to the same local origin you open in the browser. Use the built client served by the API so cookies and account requests use the same origin. For the email check set `SMTP_URL` and `MAIL_FROM` to a local capture server and its sender. Open the verification and reset links from that mailbox.

The review server for this run is `http://localhost:3004/`. Its account emails are captured in `.cache/account-evals/mail.ndjson` for local testing.

1. Start any chapter, watch the top of the battlefield, and wait for the first wave. The enemy enters before its full word appears above it. Check a grouped wave for readable labels and type a complete word to confirm it still attacks.
2. Create a disposable account. Reload, verify the email using the local mailbox, and sign out. Request a password reset, open the email, and sign back in with the new password. Repeat the link once to check rejection. Use separate accounts or test server instances for additional authentication cases so the shared rate limiter is tested independently.
3. On a Pages preview with the API binding unset, attempt to sign in. Check for the account-unavailable message, close the dialog, and start a guest chapter.

## Production acceptance before account rollout

Set the Pages project's `API_ORIGIN` to the public HTTPS origin of a running TypeSlayer API. The API host needs `CLIENT_URL=https://typeslayer.pages.dev`, `MONGODB_URI`, and `JWT_SECRET`. Configure `SMTP_URL` and `MAIL_FROM` for verification and reset email. Keep credentials in the host configuration. Verify that both the backend and Pages return HTTP 200 for `/api/health`, then test signup, sign-in, saved runs, and recovery with a disposable production account. The local account review used an isolated database and captured mail.

## npm audit and account security review

The December 17 findings below are historical. The December 18 release audit, after remediation, reports zero vulnerabilities for both client and server.

| Scope | Finding | Remediation |
| --- | --- | --- |
| Server runtime | Two critical package findings in the MongoDB dependency chain. The installed versions are `mongoose@8.24.10` and `mongodb@6.20.0`. | Prioritize upgrading to Mongoose `9.13.6` or a compatible patched release. Migrate the user model’s `pre('save')` password hook from `next()` to async return, then repeat the audit and account lifecycle tests. [Mongoose migration guide](https://mongoosejs.com/docs/migrating_to_9.html) |
| Server dependency | One moderate finding in `semver@7.7.2`, used by `jsonwebtoken`. | Refresh the lockfile to a compatible patched version at or above `7.8.6`. [Semver advisory](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) |
| Client tooling | Six moderate package findings across `glob` and its ESLint dependency chain, plus `semver`. `npm audit --omit=dev` reported zero findings. | Upgrade ESLint to a patched compatible release. npm suggested `9.39.5`. Verify lint and the production build after the migration. [Glob advisory](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) |

The server advisories are [MongoDB driver SRV validation](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c), [timeout reply isolation](https://github.com/advisories/GHSA-77w5-j825-v4qm), and [OIDC configuration handling](https://github.com/advisories/GHSA-c5cf-gf4q-92vj). Dependency versions remain pending the audit remediation above.

In the isolated backend, unauthenticated profile, history, and stats requests received 401. A second account received its own empty history and could not read or delete the first account’s saved run. The server also rejected an unapproved write origin and an invalid password. Session cookies carried `Secure`, `HttpOnly`, and `SameSite=Lax`. Private responses include `Cache-Control: no-store`. Registration returns the expected profile fields and keeps the password hash out of the response. The public leaderboard omits email addresses. The user model hashes passwords with bcrypt, and reset and verification tokens are stored as digests.

Sign-out clears the browser cookie. Password reset and account deletion also invalidate existing tokens on the server. Server-side revocation of individual sessions at sign-out remains an account hardening item. Review how the API host handles client IPs before choosing `TRUST_PROXY`. Pages strips client IP headers on the hop to the API, so IP-based throttling can group visitors behind a shared address. Verify rate limits on the deployed host. [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)

## Diagnose Cloudflare `API_ORIGIN` and HTTP 503

The live `https://typeslayer.pages.dev/api/health` returned HTTP 503 with “Game services are not configured.” The local API returned HTTP 200. Check the dashboard value to distinguish a missing binding from a rejected value.

1. Run the Express backend on a public HTTPS host. Set `NODE_ENV=production`, `SERVE_CLIENT=false`, `CLIENT_URL=https://typeslayer.pages.dev`, the MongoDB connection, and a random `JWT_SECRET`. Configure SMTP on that host for verification and reset email. Check that `<backend-origin>/api/health` returns HTTP 200 directly.
2. Select **Workers & Pages → typeslayer → Settings → Variables and Secrets** in Cloudflare. In **Production**, add `API_ORIGIN` with the backend origin alone, for example `https://api.example.com`. Use the real backend host and omit `/api`, any path, query, fragment, or embedded credentials. Use a host reachable from Cloudflare. For preview account tests, configure the **Preview** environment too and set the backend’s allowed client origin to the appropriate preview origin.
3. Redeploy the Pages project so the Functions use the binding. Keep client requests on the same origin with `/api`. Check that `VITE_API_URL` is unset in the Pages frontend build if using the proxy. Retest `https://typeslayer.pages.dev/api/health` and the account flows.

| Response at the Pages URL | What to check |
| --- | --- |
| `503` with `Game services are not configured` | Check the binding spelling, environment, redeployment, HTTPS origin syntax, and whether the origin points back to the Pages site. The local proxy now explicitly rejects a self-reference. |
| `502` with `Game services are temporarily unavailable` | Verify DNS, TLS, and that the backend accepts requests from Cloudflare. Test its health URL directly. |
| Upstream `503` with `status: UNAVAILABLE` | Check MongoDB connectivity, credentials, access rules, and backend startup logs. |
| `503` from a recovery or verification endpoint only | Check `SMTP_URL`, `MAIL_FROM`, and `CLIENT_URL` on the API host. |
| `403` with `Origin not allowed` | Verify the exact client URL in the backend’s `CLIENT_URL` and confirm that production and preview are using the intended backends. |
| `404` or HTML from `/api/health` | Check that the Pages Functions were deployed and the configured host actually serves the Express API. |

[Cloudflare Pages environment variables](https://developers.cloudflare.com/pages/functions/bindings/#environment-variables)

## Gameplay polish evaluations

- Swordsman walk. Shortened the stride and reduced foot lift and torso sway. The atlas comparison found changes only in the twelve walk frames. Phaser played all twelve as the swordsman advanced along a real path.
- Boss hits. A nonfatal ward hit triggered tint, the PixelFX burst, gentle camera shake, and recoil. The boss settled and unlocked the next prompt. The reduced-effects pass confirmed the retreat and next prompt without the additional visual effects.
- UI. Browser checks confirmed landing-page credits, a clean game view, and an accessible mobile typing field with its short placeholder.
- Local production build for this review. `http://localhost:3005/` uses an isolated database. Lint, build, 33 client unit tests, 6 server unit tests, and 4 targeted Playwright tests passed. Those browser tests covered the Foundry encounter, reduced motion on a narrow screen, account links, and keyboard gameplay.

## December 17 campaign and prompt evaluations

- The Ashen Court schedules one enemy per 1.72 seconds and caps the battlefield at four active minions. Each has a distinct, single-word prompt and the deck checks for prefix conflicts.
- The Bell Tower and Foundry schedule one enemy per 2.15 and 2.03 seconds respectively. Both cap active minions at three and use two or three words per target, up to 20 characters. A complete phrase attacks automatically.
- Standalone chapters and campaign transitions start the same wave timers with the same roster, kill quota, pacing, and ally rules. A standalone chapter starts with three full lives. Campaign lives and health carry forward.
- Boss and minion decks draw from chapter-specific vocabulary. Recent choices persist in browser storage so a replay draws new prompts. The first five roads keep their previous typing format, with short opening-road prompts and longer late-road prompts. The Foundry varies its lines independently for all three boss phases.
- Arrival, boss reveal, and aftermath cutscenes follow Ivo, Mara, and Elin across the six roads. The Foundry adds a scene after the Sentinel’s ward breaks. Each scene plays an original synthesized cue and uses the existing illustrated artwork. The music preference controls the cues.

Lint, the production build, 53 client tests, and 6 server tests passed. The build reported a 1.25 MB minified game chunk, about 336 KB compressed. The local review at [localhost:3005](http://localhost:3005/) served the final build and returned HTTP 200 from `/api/health`.

All ten Chromium scenarios passed across the verification runs. The initial suite flagged a terminal period added to the untimed Road 5 prompt. The generator restored the existing typing format and the full campaign, standalone Crossing, and untimed practice all passed on the corrected build.

| Browser evaluation | Verified result |
| --- | --- |
| Six-road campaign | Loaded six arrival and six aftermath scenes and collected all six relics. Defeated the six bosses in 21 strikes and reached the campaign ending. |
| Ashen Court | Played the scene music, introduced one minion on the first spawn, reached four distinct active prompts, and drew a different opening word on replay. |
| Foundry | Typed 19 distinct short phrases, triggered the three weapon milestones, and cleared all three Sentinel phases and the ending. A separate narrow-screen run verified reduced motion, skipping, and replay. |
| Standalone and practice | Completed the Crossing as its own chapter. Road 5 practice kept its prompt in place for 24 seconds with no attack or timeout. |

A fresh check with two synthetic accounts confirmed that all three private read routes require authentication, an incorrect password returns 401, an unapproved write origin returns 403, and a second account cannot view or delete the first account’s run. The account cookie had `Secure`, `HttpOnly`, and `SameSite=Lax` settings. Private history returned `Cache-Control: no-store` and the public leaderboard omitted email addresses.

Production returned HTTP 200 for the homepage and 503 for `/api/health` with “Game services are not configured.” The Pages dashboard binding and public backend host are needed to complete the live account rollout. [Cloudflare Pages environment variables](https://developers.cloudflare.com/pages/functions/bindings/#environment-variables)

## December 17 boss, lives, archer, and music fixes

- Boss retreats now cancel their previous movement tween and draw a fresh prompt after a hit or an enemy attack. A production browser regression typed every ward of Roads 4, 5, and 6 and verified 5, 6, and 3 distinct prompts respectively.
- A campaign begins with three lives. Healers restore the current life’s health. They cannot add or replace a lost life. A live Phaser check lost one life on the first road, carried two lives through each remaining road, and ended the run on the third loss. A separate healer check restored health from 1 to 6 while keeping the life count at 2.
- Reed Archers repeat their shot every 4,000 milliseconds after reaching firing range. An isolated live archer fired three times with measured gaps of 4,004 and 4,006 milliseconds. Typing its word prevented further shots during an additional 4.6-second observation.
- Every boss impact, including the final ward, triggers a 110 ms white camera flash, a 180 ms camera shake, a white sprite tint, and the existing impact burst. Reduced combat effects continues to suppress flash and camera shake. Live Sentinel checks recorded all three flashes and shakes.
- Added the original 19.2-second instrumental loop at /assets/audio/delfrost-road.wav. The soundtrack loops during play, while the existing scene themes accompany cinematics. Browser measurements confirmed a running audio context, advancing playback, nonzero output samples, pause and resume, and mute controls.

Lint, all 53 client unit tests, and the production build passed. The Foundry playthrough and existing untimed practice/audio test passed. The new late-boss regression passed through all 14 wards in about 51 seconds. Its first draft queried campaign health UI in practice mode, which was corrected before the successful run.

The review build at [localhost:3005](http://localhost:3005/) serves the updated game and soundtrack with HTTP 200. Changes are local and await the owner’s playtest.

## December 18 production release verification

- Clean client and server dependency installs succeeded. Client lint, 53 client unit tests, 6 server unit tests, and the production build passed.
- The complete Chromium release suite passed all 11 scenarios in 9.1 minutes. It covered six campaign chapters, bosses and relics, standalone play, accounts, save retry, ranked trials, audio controls, narrow-screen reduced motion, replay, and distinct prompts across all 14 late-boss wards.
- Client and server npm audits both reported zero vulnerabilities, including development dependencies. Mongoose was upgraded to 9.13.6, the password save hook was migrated to promise-based middleware, ESLint was upgraded to 9.39.5 with its compatible React Hooks plugin, and compatible transitive fixes were applied.
- An additional isolated account review verified signup, email confirmation, single-use verification and recovery links, password reset, rejection of the old password and old session, renewed login, and account deletion against the upgraded MongoDB driver. Deliberate invalid-link attempts reached the auth rate limit, so the final login and deletion checks ran after restarting the isolated test server.
- The production account API returned HTTP 503 before release. The owner confirmed that only Cloudflare Pages has been deployed. The server requires a public backend host and MongoDB, followed by the Pages API_ORIGIN binding, before live accounts can be enabled. Guest gameplay is included in the release.

The production build retains its existing warning for the Phaser game chunk, approximately 1.25 MB minified or 336 KB compressed. Mongoose emitted a deprecation warning for the existing new option in ranked-trial updates. The tested updates succeeded.
