import { odds } from "./poker.ts";
import { performance } from "node:perf_hooks";
const cards = [12, 11, 10, 18, 26, 48, 7];
for (const n of [2, 5, 6, 7]) {
  const known = cards.slice(0, n),
    batch = n === 2 ? 10000 : n === 7 ? 100 : 1;
  const result = odds(known);
  let checksum = 0;
  const times = Array.from({ length: 31 }, () => {
    const start = performance.now();
    for (let i = 0; i < batch; i++) checksum += odds(known).wins;
    return (performance.now() - start) / batch;
  }).sort((a, b) => a - b);
  if (checksum !== 31 * batch * result.wins) throw Error("Unstable result");
  console.log(
    n,
    result.wins,
    result.ties,
    result.losses,
    result.total,
    "median ms",
    times[15].toFixed(6),
    "p95 ms",
    times[29].toFixed(6),
  );
}
