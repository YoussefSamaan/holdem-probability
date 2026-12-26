# Heads-up benchmarks

## TypeScript

A♠ K♠ against one opponent. The flop is Q♠ 7♥ 2♦, the turn J♣ and the river 9♠. The final board leaves ace high. The engine counts a shared first place as a tie. Opponent hands and unseen boards are uniformly distributed without replacement.

| Stage | Wins | Ties | Losses | Win % | Median | p95 |
|---|---:|---:|---:|---:|---:|---:|
| Preflop | 1,389,004,215 | 34,610,976 | 673,957,209 | 66.22% | 0.077 µs | 0.193 µs |
| Flop | 615,678 | 10,976 | 443,536 | 57.53% | 15.987 ms | 16.831 ms |
| Turn | 24,241 | 396 | 20,903 | 53.23% | 0.537 ms | 0.700 ms |
| River | 356 | 9 | 625 | 35.96% | 0.013 ms | 0.015 ms |

[Measured results](timings.txt) on macOS arm64, Node 23.4.0. Run `npm run benchmark` for 31 timed batches after one warm-up per street. The preflop figure averages 10,000 calls per batch and the river averages 100. Flop and turn use one call per batch. The UI averages preflop lookups over a short batch to accommodate browser clock precision. These are engine timings on a fixed input. Browser startup, loading tables, worker messaging and rendering take additional time.

## Python

The [Python benchmark](benchmark.py) uses the same cards, batch sizes and warm-up. Each call includes parsing card strings. TypeScript takes numeric card IDs. Both runs exclude interpreter startup and table loading. Timings vary by machine and load.

| Stage | Median | p95 |
|---|---:|---:|
| Preflop | 2.265 µs | 2.368 µs |
| Flop | 297.779 ms | 307.052 ms |
| Turn | 12.235 ms | 12.528 ms |
| River | 0.260 ms | 0.261 ms |

[Measured results](python-timings.txt) on macOS arm64, Python 3.12.3. Run `python3 benchmark.py` to repeat. Both implementations returned the same win, tie and loss counts on all four streets.

## Offline generation

The C++ program generates the opening tables once for both engines. To time the full rebuild, follow the [rebuild instructions](README.md#verify-or-rebuild) and run `time ./generate > preflop.json` for the generation step. This measures all starting hands together.
