import { deck, result, isExact, openingOdds } from "./cards.ts";
import data from "../data/ranks.json" with { type: "json" };
import oneCard from "../data/onecard.json" with { type: "json" };
// One base-five digit per rank (0..4 cards). Two small indexes replace a
// 5^13 table. Suit masks identify the only possible flush on a given board.
const low = new Uint16Array(78125),
  high = new Uint16Array(15625);
for (const [key, value] of data.low) low[key] = value;
for (const [key, value] of data.high) high[key] = value;
const lookup = Uint16Array.from(data.values),
  flush = Uint16Array.from(data.flushes);
const lower = deck.map((c) => 5 ** (c % 13) % 78125),
  upper = deck.map((c) => Math.floor(5 ** (c % 13) / 78125)),
  bit = deck.map((c) => 1 << (c % 13));
const suit = deck.map((c) => Math.floor(c / 13));

function scorer() {
  let l = 0,
    h = 0,
    flushSuit = -1,
    mask = 0;
  const counts = new Uint8Array(4);
  function board(cards: number[]) {
    counts.fill(0);
    l = 0;
    h = 0;
    flushSuit = -1;
    mask = 0;
    for (const c of cards) {
      l += lower[c];
      h += upper[c];
      if (++counts[suit[c]] === 3) flushSuit = suit[c];
    }
    if (flushSuit >= 0)
      for (const c of cards) if (suit[c] === flushSuit) mask |= bit[c];
  }
  function rank(a: number, b: number) {
    if (flushSuit >= 0) {
      const value =
        flush[
          mask |
            (suit[a] === flushSuit ? bit[a] : 0) |
            (suit[b] === flushSuit ? bit[b] : 0)
        ];
      if (value) return value;
    }
    return lookup[low[l + lower[a] + lower[b]] + high[h + upper[a] + upper[b]]];
  }
  return { board, rank };
}

export function showdown(cards: number[]) {
  const s = scorer();
  s.board(cards.slice(2));
  return s.rank(cards[0], cards[1]);
}

export function odds(known: number[], players = 2, runs = 20000) {
  if (
    known.length < 2 ||
    known.length > 7 ||
    new Set(known).size !== known.length ||
    known.some((c) => !Number.isInteger(c) || c < 0 || c >= 52)
  )
    throw RangeError("Invalid or duplicate cards");
  if (!Number.isInteger(players) || players < 2 || players > 10)
    throw RangeError("Choose 2 to 10 players");
  const [a, b] = known;
  if (players === 2 && known.length === 2) return openingOdds(known);
  if (players === 2 && known.length === 3) {
    const hi = Math.max(a % 13, b % 13),
      lo = Math.min(a % 13, b % 13);
    const index = suit[a] === suit[b] ? 13 * hi + lo : 13 * lo + hi;

    const c = known[2],
      matching = suit[a] === suit[c] || suit[b] === suit[c];
    const group = matching
      ? suit[a] === suit[b] || (suit[a] === suit[c] ? a % 13 : b % 13) === hi
        ? 1
        : 2
      : 0;
    const row = oneCard[index * 39 + 3 * (c % 13) + group]!;
    return result(row[0], row[1], row[2], "lookup");
  }
  const rest = deck.filter((c) => !known.includes(c)),
    board = known.slice(2),
    s = scorer();
  let wins = 0,
    ties = 0,
    total = 0;
  if (isExact(known.length, players)) {
    // Visit each unordered runout once. The last two cards are the opponent's.
    const used = new Uint8Array(rest.length);
    const beaten = new Uint8Array(52),
      safe = new Uint8Array(52);
    function complete(start: number) {
      if (board.length < 5) {
        for (let i = start; i <= rest.length - (5 - board.length); i++) {
          used[i] = 1;
          board.push(rest[i]);
          complete(i + 1);
          board.pop();
          used[i] = 0;
        }
        return;
      }
      s.board(board);
      const hero = s.rank(a, b);
      let weaker = 0,
        equal = 0,
        blockedWins = 0,
        blockedSafe = 0;
      if (players === 3) {
        beaten.fill(0);
        safe.fill(0);
      }
      for (let i = 0; i < rest.length; i++) {
        if (used[i]) continue;
        for (let j = 0; j < i; j++) {
          if (used[j]) continue;
          const other = s.rank(rest[i], rest[j]);
          if (hero > other) continue;
          if (players === 3) {
            // Each previously eligible hand sharing i or j is incompatible.
            blockedSafe += safe[i]++ + safe[j]++;
            if (hero < other) blockedWins += beaten[i]++ + beaten[j]++;
          }
          if (hero < other) weaker++;
          else equal++;
        }
      }
      if (players === 2) {
        wins += weaker;
        ties += equal;
        total += 990;
      } else {
        const winPairs = (weaker * (weaker - 1)) / 2 - blockedWins;
        const notLost = weaker + equal;
        wins += winPairs;
        ties += (notLost * (notLost - 1)) / 2 - blockedSafe - winPairs;
        total += (990 * 903) / 2;
      }
    }
    complete(0);
    return result(wins, ties, total - wins - ties, "enumeration");
  }

  // Multiway only. Draw all missing cards without replacement.
  if (!Number.isSafeInteger(runs) || runs < 1)
    throw RangeError("Invalid sample count");
  let seed = 374761393;
  const missing = 5 - board.length,
    needed = missing + 2 * (players - 1);
  for (let i = 0; i < runs; i++) {
    for (let j = 0; j < needed; j++) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const k = j + Math.floor(((seed >>> 0) / 4294967296) * (rest.length - j));
      const temp = rest[j];
      rest[j] = rest[k];
      rest[k] = temp;
    }
    for (let j = 0; j < missing; j++) board[5 - missing + j] = rest[j];
    s.board(board);
    const hero = s.rank(a, b);
    let outcome = 1;
    for (let j = missing; j < needed; j += 2) {
      const rival = s.rank(rest[j], rest[j + 1]);
      if (rival < hero) {
        outcome = -1;
        break;
      }
      if (rival === hero) outcome = 0;
    }
    if (outcome === 1) wins++;
    if (outcome === 0) ties++;
  }
  return result(wins, ties, runs - wins - ties, "sample");
}
