# Genuine starter issues (Drips Wave tiers)
Real, separable work. Points follow Drips tiers: Trivial 100 / Medium 150 / High 200.
1. **[100]** Add `op_too_many_subentries` and `op_already_exists` to result-code explanations with tests.
2. **[100]** Pidgin explanation template for the unclaimed-balance finding.
3. **[100]** Copy-XDR success toast + Stellar Laboratory deep link for the unsigned XDR.
4. **[150]** SEP-29 memo-required detector: read destination `data` for `config.memo_required`, warn before sending.
5. **[150]** Freighter signing adapter for the unsigned recovery XDR (testnet first).
6. **[150]** Horizon pagination for accounts with >50 claimable balances.
7. **[150]** Expired/near-expiry claimable-balance predicate parser (time bounds) with countdown warning.
8. **[200]** SEP-24 anchor status mapper: given anchor domain + tx id, map `pending_trust/pending_user/on_hold` to rescue steps.
9. **[200]** Sponsored-reserve recovery builder (begin/end sponsoring future reserves sandwich) with simulation.
10. **[200]** Soroban TTL detector via RPC: archived-entry detection + unsigned restore preamble XDR.
