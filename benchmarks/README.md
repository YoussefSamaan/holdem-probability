# Texas Hold’em benchmarks

**2 to 10 players, including you.** Both engines play A♠ K♠ against random opponents on the same board. The flop is Q♠ 7♥ 2♦, the turn J♣ and the river 9♠. Everyone stays in the hand. A tie means you share first place.

## How does adding players affect the flop?

Each row shows the chance of winning outright and median calculation time. The two exact rows cover every legal deal. The remaining rows estimate the odds from 20,000 simulated deals per call.

| Players | Method | Outcomes per call | TypeScript win | Python win | TypeScript time | Python time |
|---:|---|---:|---:|---:|---:|---:|
| 2 | Exact count | 1,070,190 | 57.53% | 57.53% | 15.551 ms | 294.310 ms |
| 3 | Exact count | 483,190,785 | 37.71% | 37.71% | 19.309 ms | 420.639 ms |
| 4 | Monte Carlo | 20,000 | 27.99% | 28.17% | 3.138 ms | 116.349 ms |
| 5 | Monte Carlo | 20,000 | 22.66% | 22.77% | 3.480 ms | 130.242 ms |
| 6 | Monte Carlo | 20,000 | 19.73% | 19.50% | 3.732 ms | 145.472 ms |
| 7 | Monte Carlo | 20,000 | 16.93% | 17.03% | 3.995 ms | 161.005 ms |
| 8 | Monte Carlo | 20,000 | 15.57% | 15.83% | 4.281 ms | 174.419 ms |
| 9 | Monte Carlo | 20,000 | 14.17% | 13.87% | 4.555 ms | 200.836 ms |
| 10 | Monte Carlo | 20,000 | 12.90% | 13.11% | 4.727 ms | 216.597 ms |

**Why is four faster than three?** At three players, the engine counts compatible pairs of opponent hands. It subtracts pairs sharing a card so it can count 483,190,785 outcomes without scoring each separately. At four players, it switches to Monte Carlo and fixes the work at 20,000 deals. The speedup comes with sampling uncertainty.

## Two players across all streets

**You and one opponent. Every result is exact. No Monte Carlo.** Both engines returned identical counts. Preflop timing measures how long it takes to read precomputed totals.

| Street | Method | Wins | Ties | Losses | Win | TypeScript median | Python median |
|---|---|---:|---:|---:|---:|---:|---:|
| Preflop | Exact lookup | 1,389,004,215 | 34,610,976 | 673,957,209 | 66.22% | 0.072 µs | 2.262 µs |
| Flop | Exact count | 615,678 | 10,976 | 443,536 | 57.53% | 15.551 ms | 294.310 ms |
| Turn | Exact count | 24,241 | 396 | 20,903 | 53.23% | 0.519 ms | 12.144 ms |
| River | Exact count | 356 | 9 | 625 | 35.96% | 0.013 ms | 0.259 ms |

## All 36 cases per engine

The [TypeScript results](typescript.csv) and [Python results](python.csv) include the player count, street, method, win/tie/loss counts, outcomes, median and 95th percentile time for each case. All CSV times are in milliseconds.

| Players | Preflop | Flop | Turn | River |
|---|---|---|---|---|
| 2 | Exact lookup | Exact count | Exact count | Exact count |
| 3 | Monte Carlo | Exact count | Exact count | Exact count |
| 4–10 | Monte Carlo | Monte Carlo | Monte Carlo | Monte Carlo |

The two engines use different seeded random generators. Estimated win rates can differ. At 20,000 independent deals, a win rate near 50% has an approximate 95% margin of error of ±0.69 percentage points. Rare outcomes need more trials. For example, TypeScript observed zero wins on the ten-player river. That sample alone cannot establish a zero probability.

## Reproduce the measurements

Run these commands from the repository root.

```sh
npm run --silent benchmark
python3 -m holdem.benchmark
```

To choose table sizes, use `npm run --silent benchmark -- 2 4 8 10` or `python3 -m holdem.benchmark 2 4 8 10`.

- **Environment** — macOS arm64, Node.js 23.4.0 and Python 3.12.3. Wall-clock times depend on the machine and its load. The Python results for 8–10 players were rerun after a system load spike. The [TypeScript runner](../web/benchmark.mjs) uses numeric card IDs. The [Python runner](../holdem/benchmark.py) parses card strings.
- **Timing** — one warm-up followed by 31 timed batches per case. Each batch averages 10,000 calls for the opening lookup, 100 for exact river counts and one for all other cases. The median and p95 describe batch times per call. Each repeated simulation uses the same seed within an engine, so the timing repeats do not add independent trials.
- **Scope** — the measurements exclude startup, loading tables, browser rendering, worker messaging and [offline C++ table generation](../tools/generate.cpp). See [rebuild instructions](../README.md#verify-or-rebuild) to generate the tables separately.
