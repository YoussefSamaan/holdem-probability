# Texas Hold’em Probability Engine

How fast can you calculate the chance of winning a hand? Against one random opponent, **A♠ K♠ wins 1,389,004,215 of 2,097,572,400 possible deals** before the flop. The app retrieves those counts in a single lookup.

[Portfolio](https://youssefsamaan.netlify.app/projects#poker) · [Engine](poker.ts) · [Table generator](generate.cpp) · [Benchmark](benchmark.mjs)

![Interactive Texas Hold’em calculator with editable hole cards, board, exact counts and timings](preview.png)

## Try it

With Node.js 22.18+ and npm, run `npm ci` and `npm run dev`. Open the local link Vite prints. Choose any card to change it, deal the next street or change the player count. All calculations run in the browser. No database, API key or table generation is required.

## One hand, four measurements

A♠ K♠ against one opponent. The flop is Q♠ 7♥ 2♦, the turn J♣ and the river 9♠. The final board leaves ace high. The engine counts a shared first place as a tie. Opponent hands and unseen boards are uniformly distributed without replacement.

| Stage | Wins | Ties | Losses | Win % | Median | p95 |
|---|---:|---:|---:|---:|---:|---:|
| Preflop | 1,389,004,215 | 34,610,976 | 673,957,209 | 66.22% | 0.077 µs | 0.193 µs |
| Flop | 615,678 | 10,976 | 443,536 | 57.53% | 15.987 ms | 16.831 ms |
| Turn | 24,241 | 396 | 20,903 | 53.23% | 0.537 ms | 0.700 ms |
| River | 356 | 9 | 625 | 35.96% | 0.013 ms | 0.015 ms |

[Measured results](timings.txt) on macOS arm64, Node 23.4.0. Run `npm run benchmark` for 31 timed batches after one warm-up per street. The preflop figure averages 10,000 calls per batch and the river averages 100. Flop and turn use one call per batch. The UI averages preflop lookups over a short batch to accommodate browser clock precision. These are engine timings on a fixed input. Browser startup, loading tables, worker messaging and rendering take additional time.

## Where the speed comes from

- **Before the flop** the C++ generator groups 1,326 starting pairs into 169 classes by rank and suitedness. It counts boards once per suit symmetry, weighting each class by its multiplicity. A separate table handles a single visible board card.
- **At showdown** the original [five-card CSV](hand_rankings.csv) supplies the rank order. The compiler converts it into 49,205 legal seven-card rank patterns and a flush lookup. The old cumulative frequency column is ignored because it cannot account for the visible cards.
- **With three players** and at least two known community cards, count compatible pairs of opponent hands. Subtract pairs sharing a card. Count outright wins first, then subtract those wins from all non-losing combinations to get ties.
- **Estimates** are limited to three players with fewer than two community cards and all tables with four to ten players. A repeatable Monte Carlo sample deals all opponents from the same remaining deck. The UI labels these results as estimates and exposes the trial count.

## Verify or rebuild

Run `npm run verify` to check all starting pairs and single-card lookups, compare 20,000 seven-card rankings with independent five-card subset evaluation and verify three-player river counts by exhaustive search.

The generated files are committed. To rebuild them with Python 3 and a C++17 compiler, run from the repository root.

```sh
python3 compile_ranks.py
c++ -std=c++17 -O3 generate.cpp -o generate
./generate > preflop.json
npm run verify
```
