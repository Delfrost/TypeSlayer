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

## Regenerate dialogue

Edit the lines in `client/src/game/voiceLines.js`. With FFmpeg on your path, run these commands to regenerate the packaged MP3 files.

```sh
npm install --prefix .cache/voice-build @echogarden/espeak-ng-emscripten@0.3.5
node tools/render-voices.mjs .cache/voice-build/node_modules/@echogarden/espeak-ng-emscripten/espeak-ng.js
```
