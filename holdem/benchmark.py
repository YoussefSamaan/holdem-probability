"""Run the same 36 cases as web/benchmark.mjs with preloaded tables."""

import argparse
import csv
import sys
from time import perf_counter_ns

from . import odds


def benchmark(sizes):
    cards = "As Ks Qs 7h 2d Jc 9s".split()
    out = csv.writer(sys.stdout, lineterminator="\n")
    out.writerow(["players", "stage", "method", "wins", "ties", "losses",
                  "outcomes", "median_ms", "p95_ms"])
    for players in sizes:
        for stage, count in [("Preflop", 2), ("Flop", 5), ("Turn", 6), ("River", 7)]:
            hand = cards[:count]
            expected = odds(hand, players)
            method = {"lookup": "Exact lookup", "enumeration": "Exact count",
                      "sample": "Monte Carlo"}[expected.method]
            # Batch short calls to reduce clock overhead.
            batch = 1
            if expected.method == "lookup":
                batch = 10_000
            elif expected.exact and stage == "River":
                batch = 100
            times = []
            for _ in range(31):
                checksum = 0
                start = perf_counter_ns()
                for _ in range(batch):
                    checksum += odds(hand, players).wins
                times.append((perf_counter_ns() - start) / batch / 1_000_000)
                if checksum != batch * expected.wins:
                    raise RuntimeError(f"Unstable result for {players} players on {stage}")
            times.sort()
            out.writerow([players, stage, method, expected.wins, expected.ties,
                          expected.losses, expected.total, f"{times[15]:.6f}", f"{times[29]:.6f}"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("players", type=int, nargs="*", help="Table sizes including you (2–10)")
    args = parser.parse_args()
    if any(n < 2 or n > 10 for n in args.players):
        parser.error("Choose table sizes between 2 and 10")
    benchmark(args.players or range(2, 11))
