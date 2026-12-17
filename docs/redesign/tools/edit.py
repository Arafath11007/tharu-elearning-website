"""Exact, checked replacements. Usage: python3 edit.py FILE PAIRS.json  ([[old, new], ...])"""
import json
import sys

path, pairs = sys.argv[1], json.load(open(sys.argv[2]))
text = open(path).read()
for old, new in pairs:
    if text.count(old) != 1:
        sys.exit(f"{text.count(old)} matches for: {old[:80]}")
    text = text.replace(old, new)
open(path, "w").write(text)
print("edited", path, len(pairs))
