# TypeSlayer

Defend the five roads of Delfrost by typing enemy words, helping allies, and breaking bosses’ defenses one sentence at a time. The game supports guest runs, a short interactive tutorial, untimed practice for all five bosses, and server-timed ranked trials.

## Run locally

1. Install Node.js 22.12 or newer and start MongoDB.
2. From `server`, run `npm ci`. Copy `.env.example` to `.env` and set a unique random `JWT_SECRET` of at least 32 characters.
3. From `client`, run `npm ci`.
4. In separate terminals, run `npm start` in `server` and `npm run dev` in `client`. Open the Vite URL, typically `http://localhost:3000`.

## Verify a release

Run `npm test` and `npm audit` in `server`. In `client`, run `npm run lint`, `npm test -- --run`, `npm run build`, and `npm audit`. With MongoDB running, use `npx playwright install chromium` and `npm run test:e2e` to exercise the production build.

The backend and deployment settings are in the [API guide](server/README.md). Track release sign-off in [Launch readiness](LAUNCH_READINESS.md).

## Deploy on Cloudflare Pages

Connect the repository with root directory `client`, build command `npm run build`, output directory `dist`, and Node.js 22.12 or newer. Set the Pages variable `API_ORIGIN` to the HTTPS origin of the hosted API, such as `https://typeslayer-api.example.com`, with no path. The Pages Function forwards `/api` requests to that origin, so leave `VITE_API_URL` unset. Set the variable separately for production and preview environments. The backend's `CLIENT_URL` must match the public site origin, so a separate preview backend is needed to test authenticated preview deployments. Deploy with Git integration or Wrangler, which include Pages Functions.

Deploy `server` to a Node.js host with `npm ci` and `npm start`, `NODE_ENV=production`, `SERVE_CLIENT=false`, a MongoDB connection, a unique `JWT_SECRET`, and the exact public `CLIENT_URL`. The host supplies `PORT`. Configure `SMTP_URL` and `MAIL_FROM` for verification and password recovery. Set `TRUST_PROXY` for the Node host's trusted proxy topology. Pages forwards requests from Cloudflare's network, so the backend's IP-based limits apply to the forwarding IP unless the host provides a trusted way to identify visitors. Verify rate limits under real traffic before release.

Campaign story text lives in `client/src/game/campaignStory.js`. Music and gameplay cues live in `client/src/game/CombatAudio.js`.
