import { odds } from "./poker.ts";
import { performance } from "node:perf_hooks";

// A♠ K♠ on a Q♠ 7♥ 2♦ J♣ 9♠ board, heads up.
const cards = [12, 11, 10, 18, 26, 48, 7];
for (const [street, count] of Object.entries({
  Preflop: 2,
  Flop: 5,
  Turn: 6,
  River: 7,
})) {
  const hand = cards.slice(0, count);
  const start = performance.now();
  const { win, tie, loss, total, exact } = odds(hand, 2);
  const ms = performance.now() - start;
  const pct = (x) => (100 * x).toFixed(2) + "%";
  console.log(
    street,
    pct(win),
    "win",
    pct(tie),
    "tie",
    pct(loss),
    "loss",
    "|",
    total,
    exact ? "hands (exact)" : "trials",
    "|",
    ms.toFixed(2),
    "ms",
  );
}
