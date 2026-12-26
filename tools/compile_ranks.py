"""Convert the original 5-card rankings into compact 7-card lookup tables."""
import csv
import itertools
import json
import math
from pathlib import Path

data = Path(__file__).resolve().parents[1] / "data"
primes = [2,3,5,7,11,13,17,19,23,29,31,37,41]
rank = {}
with (data / "hand_rankings.csv").open() as source:
    for i, (product, faces, flush, _) in enumerate(csv.reader(source), 1):
        values = ["23456789TJQKA".index(f) for f in faces.split()]
        assert math.prod(primes[v] for v in values) == int(product)
        rank[tuple(sorted(values)), int(flush)] = i
assert len(rank) == 7462

def groups(start, stop, size):
    for cards in itertools.combinations_with_replacement(range(start,stop),size):
        if all(cards.count(r)<=4 for r in cards):
            yield cards, sum(5**(r-start) for r in cards)

# Split the base-five histogram at rank 7. Within each size group, each
# lower histogram gets one complete row of possible upper histograms.
low, high, values = [], [], []
for size in range(8):
    cols = list(groups(7,13,7-size))
    high.extend((key,i) for i,(_,key) in enumerate(cols))
    for left,key in groups(0,7,size):
        low.append((key,len(values)))
        for right,_ in cols:
            values.append(min(rank[five,0] for five in itertools.combinations(left+right,5)))
assert len(values) == 49205
flushes = [0]*8192
for size in [5,6,7]:
    for cards in itertools.combinations(range(13),size):
        flushes[sum(1<<r for r in cards)] = min(rank[five,1] for five in itertools.combinations(cards,5))
(data / "ranks.json").write_text(json.dumps(dict(low=low,high=high,values=values,flushes=flushes),separators=(',',':'))+'\n')
