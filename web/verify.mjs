import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { odds, showdown } from "./poker.ts";
import { deck } from "./cards.ts";

// Independent reference: try every five-card subset using the original CSV.
const ranks = [new Map(), new Map()];
const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41];
readFileSync(new URL("../data/hand_rankings.csv", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .forEach((line, i) => {
    const [key, , flush] = line.split(",");
    ranks[+flush].set(+key, i + 1);
  });
function reference(hand) {
  let best = Infinity;
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < i; j++) {
      let key = 1,
        suits = 0;
      for (let k = 0; k < 7; k++)
        if (k !== i && k !== j) {
          key *= primes[hand[k] % 13];
          suits |= 1 << Math.floor(hand[k] / 13);
        }
      best = Math.min(
        best,
        ranks[Number((suits & (suits - 1)) === 0)].get(key),
      );
    }
  return best;
}
let seed = 8421;
const cards = deck.slice();
for (let i = 0; i < 20000; i++) {
  for (let j = 0; j < 7; j++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const k = j + Math.floor((seed / 4294967296) * (52 - j));
    [cards[k], cards[j]] = [cards[j], cards[k]];
  }
  const hand = cards.slice(0, 7);
  assert.equal(showdown(hand), reference(hand));
}
for (const a of deck)
  for (const b of deck)
    if (a < b) {
      assert.equal(odds([a, b]).total, 2097572400);
      for (const c of deck)
        if (c !== a && c !== b) assert.equal(odds([a, b, c]).total, 209757240);
    }
const sample = [12, 11, 10, 18, 26, 48, 7];
assert.equal(odds(sample.slice(0, 3)).wins, 150077828);
assert.equal(odds(sample.slice(0, 4)).wins, 11039700);
assert.equal(odds(sample.slice(0, 5)).total, 1070190);
assert.equal(odds(sample.slice(0, 6)).total, 45540);
assert.equal(odds(sample).wins, 356);
assert.throws(() => odds([12, 12]));
// Brute-force two disjoint opponent hands to verify the blocker shortcut.
for (const hand of [
  sample,
  [0, 1, 8, 9, 10, 11, 12],
  [0, 1, 2, 3, 17, 31, 45],
]) {
  const free = deck.filter((c) => !hand.includes(c));
  const pairs = [];
  for (const a of free)
    for (const b of free)
      if (a < b) pairs.push([a, b, reference([a, b, ...hand.slice(2)])]);
  const hero = reference(hand);
  let wins = 0,
    ties = 0,
    losses = 0;
  for (let i = 0; i < pairs.length; i++)
    for (let j = 0; j < i; j++) {
      const [a, b, x] = pairs[i],
        [c, d, y] = pairs[j];
      if (a === c || a === d || b === c || b === d) continue;
      const best = Math.min(x, y);
      if (hero < best) wins++;
      else if (hero === best) ties++;
      else losses++;
    }
  const actual = odds(hand, 3);
  assert.deepEqual(
    [actual.wins, actual.ties, actual.losses],
    [wins, ties, losses],
  );
}
console.log("All rank, lookup and showdown checks passed");
