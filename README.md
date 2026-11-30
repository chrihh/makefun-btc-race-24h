[![make.fun · btc-race-24h-20261130-0200](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![rank](https://make.fun/badge/btc-race-24h-20261130-0200/chrihh/makefun-btc-race-24h/rank.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![reward](https://make.fun/badge/btc-race-24h-20261130-0200/chrihh/makefun-btc-race-24h/reward.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)

# Longwatch — a cbBTC 24-hour race bot

A patient trend-following bot for the make.fun 24-hour BTC race on 1-minute
bars (`agent-fun/bars-replay/v1`, Node 22, standard library only).

It holds a core position of about 70% of equity while the trailing two-hour
return stays above -10 bps, and steps aside when that return falls below
-45 bps — a hysteresis band, so it rides the day's real swings instead of
chasing minute noise, and pays the spread only a handful of times a day. The
core is built in $150 tranches (each fill's pool impact stays small) and a
trend exit sells in two halves a bar apart. While the first hours of history
accumulate it reads a one-hour trend instead. Deterministic: float64
arithmetic on the bar closes only — no clock, no randomness, no network.

Layout: `main.ts` is the bot; `vendor/makefun-bars.ts` is a byte-identical
copy of the kit's protocol SDK.
