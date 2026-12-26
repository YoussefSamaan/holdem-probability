// Cards are indexed by suit, then by rank from deuce to ace.
export const ranks = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
  "A",
];
export const suits = ["♠", "♥", "♦", "♣"];
export const deck = Array.from({ length: 52 }, (_, i) => i);

export function deal() {
  const remaining = deck.slice();
  return Array.from(
    { length: 7 },
    () => remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0],
  );
}

function straightHigh(values: number[]) {
  let run = 0;
  for (let rank = 14; rank >= 1; rank--) {
    run = values.includes(rank === 1 ? 14 : rank) ? run + 1 : 0;
    if (run === 5) return rank + 4;
  }
  return 0;
}

// Put the category above five base-15 digits so kickers break ties in order.
function score(category: number, values: number[]) {
  let result = category;
  for (let i = 0; i < 5; i++) result = result * 15 + (values[i] ?? 0);
  return result;
}

export function handScore(cards: number[]) {
  const counts = Array<number>(15).fill(0);
  const bySuit: number[][] = [[], [], [], []];
  for (const card of cards) {
    const rank = 2 + (card % 13);
    counts[rank]++;
    bySuit[Math.floor(card / 13)].push(rank);
  }
  const values: number[] = [],
    pairs: number[] = [];
  let four = 0,
    three = 0;
  for (let r = 14; r >= 2; r--) {
    if (counts[r]) values.push(r);
    if (counts[r] === 4) four = r;
    else if (counts[r] === 3 && !three) three = r;
    else if (counts[r] >= 2) pairs.push(r);
  }
  const flush = bySuit.find((group) => group.length >= 5);
  const straightFlush = flush && straightHigh(flush);
  if (straightFlush) return score(8, [straightFlush]);
  if (four) return score(7, [four, values.find((r) => r !== four)!]);
  if (three && pairs.length) return score(6, [three, pairs[0]]);
  if (flush)
    return score(
      5,
      flush.sort((a, b) => b - a),
    );
  const straight = straightHigh(values);
  if (straight) return score(4, [straight]);
  if (three)
    return score(3, [three, ...values.filter((r) => r !== three).slice(0, 2)]);
  if (pairs.length >= 2)
    return score(2, [
      pairs[0],
      pairs[1],
      values.find((r) => r !== pairs[0] && r !== pairs[1])!,
    ]);
  if (pairs.length)
    return score(1, [
      pairs[0],
      ...values.filter((r) => r !== pairs[0]).slice(0, 3),
    ]);
  return score(0, values);
}

export function handName(cards: number[]) {
  const categories = [
    "High card",
    "One pair",
    "Two pair",
    "Three of a kind",
    "Straight",
    "Flush",
    "Full house",
    "Four of a kind",
    "Straight flush",
  ];
  const value = handScore(cards);
  if (value === score(8, [14])) return "Royal flush";
  return categories[Math.floor(value / 15 ** 5)];
}

import starts from "../data/preflop.json" with { type: "json" };

export function result(
  wins: number,
  ties: number,
  losses: number,
  method: "lookup" | "enumeration" | "sample",
) {
  const total = wins + ties + losses;
  return {
    wins,
    ties,
    losses,
    total,
    method,
    exact: method !== "sample",
    win: wins / total,
    tie: ties / total,
    loss: losses / total,
  };
}

export function isExact(count: number, players: number) {
  return players === 2 || (players === 3 && count >= 4);
}

const suit = deck.map((c) => Math.floor(c / 13));
export function openingOdds(known: number[]) {
  const [a, b] = known;
  const hi = Math.max(a % 13, b % 13),
    lo = Math.min(a % 13, b % 13);
  const row = starts[suit[a] === suit[b] ? 13 * hi + lo : 13 * lo + hi];
  return result(row[0], row[1], row[2], "lookup");
}
