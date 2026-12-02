// Staged-entry basket with per-symbol trailing stops (long only, deterministic, no randomness).
// Each symbol is bought in TRANCHES equal slices spaced GAP bars apart (symbols staggered), held,
// and sold in full if its close falls STOP below its running peak since entry. After a stop it
// waits COOLDOWN bars, then re-enters the same staged way. Whatever is held at the end is flattened by the harness.
import { runBars, type OrderInput } from './vendor/makefun-bars.ts';

const TRANCHES = 6;
const GAP = 30;
const STOP = 0.02;
const COOLDOWN = 180;
const WEIGHT = 0.24; // target share of starting equity per symbol, under the 50% cap

type Sym = { n: number; start: number; peak: number; wait: number };
const st = new Map<string, Sym>();
let bar = 0;
let base = 0n;

await runBars({
  onBatch(state) {
    if (state.warmingUp) return [];
    const syms = state.hello.symbols.map((s) => s.symbol);
    if (base === 0n) base = state.equity;
    const orders: OrderInput[] = [];
    let cash = state.cash;
    const slice = BigInt(Math.floor(Number(base) * WEIGHT)) / BigInt(TRANCHES);
    syms.forEach((symbol, k) => {
      const c = state.close(symbol);
      if (c === null) return;
      const px = Number(c);
      let s = st.get(symbol);
      if (!s) { s = { n: 0, start: bar + k * 2, peak: px, wait: 0 }; st.set(symbol, s); }
      const held = state.positions.get(symbol)?.qty ?? 0n;
      if (held > 0n) {
        s.peak = Math.max(s.peak, px);
        if (px / s.peak - 1 < -STOP) {
          orders.push({ side: 'sell', symbol, qty: held, max_slippage_bps: 10_000 });
          s.n = 0; s.wait = bar + COOLDOWN; s.start = s.wait; s.peak = 0;
        }
        // fallthrough to possible next tranche below only if still holding (no stop)
        else if (s.n < TRANCHES && bar >= s.start + s.n * GAP) buy();
        return;
      }
      if (bar >= s.wait && bar >= s.start) { if (s.peak === 0) s.peak = px; buy(); }
      function buy() {
        const amt = slice < cash ? slice : cash;
        if (amt < BigInt(state.hello.fees.min_notional_quote_units) || amt > state.weightRoom(symbol)) return;
        orders.push({ side: 'buy', symbol, notional_quote_units: amt, max_slippage_bps: 10_000 });
        cash -= amt; s!.n++;
        if (s!.peak === 0) s!.peak = px;
      }
    });
    bar++;
    return orders.slice(0, state.hello.caps.max_orders_per_bar);
  },
});
