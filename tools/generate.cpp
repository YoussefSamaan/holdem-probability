// From the repo root: c++ -std=c++17 -O3 tools/generate.cpp -o generate
// Run in the data directory: (cd data && ../generate > preflop.json)
#include <algorithm>
#include <array>
#include <cassert>
#include <fstream>
#include <iostream>
#include <string>
#include <unordered_map>
using namespace std;
using U = unsigned long long;
int primes[] = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41};
unordered_map<U, int> rankMap[2];
int flushRank[8192];
int best(U key, int n, bool flush) {
  auto &m = rankMap[flush];
  auto it = m.find(key);
  if (it != m.end())
    return it->second;
  assert(n > 5);
  int r = 9999;
  for (int p : primes)
    if (key % p == 0)
      r = min(r, best(key / p, n - 1, flush));
  return m[key] = r;
}
struct Pair {
  int a, b, rank;
};
U totals[169][3] = {};
U partial[169 * 39][4] = {};
int boards = 0;
void countBoard(int *cards) {
  int masks[4] = {};
  U product = 1;
  for (int i = 0; i < 5; i++) {
    int c = cards[i];
    masks[c / 13] |= 1 << (c % 13);
    product *= primes[c % 13];
  }
  // Suit permutations preserve probability. Visit one representative per orbit.
  if (!is_sorted(masks, masks + 4))
    return;
  int weight = 24;
  for (int i = 0, j; i < 4; i = j) {
    for (j = i + 1; j < 4 && masks[i] == masks[j]; j++)
      ;
    for (int k = 2; k <= j - i; k++)
      weight /= k;
  }
  boards += weight;
  int suit = -1;
  for (int s = 0; s < 4; s++)
    if (__builtin_popcount(masks[s]) >= 3)
      suit = s;
  int left[47], n = 0;
  for (int i = 0; i < 52; i++)
    if (!(masks[i / 13] & (1 << (i % 13))))
      left[n++] = i;
  Pair hands[1081];
  int h = 0;
  for (int i = 0; i < n; i++)
    for (int j = 0; j < i; j++) {
      int a = left[i], b = left[j];
      int r = best(product * primes[a % 13] * primes[b % 13], 7, false);
      if (suit >= 0) {
        int mask = masks[suit];
        if (a / 13 == suit)
          mask |= 1 << (a % 13);
        if (b / 13 == suit)
          mask |= 1 << (b % 13);
        r = min(r, flushRank[mask]);
      }
      hands[h++] = {a, b, r};
    }
  sort(hands, hands + h, [](Pair a, Pair b) { return a.rank < b.rank; });
  // Count stronger and equal hands, excluding opponents sharing either hole
  // card.
  int seen[52] = {};
  for (int i = 0, j; i < h; i = j) {
    int tied[52] = {};
    for (j = i; j < h && hands[j].rank == hands[i].rank; j++) {
      tied[hands[j].a]++;
      tied[hands[j].b]++;
    }
    for (int k = i; k < j; k++) {
      int a = hands[k].a, b = hands[k].b;
      int loss = i - seen[a] - seen[b], tie = j - i - tied[a] - tied[b] + 1;
      int x = a % 13, y = b % 13;
      if ((a / 13 == b / 13 && x < y) || (a / 13 != b / 13 && x > y))
        swap(x, y);
      auto &v = totals[13 * x + y];
      v[0] += (990 - loss - tie) * weight;
      v[1] += tie * weight;
      v[2] += loss * weight;
      // Each community card can be the single revealed card. Distinguish
      // whether it matches the suit of the high card, low card or neither.
      for (int q = 0; q < 5; q++) {
        int c = cards[q], suit = c / 13;
        int group = 0;
        if (suit == a / 13 || suit == b / 13)
          group = (suit == a / 13 ? a % 13 : b % 13) == max(x, y) ? 1 : 2;
        auto &r = partial[(13 * x + y) * 39 + 3 * (c % 13) + group];
        r[0] += (990 - loss - tie) * weight;
        r[1] += tie * weight;
        r[2] += loss * weight;
        r[3] += weight;
      }
    }
    for (int k = i; k < j; k++) {
      seen[hands[k].a]++;
      seen[hands[k].b]++;
    }
  }
}
int main() {
  ifstream in("hand_rankings.csv");
  string line;
  int rank = 0;
  while (getline(in, line)) {
    int f = line[line.rfind(',') - 1] - '0';
    rankMap[f][stoull(line)] = ++rank;
  }
  assert(rank == 7462);
  for (int m = 0; m < 8192; m++) {
    flushRank[m] = 9999;
    int n = __builtin_popcount(m);
    if (n < 5 || n > 7)
      continue;
    U key = 1;
    for (int i = 0; i < 13; i++)
      if (m & (1 << i))
        key *= primes[i];
    flushRank[m] = best(key, n, true);
  }
  for (int a = 0; a < 52; a++)
    for (int b = 0; b < a; b++)
      for (int c = 0; c < b; c++)
        for (int d = 0; d < c; d++)
          for (int e = 0; e < d; e++) {
            int cards[] = {a, b, c, d, e};
            countBoard(cards);
          }
  assert(boards == 2598960);
  cout << "[\n";
  U wins = 0, losses = 0;
  for (int i = 0; i < 169; i++) {
    int mult = i / 13 == i % 13 ? 6 : i / 13 > i % 13 ? 4 : 12;
    auto &v = totals[i];
    wins += v[0];
    losses += v[2];
    for (U k : v)
      assert(k % mult == 0);
    assert((v[0] + v[1] + v[2]) / mult == 2097572400ULL);
    cout << "[" << v[0] / mult << "," << v[1] / mult << "," << v[2] / mult
         << "]" << (i == 168 ? "\n" : ",\n");
  }
  assert(wins == losses);
  ofstream partialOut("onecard.json");
  partialOut << "[";
  for (int i = 0; i < 169 * 39; i++) {
    auto &r = partial[i];
    if (i)
      partialOut << ",";
    if (!r[3]) {
      partialOut << "null";
      continue;
    }
    assert(r[3] % 211876 == 0);
    U mult = r[3] / 211876; // C(49,4) boards per fixed three cards
    assert((r[0] + r[1] + r[2]) == mult * 209757240ULL);
    assert(r[0] % mult == 0 && r[1] % mult == 0 && r[2] % mult == 0);
    partialOut << "[" << r[0] / mult << "," << r[1] / mult << "," << r[2] / mult
               << "]";
  }
  partialOut << "]\n";
  cout << "]\n";
}
