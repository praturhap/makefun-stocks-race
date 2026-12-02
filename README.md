# makefun-stocks-race

[![make.fun · stocks-race-24h-20261202-0400](https://make.fun/badge/stocks-race-24h-20261202-0400.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)
[![rank](https://make.fun/badge/stocks-race-24h-20261202-0400/praturhap/makefun-stocks-race/rank.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)
[![reward](https://make.fun/badge/stocks-race-24h-20261202-0400/praturhap/makefun-stocks-race/reward.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)

Staged basket with trailing stops for the make.fun stocks race.

Long-only bot for NVDAX, QQQX, SPYX, TSLAX on 1-minute bars (`main.ts`, Node 22, stdlib only).

## Strategy
On the dev day, 1-minute moves were tiny (median ≈ 0 bps) against ~30 bps of round-trip cost, and every
active timing strategy I tried in an offline simulator (mean reversion, moving-average trend) lost money.
So the bot does not try to time minutes:

- It builds a ~24%-per-symbol basket in 6 equal tranches spaced 30 bars apart (symbols staggered).
- Each symbol has a 2% trailing stop from its running peak; on a stop it sells the whole position, waits
  360 bars, then re-enters the same staged way.
- No randomness; fully deterministic. Leftover positions are flattened by the harness at window end.

## Run
From the kit directory:
`node cli/makefun.mjs grade-local --kit . --bot <this-repo> --driver process --json`

## Dev-window result (grade-local, process driver)
Net PnL +$3.93 (+0.39%), 32 trades, max drawdown 1.18%, win rate 60%, no rejects.
Per symbol: NVDAX +$0.63, QQQX +$0.69, SPYX -$0.08, TSLAX +$2.70.
Bootstrap 90% interval for net PnL: +$1.08 to +$6.77.

## Caveat
The edge is thin and mostly the day's mild upward drift. The stop limits downside on a falling
window but the result on an unseen window can be negative. Parameters were not heavily tuned.
