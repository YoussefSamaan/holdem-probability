"""Time the same four heads-up hands as benchmark.mjs, after loading tables."""

from time import perf_counter_ns

from holdem import odds


def benchmark():
    cards = "As Ks Qs 7h 2d Jc 9s".split()
    print("Stage         Wins       Ties     Losses    Median ms       p95 ms")
    for stage, count, batch in [
        ("Preflop", 2, 10_000), ("Flop", 5, 1), ("Turn", 6, 1), ("River", 7, 100)
    ]:
        hand = cards[:count]
        expected = odds(hand)
        times = []
        for _ in range(31):
            checksum = 0
            start = perf_counter_ns()
            for _ in range(batch):
                checksum += odds(hand).wins
            times.append((perf_counter_ns() - start) / batch / 1_000_000)
            if checksum != batch * expected.wins:
                raise RuntimeError(f"Unstable result for {stage}")
        times.sort()
        print(f"{stage:7} {expected.wins:10} {expected.ties:10} {expected.losses:10}"
              f" {times[15]:12.6f} {times[29]:12.6f}")


if __name__ == "__main__":
    benchmark()
