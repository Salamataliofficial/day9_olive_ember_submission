"""Source-level before/after regression check, not a browser pixel comparison.

Run: python tests/compare_styles.py /path/to/day8_olive_ember_submission.zip
Checks effective declarations per selector for all breakpoint/media combinations.
"""
from itertools import product
from pathlib import Path
import re
import sys
import zipfile

ROOT = Path(__file__).resolve().parent.parent
RENAMES = {
    "brand": "header-brand", "button-link": "hero-menu-link",
    "card-topline": "menu-card-category", "card-bottom": "menu-card-price-row",
    "price": "menu-card-price", "section-note": "menu-price-note",
}

def selectors(text):
    # Commas within :where() or attribute selectors are not selector separators.
    result, start, depth = [], 0, 0
    for i, char in enumerate(text):
        if char in "([":
            depth += 1
        elif char in ")]":
            depth -= 1
        elif char == "," and depth == 0:
            result.append(text[start:i].strip())
            start = i + 1
    result.append(text[start:].strip())
    return result

def rules(source, conditions=()):
    source = re.sub(r"/\*.*?\*/", "", source, flags=re.S)
    while source.strip():
        source = source.strip()
        opening = source.index("{")
        heading = source[:opening].strip()
        depth, closing = 1, opening + 1
        while depth:
            char = source[closing]
            depth += (char == "{") - (char == "}")
            closing += 1
        body = source[opening + 1:closing - 1]
        source = source[closing:]
        if heading.startswith("@media"):
            yield from rules(body, (*conditions, heading[6:].strip()))
        else:
            declarations = [tuple(x.strip() for x in item.split(":", 1))
                            for item in body.split(";") if item.strip()]
            for selector in selectors(heading):
                yield conditions, selector, declarations

def active(condition, width, hover, motion, forced):
    if "min-width" in condition:
        return width >= int(re.search(r"min-width:\s*(\d+)px", condition)[1])
    if "hover: hover" in condition:
        return hover
    if "prefers-reduced-motion" in condition:
        return motion
    if "forced-colors" in condition:
        return forced
    raise AssertionError("Unexpected condition: " + condition)

def normalize_selector(selector):
    for before, after in RENAMES.items():
        selector = re.sub(r"\." + before + r"(?![\w-])", "." + after, selector)
    return re.sub(r"\s+", " ", selector)

def effective(source, states):
    result = {}
    for conditions, selector, properties in rules(source):
        if all(active(c, *states) for c in conditions):
            bucket = result.setdefault(normalize_selector(selector), {})
            for prop, value in properties:
                if "!important" in bucket.get(prop, "") and "!important" not in value:
                    continue
                bucket[prop] = value
    constants = result.pop(":root")
    def resolve(value):
        for _ in range(20):
            if "var(" not in value:
                break
            value = re.sub(r"var\((--[\w-]+)\)", lambda m: constants[m[1]], value)
        else:
            raise AssertionError("Unresolved/cyclic CSS variable")
        # Equivalent representations of white.
        value = re.sub(r"(?<![\w-])white(?![\w-])", "#ffffff", value)
        value = re.sub(r"#[\da-fA-F]{3,6}\b", lambda m: m[0].lower() if len(m[0]) == 7 else "#" + "".join(c*2 for c in m[0][1:].lower()), value)
        return re.sub(r"\s+", " ", value).strip()
    # New tokens may be added. Compare rendered property values and existing root
    # values used in the design, including the responsive gutter.
    result[":root original tokens"] = {name: constants[name] for name in
        ("--color-primary", "--color-control-border", "--color-focus", "--color-accent-dark",
         "--color-accent-light", "--color-neutral", "--color-paper", "--color-muted",
         "--color-rule", "--content-width", "--gutter", "--font-family")}
    return {selector: {prop: resolve(value) for prop, value in properties.items()}
            for selector, properties in result.items()}

with zipfile.ZipFile(sys.argv[1]) as previous:
    old_html = previous.read("index.html").decode()
    old_css = previous.read("css/style.css").decode()
    for before, after in RENAMES.items():
        old_html = old_html.replace('class="' + before + '"', 'class="' + after + '"')
    old_html = old_html.replace("FRESH & LIGHT", "FRESH &amp; LIGHT")
    assert old_html == (ROOT / "index.html").read_text(), "Unexpected HTML change"
    print("PASS: HTML is identical except six class renames and equivalent ampersand escaping.")
    images = [name for name in previous.namelist() if name.startswith("images/") and not name.endswith("/")]
    assert images
    for image in images:
        assert previous.read(image) == (ROOT / image).read_bytes(), image
    print(f"PASS: {len(images)} responsive image files are byte-for-byte identical.")

new_css = (ROOT / "css/style.css").read_text()
count = 0
for states in product((360, 390, 480, 481, 600, 768, 769, 1024, 1440), (False, True), (False, True), (False, True)):
    before, after = effective(old_css, states), effective(new_css, states)
    if before != after:
        for selector in sorted(before.keys() | after.keys()):
            a, b = before.get(selector, {}), after.get(selector, {})
            for prop in sorted(a.keys() | b.keys()):
                if a.get(prop) != b.get(prop):
                    print(states, selector, prop, a.get(prop), "=>", b.get(prop))
        raise AssertionError("CSS declaration difference")
    count += 1
print(f"PASS: Effective CSS selector declarations match in {count} viewport/media combinations.")
print("Scope: source declarations, not browser-computed styles or visual pixels.")
