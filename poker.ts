// Cards are indexed by suit, then by rank from deuce to ace.
export const ranks = ["2","3","4","5","6","7","8","9","10","J","Q","K","A"];
export const suits = ["♠","♥","♦","♣"];
const deck = Array.from({ length: 52 }, (_, i) => i);

export function deal() {
  const remaining = deck.slice();
  return Array.from({ length: 7 }, () =>
    remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0]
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
    const rank = 2 + card % 13;
    counts[rank]++;
    bySuit[Math.floor(card / 13)].push(rank);
  }
  const values: number[] = [], pairs: number[] = [];
  let four = 0, three = 0;
  for (let r = 14; r >= 2; r--) {
    if (counts[r]) values.push(r);
    if (counts[r] === 4) four = r;
    else if (counts[r] === 3 && !three) three = r;
    else if (counts[r] >= 2) pairs.push(r);
  }
  const flush = bySuit.find(group => group.length >= 5);
  const straightFlush = flush && straightHigh(flush);
  if (straightFlush) return score(8, [straightFlush]);
  if (four) return score(7, [four, values.find(r => r !== four)!]);
  if (three && pairs.length) return score(6, [three, pairs[0]]);
  if (flush) return score(5, flush.sort((a,b) => b-a));
  const straight = straightHigh(values);
  if (straight) return score(4, [straight]);
  if (three) return score(3, [three, ...values.filter(r => r !== three).slice(0,2)]);
  if (pairs.length >= 2) return score(2, [pairs[0], pairs[1], values.find(r => r !== pairs[0] && r !== pairs[1])!]);
  if (pairs.length) return score(1, [pairs[0], ...values.filter(r => r !== pairs[0]).slice(0,3)]);
  return score(0, values);
}

export function handName(cards: number[]) {
  const categories = ["High card", "One pair", "Two pair", "Three of a kind", "Straight", "Flush", "Full house", "Four of a kind", "Straight flush"];
  const value = handScore(cards);
  if (value === score(8, [14])) return "Royal flush";
  return categories[Math.floor(value / 15**5)];
}

export function odds(known: number[], players: number, runs: number) {
  if (known.length < 2 || known.length > 7 || new Set(known).size !== known.length ||
      known.some(c => !Number.isInteger(c) || c < 0 || c >= 52)) {
    throw new RangeError("Provide two hole cards and up to five board cards, all distinct.");
  }
  if (!Number.isInteger(players) || players < 2 || players > 10 || !Number.isSafeInteger(runs) || runs < 1) {
    throw new RangeError("Use 2–10 players and a positive whole number of trials.");
  }
  const remaining = deck.filter(card => !known.includes(card));
  const exact = known.length === 7 && players === 2;
  let wins = 0, ties = 0, total = 0;
  if (exact) {
    const hero = handScore(known);
    const board = known.slice(2);
    for (let i = 0; i < remaining.length; i++) {
      for (let j = i+1; j < remaining.length; j++) {
        const opponent = handScore([...board, remaining[i], remaining[j]]);
        total++;
        if (hero > opponent) wins++;
        if (hero === opponent) ties++;
      }
    }
  } else {
    // Repeatable samples keep the estimate stable when revisiting a street.
    let seed = 17 + known.length * 31 + players;
    const missing = 7 - known.length;
    const needed = missing + 2 * (players - 1);
    for (; total < runs; total++) {
      for (let i = 0; i < needed; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const j = i + Math.floor(seed / 4294967296 * (remaining.length - i));
        [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
      }
      const board = [...known.slice(2), ...remaining.slice(0, missing)];
      const hero = handScore([known[0], known[1], ...board]);
      let winners = 1;
      for (let i = missing; i < needed; i += 2) {
        const opponent = handScore([remaining[i], remaining[i+1], ...board]);
        if (opponent > hero) {
          winners = 0;
          break;
        }
        if (opponent === hero) winners++;
      }
      if (winners === 1) wins++;
      if (winners > 1) ties++;
    }
  }
  return { win: wins / total, tie: ties / total, loss: (total-wins-ties) / total,
    exact, total };
}
