"""python bench/split.py Concrete_Data.xls <folder>   (needs xlrd)

Splits the public data in two for bench/uci.ts: uci-dev.json to design with, uci-held.json to score once.
Mixes are split by a hash of their recipe, before anyone looks at a strength. Prints counts only.
"""
import collections, hashlib, json, sys
import xlrd

sheet = xlrd.open_workbook(sys.argv[1]).sheet_by_index(0)
mixes = collections.defaultdict(lambda: collections.defaultdict(list))
for r in range(1, sheet.nrows):
    v = sheet.row_values(r)
    mixes[tuple(round(x, 1) for x in v[:7])][int(v[7])].append(v[8])
out = {"dev": [], "held": []}
for k in sorted(mixes):
    part = "held" if int(hashlib.sha256(repr(k).encode()).hexdigest(), 16) % 2 else "dev"
    out[part].append({"mix": k, "breaks": {a: sum(x) / len(x) for a, x in sorted(mixes[k].items())}, "n": {a: len(x) for a, x in mixes[k].items()}})
for part, rows in out.items():
    json.dump(rows, open(f"{sys.argv[2]}/uci-{part}.json", "w"))
    print(part, len(rows), "mixes")
