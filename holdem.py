"""Texas Hold'em win, tie and loss counts against random opponents."""

import argparse
import json
import random
from dataclasses import dataclass
from itertools import combinations
from math import comb
from pathlib import Path
from time import perf_counter


def _load(name):
    return json.loads(Path(__file__).with_name(name).read_text(encoding="utf-8"))


_STARTS = _load("preflop.json")
_ONE_CARD = _load("onecard.json")
_ranks = _load("ranks.json")
_LOW, _HIGH = dict(_ranks["low"]), dict(_ranks["high"])
_VALUES, _FLUSHES = _ranks["values"], _ranks["flushes"]
_DECK = range(52)
_POWER = tuple(5 ** (card % 13) for card in _DECK)
_MASKS = tuple(tuple(1 << (c % 13) if c // 13 == suit else 0 for c in _DECK)
               for suit in range(4))


@dataclass(frozen=True)
class Result:
    wins: int
    ties: int
    losses: int
    method: str

    @property
    def total(self):
        return self.wins + self.ties + self.losses

    @property
    def exact(self):
        return self.method != "sample"

    @property
    def probabilities(self):
        """Win, tie and loss as fractions of all outcomes."""
        return tuple(n / self.total for n in (self.wins, self.ties, self.losses))


def _parse(card):
    token = card.strip().upper()
    if token.startswith("10"):
        token = "T" + token[2:]
    if len(token) != 2 or token[0] not in "23456789TJQKA" or token[1] not in "SHDC":
        raise ValueError(f"Invalid card {card!r}. Use As, 10h, Td or 2c.")
    return 13 * "SHDC".index(token[1]) + "23456789TJQKA".index(token[0])


def _lookup(a, b, board):
    # Suited and offsuit hands use opposite halves of the 13 by 13 grid.
    high, low = sorted((a % 13, b % 13), reverse=True)
    suited = a // 13 == b // 13
    index = high * 13 + low if suited else low * 13 + high
    if not board:
        return Result(*_STARTS[index], "lookup")

    c, = board
    group = 0
    for card in (a, b):
        if card // 13 == c // 13:
            group = 1 if suited or card % 13 == high else 2
    return Result(*_ONE_CARD[index * 39 + (c % 13) * 3 + group], "lookup")


def _scorer(board):
    # Each rank occupies one base-five digit. Split after seven digits to
    # index two compact tables instead of allocating 5**13 entries.
    base = sum(_POWER[c] for c in board)
    suits = [0] * 4
    for c in board:
        suits[c // 13] |= 1 << (c % 13)
    # Only a suit appearing three or more times can make a flush.
    mask = max(suits, key=int.bit_count)
    bits = _MASKS[suits.index(mask)] if mask.bit_count() >= 3 else None

    def rank(a, b):
        if bits:
            flush = _FLUSHES[mask | bits[a] | bits[b]]
            if flush:
                return flush
        upper, lower = divmod(base + _POWER[a] + _POWER[b], 5 ** 7)
        return _VALUES[_LOW[lower] + _HIGH[upper]]

    return rank


def _enumerate(a, b, board, remaining, players):
    wins = ties = 0
    for runout in combinations(remaining, 5 - len(board)):
        rank = _scorer(board + runout)
        hero = rank(a, b)
        free = (c for c in remaining if c not in runout)
        weaker = safe = 0
        blocked_wins = blocked_safe = 0
        if players == 3:
            beaten_by_card = [0] * 52
            safe_by_card = [0] * 52
        for i, j in combinations(free, 2):
            other = rank(i, j)
            if other < hero:
                continue
            safe += 1
            if other > hero:
                weaker += 1
            if players == 3:
                # Two different hands overlap in at most one card. Subtract
                # each incompatible pair once, when seeing its second hand.
                blocked_safe += safe_by_card[i] + safe_by_card[j]
                safe_by_card[i] += 1
                safe_by_card[j] += 1
                if other > hero:
                    blocked_wins += beaten_by_card[i] + beaten_by_card[j]
                    beaten_by_card[i] += 1
                    beaten_by_card[j] += 1
        if players == 3:
            weaker = comb(weaker, 2) - blocked_wins
            safe = comb(safe, 2) - blocked_safe
        wins += weaker
        ties += safe - weaker

    per_board = comb(45, 2)
    if players == 3:
        per_board = per_board * comb(43, 2) // 2
    total = comb(len(remaining), 5 - len(board)) * per_board
    return Result(wins, ties, total - wins - ties, "enumeration")


def odds(cards, players=2, *, trials=20_000, seed=0):
    """Pass two hole cards then 0–5 board cards. Players includes you."""
    known = tuple(map(_parse, cards))
    if not 2 <= len(known) <= 7 or len(set(known)) != len(known):
        raise ValueError("Supply 2 to 7 distinct cards")
    if type(players) is not int or not 2 <= players <= 10:
        raise ValueError("Choose 2 to 10 players")
    if type(trials) is not int or trials < 1:
        raise ValueError("Choose a positive integer for trials")

    a, b = known[:2]
    board = known[2:]
    if players == 2 and len(board) <= 1:
        return _lookup(a, b, board)

    remaining = [c for c in _DECK if c not in known]
    if players == 2 or (players == 3 and len(board) >= 2):
        return _enumerate(a, b, board, remaining, players)

    rng = random.Random(seed)
    wins = ties = 0
    missing = 5 - len(board)
    size = missing + 2 * (players - 1)
    fixed_rank = _scorer(board) if not missing else None
    for _ in range(trials):
        draw = rng.sample(remaining, size)
        rank = fixed_rank or _scorer(board + tuple(draw[:missing]))
        hero = rank(a, b)
        best = min(rank(draw[i], draw[i + 1]) for i in range(missing, size, 2))
        wins += hero < best
        ties += hero == best
    return Result(wins, ties, trials - wins - ties, "sample")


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
