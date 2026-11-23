# TypeSlayer 1.0 launch readiness

## Release checks in the repository

- Same-origin production serving requires a built client. Phaser loads textures through direct image requests under the default Helmet policy. Art and dialogue requests stay available independently of the API quota.
- The campaign has a keyboard start, a small-screen layout, an interactive tutorial, untimed practice for each boss, and a native results screen. Boss approaches allow the actual sentence at 40 WPM plus a reading buffer whenever that exceeds the original window.
- Secure same-origin cookies carry sessions. Password recovery and email verification use hashed one-time tokens and SMTP delivery. Account deletion removes saved runs and ranked trial data. Campaign results queued in the browser stay attached to their original account.
- The public leaderboard uses server-timed road trials. Campaign data stays in private history. History distinguishes legacy run-average WPM, active campaign WPM, and ranked trial WPM.
- CI installs from the lockfiles and runs lint, unit tests, dependency audits, a production build, and Chromium tests with MongoDB.
- The local production build passed Chromium signup, email confirmation, password reset, renewed sign-in, and campaign start through an HTTPS reverse proxy with a loopback SMTP receiver. The browser suite covers opening account links in an existing tab and a fresh tab.
- The six browser checks passed locally in Chromium and Firefox. Windows WebKit over loopback HTTPS verified account links, keyboard play, save recovery, ranked trials, campaign completion, and untimed practice. The Windows WebKit runner rejected standalone MP3 and WAV playback. Chromium verified that the browser audio-element fallback plays the recorded preview and final boss line with Web Audio disabled.

## Public release sign-off

- Pixel comparisons identified the flying arrow, normal bow shoot foreground, and enemy exposed-brain overlay in the Universal LPC catalog. Their authors and licenses are listed in the [asset credits](client/public/licenses/credits.md). Complete the records for the remaining character layers and four battlefield backgrounds. Original LPC generator JSON exports or credit reports would help identify the layers in each composite.
- On the production host, configure HTTPS, MongoDB, the signing secret, the exact application origin, SMTP credentials, and trusted proxy settings where applicable. Verify password recovery through the real sender and verify backup restoration before making the service public.
- Run the production browser checks on the deployed endpoint, with a keyboard pass in Chromium, Firefox, and Safari. Verify dialogue playback in Safari on an Apple device. Confirm the support contact, log retention, and health alerts.
