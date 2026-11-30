// Longwatch: a patient trend ballast for cbBTC on 1-minute bars.
// Holds ~70% of equity while the trailing two-hour return stays above
// -10 bps; steps aside below -45 bps. Hysteresis keeps it out of chop.
// Core built in $150 tranches; exits sell in two halves a bar apart.
// Deterministic: float64 arithmetic on bar closes only.

import { runBars, type BarsState, type Batch, type OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const FAST_BARS = 60;
const SLOW_BARS = 120;
const SWITCH_BARS = 300;
const TREND_IN = -0.0010;
const TREND_OUT = -0.0045;
const CORE_FRACTION = 0.70;
const CORE_TRANCHE_USDC = 150;
const MAX_SLIPPAGE_BPS = 100;
const USDC = 1_000_000;

const closes: number[] = [];
let invested = false;
let exitHalves = 0;
let orderSeq = 0;

function onBatch(state: BarsState, batch: Batch): OrderInput[] | undefined {
  const bar = batch.bars.find((b) => b.symbol === SYMBOL);
  if (bar === undefined) return undefined;
  closes.push(Number(bar.c));
  if (closes.length > 1024) closes.splice(0, closes.length - 1024);

  const window = closes.length <= SWITCH_BARS ? FAST_BARS : SLOW_BARS;
  if (closes.length <= window) return undefined;
  const trend = closes[closes.length - 1] / closes[closes.length - 1 - window] - 1;

  if (!invested && trend > TREND_IN) { invested = true; exitHalves = 0; }
  else if (invested && trend < TREND_OUT) { invested = false; exitHalves = 2; }

  if (state.warmingUp) return undefined;

  const held = state.positions.get(SYMBOL);
  const heldQty = held === undefined ? 0n : held.qty;
  const positionUsdc = heldQty === 0n ? 0 : Number(state.value(SYMBOL, heldQty)) / USDC;
  const equityUsdc = Number(state.equity) / USDC;
  const minNotional = BigInt(state.hello.fees.min_notional_quote_units);

  if (!invested) {
    if (heldQty > 0n) {
      if (exitHalves > 1) {
        exitHalves -= 1;
        if (heldQty / 2n > 0n) return [{ side: 'sell', client_id: `x${++orderSeq}`, symbol: SYMBOL, qty: heldQty / 2n, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [{ side: 'sell', client_id: `x${++orderSeq}`, symbol: SYMBOL, qty: heldQty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
    }
    exitHalves = 0;
    return undefined;
  }

  if (positionUsdc < CORE_FRACTION * equityUsdc - CORE_TRANCHE_USDC * 0.5 && Number(state.cash) / USDC >= 100) {
    let notional = BigInt(Math.round(CORE_TRANCHE_USDC * USDC));
    if (notional > state.cash) notional = state.cash;
    const room = state.weightRoom(SYMBOL);
    if (notional > room) notional = room;
    if (notional < minNotional) return undefined;
    return [{ side: 'buy', client_id: `c${++orderSeq}`, symbol: SYMBOL, notional_quote_units: notional, max_slippage_bps: MAX_SLIPPAGE_BPS }];
  }
  return undefined;
}

await runBars({ onBatch });
