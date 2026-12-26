import { odds } from "./poker.ts";
import { performance } from "node:perf_hooks";

// A♠ K♠ on Q♠ 7♥ 2♦ J♣ 9♠. Match the cases in holdem/benchmark.py.
const cards = [12, 11, 10, 18, 26, 48, 7];
const methods = {
  lookup: "Exact lookup",
  enumeration: "Exact count",
  sample: "Monte Carlo",
};
const sizes = process.argv.slice(2).map(Number);
if (!sizes.length) sizes.push(2, 3, 4, 5, 6, 7, 8, 9, 10);
if (sizes.some(n => !Number.isInteger(n) || n < 2 || n > 10)) {
  throw RangeError("Choose table sizes between 2 and 10");
}
console.log("players,stage,method,wins,ties,losses,outcomes,median_ms,p95_ms");
for (const players of sizes) {
  for (const [stage, n] of Object.entries({ Preflop: 2, Flop: 5, Turn: 6, River: 7 })) {
    const hand = cards.slice(0, n);
    const expected = odds(hand, players);
    // Batch short calls to reduce clock overhead.
    let batch = 1;
    if (expected.method === "lookup") batch = 10000;
    else if (expected.exact && stage === "River") batch = 100;
    const times = Array.from({ length: 31 }, () => {
      let checksum = 0;
      const start = performance.now();
      for (let i = 0; i < batch; i++) checksum += odds(hand, players).wins;
      const elapsed = (performance.now() - start) / batch;
      if (checksum !== batch * expected.wins) {
        throw Error(`Unstable result for ${players} players on ${stage}`);
      }
      return elapsed;
    }).sort((a, b) => a - b);
    console.log([
      players, stage, methods[expected.method], expected.wins, expected.ties,
      expected.losses, expected.total, times[15].toFixed(6), times[29].toFixed(6),
    ].join(","));
  }
}
