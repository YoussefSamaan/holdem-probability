# Texas Hold’em Probability Engine

How fast can you calculate the chance of winning a hand? Against one random opponent, **A♠ K♠ wins 1,389,004,215 of 2,097,572,400 possible deals** before the flop. The app retrieves those counts in a single lookup.

[Portfolio](https://youssefsamaan.netlify.app/projects#poker) · [Python](holdem.py) · [TypeScript](poker.ts) · [Benchmarks](BENCHMARKS.md)

![Interactive Texas Hold’em calculator with editable hole cards, board, exact counts and timings](preview.png)

## Python

Use Python 3.10+ with the standard library. Enter your two cards first, followed by up to five community cards. Use `s`, `h`, `d` and `c` for suits. The player count includes you.

```sh
python3 holdem.py As Ks
python3 holdem.py As Ks Qs 7h 2d
python3 holdem.py As Ks Qs 7h 2d Jc 9s --players 3
```

```python
from holdem import odds

hand = odds(["As", "Ks", "Qs", "7h", "2d"])
win, tie, loss = hand.probabilities
print(f"{win:.2%} wins across {hand.total:,} deals")  # 57.53% wins across 1,070,190 deals
```

## Browser

With Node.js 22.18+ and npm, run `npm ci` and `npm run dev`. Open the local link Vite prints. Choose any card to change it, deal the next street or change the player count. All calculations run in the browser. No database, API key or table generation is required.

On the example flop, the TypeScript engine counted all 1,070,190 outcomes in a median **15.99 ms** under Node.js. See [measurements and methodology](BENCHMARKS.md) for both implementations.

## Where the speed comes from

Both calculators assume random opponents, no folds and cards dealt without replacement. A shared first place counts as a tie. Heads-up results are exact for every board size. The original poker bot used Python. This standalone project adds an AI-generated [C++ tool](generate.cpp) for offline table generation. Both calculators run directly from the included tables.


- **Before the flop** the C++ generator groups 1,326 starting pairs into 169 classes by rank and suitedness. It counts boards once per suit symmetry, weighting each class by its multiplicity. A separate table handles a single visible board card.
- **At showdown** the original [five-card CSV](hand_rankings.csv) supplies the rank order. The compiler converts it into 49,205 legal seven-card rank patterns and a flush lookup. The old cumulative frequency column is ignored because it cannot account for the visible cards.
- **With three players** and at least two known community cards, count compatible pairs of opponent hands. Subtract pairs sharing a card. Count outright wins first, then subtract those wins from all non-losing combinations to get ties.
- **Estimates** are limited to three players with fewer than two community cards and all tables with four to ten players. A repeatable Monte Carlo sample deals all opponents from the same remaining deck. The UI labels these results as estimates and exposes the trial count.

## Verify or rebuild

Run `python3 -m unittest` for the Python calculator. Run `npm run verify` to check all starting pairs and single-card lookups, compare 20,000 seven-card rankings with independent five-card subset evaluation and verify three-player river counts by exhaustive search.

The generated files are committed. To rebuild them with Python 3 and a C++17 compiler, run from the repository root.

```sh
python3 compile_ranks.py
c++ -std=c++17 -O3 generate.cpp -o generate
./generate > preflop.json
npm run verify
```
