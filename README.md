# Unjam — the agent that rescues stuck Stellar money

> "My USDC did not arrive." Paste a Stellar address or transaction hash. Unjam finds why the money is stuck, explains it in plain language, and prepares the exact **unsigned** recovery transaction for the owner to sign.

Everybody is building AI agents that *spend* money on Stellar. Unjam does the job nobody owns: fixing money that is already stuck — unclaimed claimable balances, missing trustlines, reserve shortfalls, issuer flags, and failed transactions nobody can decode.

## Why this is Stellar-native
Stellar strands funds in specific, deterministic ways: a payment to an account with no trustline becomes a claimable balance; a trustline needs 0.5 XLM reserve; a memo-required exchange deposit sits uncredited; a SEP-24 withdrawal hangs in `pending_trust`. Unjam's detectors encode exactly those mechanics. The AI layer explains and plans; it never guesses the diagnosis.

## Safety model (non-negotiable)
- **Never custodial.** Read-only Horizon lookups only.
- **Never asks for a secret key.** There is no input for one, anywhere.
- **Unsigned only.** Recovery is delivered as unsigned XDR for Freighter / xBull / Albedo / Stellar Laboratory. Signatures count is validated as 0 in tests.
- **Deterministic first.** Findings come from tested detector functions, not LLM opinion.

## What works today (MVP)
- Address diagnosis on **testnet and mainnet** (Horizon): claimable balances by claimant, trustline checks (incl. canonical USDC issuer per network), reserve math `(2 + subentries) × 0.5 XLM`, free-XLM shortfall, issuer `auth_required` / clawback flags, Soroban TTL guidance.
- Transaction-hash diagnosis: success summary, or plain-language mapping of result codes (`op_no_trust`, `op_low_reserve`, `op_no_destination`, `op_underfunded`, `op_line_full`, `tx_bad_seq`, `op_claimant_not_authorized`).
- Unsigned recovery XDR builder: adds missing trustlines first, then claims claimable balances, in one transaction, correct operation order, 5-minute timeout.
- Broken-wallet demo: simulated account, 1.2 XLM, no USDC trustline, 50 USDC claimable — full rescue plan + XDR with no funds at risk.
- Fully responsive UI. 6 unit tests over detectors + XDR builder.

## Run it
```bash
npm install
npm run dev     # local dev
npm test        # detector + XDR tests
npm run build   # production build
```

## Architecture
```
src/lib/types.ts      networks, issuers, shared types
src/lib/horizon.ts    read-only Horizon client (account, claimable balances, tx)
src/lib/detectors.ts  pure, tested finding detectors + result-code explanations
src/lib/recovery.ts   unsigned XDR builder + validator (Stellar SDK)
src/App.tsx           responsive UI: diagnose, rescue plan, copy XDR
```
Detector plugins are pure functions `(account, claims, network) -> Finding[]`, so contributors can add one detector + tests without touching the UI.

## Roadmap
1. SEP-29 memo-required destination check; muxed-account guidance.
2. SEP-24/SEP-6 anchor transaction status (`pending_trust`, `pending_user`, `on_hold`) mapped to fixes.
3. Sponsored-reserve recovery for accounts with no XLM to spare.
4. Freighter/xBull/Albedo one-click signing of the unsigned XDR.
5. Soroban TTL/archival detector via RPC `simulateTransaction` + restore preamble.
6. Plain-English/Pidgin explanation templates; i18n.
7. x402-paid diagnosis API/MCP endpoint so wallets and other agents pay per rescue report.
8. Expired-offer, pool-share reserve, and clawback detectors.

## Contributing
See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/starter-issues.md](docs/starter-issues.md) for genuine starter issues. MIT licensed.
