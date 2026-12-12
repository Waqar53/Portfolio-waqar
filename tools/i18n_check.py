"""Check that a translation file matches i18n/en.json: same keys, same HTML tags, placeholders kept.

Usage: python3 tools/i18n_check.py i18n/de.json
"""
import json, re, sys

TAG = re.compile(r"</?[a-zA-Z][^>]*>")
en = json.load(open("i18n/en.json", encoding="utf-8"))
path = sys.argv[1]
try:
    tr = json.load(open(path, encoding="utf-8"))
except Exception as e:
    sys.exit(f"{path}: not valid JSON: {e}")
errors = []
missing = [k for k in en if k not in tr]
extra = [k for k in tr if k not in en]
if missing:
    errors.append(f"missing keys: {missing}")
if extra:
    errors.append(f"unknown keys: {extra}")
for k, v in en.items():
    t = tr.get(k)
    if t is None:
        continue
    if not isinstance(t, str) or not t.strip():
        errors.append(f"{k}: empty or not a string")
        continue
    if TAG.findall(v) != TAG.findall(t):
        errors.append(f"{k}: HTML tags differ\n    en: {TAG.findall(v)}\n    tr: {TAG.findall(t)}")
    if "{lang}" in v and "{lang}" not in t:
        errors.append(f"{k}: the {{lang}} placeholder is missing")
    if "<" in t.replace("<br>", "") and len(TAG.findall(t)) == 0:
        errors.append(f"{k}: stray '<'")
if errors:
    print(f"{path}: {len(errors)} problem(s)")
    print("\n".join(errors))
    sys.exit(1)
print(f"{path}: OK ({len(tr)} keys)")
