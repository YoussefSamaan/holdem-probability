# Texas Hold’em Probability Engine

How fast can you calculate the chance of winning a hand? With **two players**, A♠ K♠ wins 1,389,004,215 of 2,097,572,400 possible deals before the flop. One lookup returns the exact counts.

[Try the calculator](https://youssefsamaan.netlify.app/projects#poker) · [Benchmarks for 2–10 players](benchmarks/README.md)

![Interactive calculator with editable hole cards, board, probabilities and timing](docs/preview.png)

## When are the odds exact?

Players include you. Opponents receive uniformly random hands from the remaining deck. Everyone stays to showdown. A tie means you share first place.

| Players | Community cards shown | How the result is calculated |
|---|---|---|
| 2 | 0 or 1 | Exact lookup from precomputed counts |
| 2 or 3 | 2–5 | Exact count over every remaining board and compatible opponent hand combination |
| 3 | 0 or 1 | Monte Carlo estimate |
| 4–10 | Any | Monte Carlo estimate |

Each estimate defaults to 20,000 deals. Each deal draws the missing community cards and all opponent hands without replacement. Increasing the trial count improves precision on average and takes more time.

## Run it

**Browser** · With Node.js 22.18+ and npm, run `npm ci` and `npm run dev` from the repository root. Open the local URL, select your cards and change the player count.

**Python** · Use Python 3.10+ with the standard library. Enter two hole cards followed by up to five board cards. Suits are `s`, `h`, `d` and `c`.

```sh
python3 -m holdem As Ks
python3 -m holdem As Ks Qs 7h 2d --players 3
python3 -m holdem As Ks Qs 7h 2d --players 8 --trials 20000
```

```python
from holdem import odds

hand = odds(["As", "Ks", "Qs", "7h", "2d"], players=2)
win, tie, loss = hand.probabilities
print(f"{win:.2%} wins across {hand.total:,} deals")  # 57.53% wins across 1,070,190 deals
```

## Code guide

| Directory | Where to start |
|---|---|
| [web/](web/) | [TypeScript engine](web/poker.ts), [interactive UI](web/PokerDemo.tsx), worker and HTML |
| [holdem/](holdem/) | [Python engine](holdem/engine.py), command line, tests and benchmark |
| [data/](data/) | Original five-card rankings and the shared lookup tables |
| [tools/](tools/) | [Python rank compiler](tools/compile_ranks.py) and [C++ opening table generator](tools/generate.cpp) |
| [benchmarks/](benchmarks/) | Timing report and raw results for both implementations |

The original poker bot used Python. The AI-generated C++ tool runs offline to build tables for both calculators. It groups 1,326 starting pairs into 169 classes by rank and suitedness. The rank compiler turns 7,462 hand ranks into 49,205 seven-card rank patterns and a flush lookup.

## Verify or rebuild

Use `python3 -m unittest` and `npm run verify` to check the engines. The TypeScript checks cover all starting hands and single-card lookups, 20,000 independent ranking comparisons and exhaustive three-player river cases.

The generated files are included. To rebuild them from the repository root with Python and a C++17 compiler, run

```sh
python3 tools/compile_ranks.py
c++ -std=c++17 -O3 tools/generate.cpp -o generate
(cd data && ../generate > preflop.json)
npm run verify
```
