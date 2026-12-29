# Contributing to Unjam
Thanks for helping rescue stuck Stellar money.
## Setup
`npm install && npm test && npm run dev`
## Rules that keep users safe
- Never add a secret-key input, signing, or custody. Recovery output is unsigned XDR only.
- Detectors are pure functions with tests. A new detector needs: finding text in plain language, a unit test fixture, and no network calls inside the detector.
- Explain like a human: what happened, where the money is, what the fix costs.
## Pull requests
Small, focused, tests green (`npm test`), build green (`npm run build`). Describe the stuck-money scenario your change fixes.
