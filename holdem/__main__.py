"""Calculate win, tie and loss counts against random opponents."""

import argparse
from time import perf_counter

from . import odds


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cards", nargs="+", help="Hole cards then board, e.g. As Ks Qs 7h 2d")
    parser.add_argument("--players", type=int, default=2, help="Including you (2–10)")
    parser.add_argument("--trials", type=int, default=20_000, help="Sampled cases only")
    parser.add_argument("--seed", type=int, default=0)
    args = parser.parse_args()
    start = perf_counter()
    try:
        result = odds(**vars(args))
    except ValueError as error:
        parser.error(str(error))
    elapsed = (perf_counter() - start) * 1000
    mode = "Exact" if result.exact else "Estimate"
    print(f"{mode} ({result.method}) · {result.total:,} outcomes · {elapsed:.3f} ms")
    counts = (result.wins, result.ties, result.losses)
    for label, count, p in zip(("Win", "Tie", "Loss"), counts, result.probabilities):
        print(f"{label:4}  {p:8.4%}  {count:>14,}")
