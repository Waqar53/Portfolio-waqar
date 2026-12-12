"""Build i18n/en.json (the translation source) from the data-i18n attributes in index.html."""
import json, re, sys
from html.parser import HTMLParser

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


class Extract(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.out, self.stack = {}, []  # stack of [key, depth, parts]
        self.depth = 0
        self.in_title = False
        self.title = ""

    def _emit(self, text):
        for s in self.stack:
            s[2].append(text)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if self.stack:
            self._emit(self.get_starttag_text())
        if tag == "title":
            self.in_title = True
        if tag == "meta" and a.get("name") == "description":
            self.out["meta.desc"] = a["content"]
        if "data-i18n-aria" in a:
            self.out.setdefault(a["data-i18n-aria"], a.get("aria-label", ""))
        if tag in VOID:
            return
        self.depth += 1
        if "data-i18n" in a:
            self.stack.append([a["data-i18n"], self.depth, []])

    def handle_startendtag(self, tag, attrs):
        if self.stack:
            self._emit(self.get_starttag_text())

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if tag == "title":
            self.in_title = False
        if self.stack and self.stack[-1][1] == self.depth:
            key, _, parts = self.stack.pop()
            val = re.sub(r"\s+", " ", "".join(parts)).strip()
            if key in self.out and self.out[key] != val:
                sys.exit(f"key {key!r} used with two different texts:\n  {self.out[key]}\n  {val}")
            self.out[key] = val
        elif self.stack:
            self._emit(f"</{tag}>")
        self.depth -= 1

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        self._emit(data)

    def handle_entityref(self, name):
        self._emit(f"&{name};")

    def handle_charref(self, name):
        self._emit(f"&#{name};")


p = Extract()
p.feed(open("index.html", encoding="utf-8").read())
p.out["meta.title"] = p.title.strip()
json.dump(p.out, open("i18n/en.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(p.out), "keys ->", "i18n/en.json")
