"""Day 8: dependency-free source audit and WCAG contrast calculation.
Run from any directory: python tests/accessibility.test.py
This verifies markup, CSS rules, local references, file sizes and declared color
pairs; manual keyboard and visual checks are still needed in a browser.
"""
from html.parser import HTMLParser
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
CSS = (ROOT / "css/style.css").read_text(encoding="utf-8")

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []
        self.ids = {}
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.tags.append((tag, a))
        if "id" in a:
            assert a["id"] not in self.ids, f"Duplicate ID: {a['id']}"
            self.ids[a["id"]] = (tag, a)

page = Page()
page.feed(HTML)
tags, ids = page.tags, page.ids

def passed(message):
    print("PASS:", message)

assert any(t == "html" and a.get("lang") == "en" for t, a in tags)
title = re.search(r"<title>(.*?)</title>", HTML).group(1)
description = next(a["content"] for t, a in tags if t == "meta" and a.get("name") == "description")
assert "The Olive Ember" in title and "Table Booking" in title
assert 100 <= len(description) <= 160
assert sum(t == "h1" for t, a in tags) == 1
passed("Language, unique H1, descriptive page title and meta description.")

images = [a for t, a in tags if t == "img"]
assert images
sizes = {}
for image in images:
    assert "alt" in image and image["alt"].strip(), "The informative photo needs descriptive alt text."
    assert int(image["width"]) > 0 and int(image["height"]) > 0
    assert "srcset" in image and "sizes" in image
    paths = [image["src"]] + [x.strip().split()[0] for x in image["srcset"].split(",")]
    for rel in set(paths):
        asset = ROOT / rel
        assert asset.is_file() and asset.suffix == ".webp"
        assert asset.stat().st_size < 200_000
        sizes[rel] = asset.stat().st_size
passed("Every image has descriptive alt text, dimensions and responsive WebP sources.")
for name, size in sorted(sizes.items()):
    print(f"  {name}: {size:,} bytes (under 200 KB)")
assert images[0].get("fetchpriority") == "high"
passed("Above-the-fold image has high fetch priority.")

focusables = []
labels = {a.get("for") for t, a in tags if t == "label"}
for tag, a in tags:
    assert int(a.get("tabindex", "0")) <= 0, "Avoid positive tabindex."
    assert not any(key in a for key in ("onclick", "onkeydown")), "Use native controls."
    if tag == "a" and a.get("href"):
        href = a["href"]
        if href.startswith("#"):
            assert href[1:] in ids, f"Missing anchor {href}"
            assert ids[href[1:]][1].get("tabindex") == "-1", f"Anchor target must be focusable: {href}"
        focusables.append((tag, href))
    elif tag in ("button", "input", "textarea"):
        assert "disabled" not in a
        if tag in ("input", "textarea"):
            assert a["id"] in labels, f"No label: {a['id']}"
        focusables.append((tag, a.get("id", a.get("data-filter", a.get("type")))))
    for attr in ("aria-describedby", "aria-labelledby", "aria-controls"):
        for ref in a.get(attr, "").split():
            assert ref in ids, f"Missing reference: {ref}"

assert focusables[0] == ("a", "#main-content")
assert ids["main-content"][0] == "main"
assert sum(t == "button" for t, a in tags) == 5
assert sum(t in ("input", "textarea") for t, a in tags) == 5
assert re.search(r":where\(a\[href\], button, input, textarea, select, \[tabindex\]\):focus-visible\s*\{[^}]*outline: 3px solid var\(--color-focus\)", CSS)
assert "--color-focus: var(--color-neutral)" in CSS and "--color-focus: var(--color-primary)" in CSS
assert ".skip-link:focus" in CSS and "transform: translateY(0)" in CSS
assert "prefers-reduced-motion: reduce" in CSS
assert "forced-colors: active" in CSS
assert "text-decoration: underline" in re.search(r'\.filter-button\[aria-pressed="true"\]\s*\{[^}]+\}', CSS).group()
passed(f"{len(focusables)} native links/controls in source order, working anchor targets, labels and valid ARIA references.")
passed("Visible 3px focus styling, keyboard skip link, non-color active indicator and reduced-motion support.")

# Parse custom properties and test actual declared CSS colors; thresholds follow
# WCAG contrast formula (4.5:1 for normal text, 3:1 for control borders).
def variable(name):
    return re.search(r"--" + name + r":\s*(#[0-9A-Fa-f]{6})", CSS).group(1)

def luminance(hex_color):
    channels = [int(hex_color[i:i+2], 16) / 255 for i in (1, 3, 5)]
    linear = [v/12.92 if v <= 0.04045 else ((v+0.055)/1.055)**2.4 for v in channels]
    return sum(a*b for a, b in zip(linear, (0.2126, 0.7152, 0.0722)))

def ratio(a, b):
    lo, hi = sorted([luminance(a), luminance(b)])
    return (hi+0.05)/(lo+0.05)

primary, neutral, paper = [variable(x) for x in ("color-primary", "color-neutral", "color-paper")]
muted, accent, bright, border = [variable(x) for x in ("color-muted", "color-accent-dark", "color-accent-light", "color-control-border")]
pairs = [
    ("Body text", primary, neutral, 4.5),
    ("Secondary text", muted, neutral, 4.5),
    ("Secondary on panel", muted, paper, 4.5),
    ("Booking note", muted, variable("color-demo-note"), 4.5),
    ("Accent on cream", accent, neutral, 4.5),
    ("Price on card", accent, paper, 4.5),
    ("Accent on dark", bright, primary, 4.5),
    ("Hero description", variable("color-hero-copy"), primary, 4.5),
    ("Button label", variable("color-white"), accent, 4.5),
    ("Button hover label", variable("color-white"), variable("color-accent-hover"), 4.5),
    ("Dish tag", variable("color-dish-tag-text"), variable("color-dish-tag-surface"), 4.5),
    ("Footer body", variable("color-footer-copy"), primary, 4.5),
    ("Footer small text", variable("color-footer-small"), primary, 4.5),
    ("Fictional address", variable("color-footer-address"), primary, 4.5),
    ("Placeholder", variable("color-placeholder"), variable("color-white"), 4.5),
    ("Input text", primary, variable("color-white"), 4.5),
    ("Input border vs panel", border, paper, 3),
    ("Input border vs input", border, variable("color-white"), 3),
    ("Filter border", border, neutral, 3),
    ("Filter hover", primary, variable("color-filter-hover"), 4.5),
    ("Active filter", paper, primary, 4.5),
    ("Error text", variable("color-error"), paper, 4.5),
    ("Error border", variable("color-error"), variable("color-error-surface"), 3),
    ("Confirmation", primary, variable("color-success-surface"), 4.5),
    ("Focus on cream", primary, neutral, 3),
    ("Focus on olive", neutral, primary, 3),
]
for label, foreground, background, threshold in pairs:
    val = ratio(foreground, background)
    assert val >= threshold, f"{label}: {val:.2f}:1 < {threshold}:1"
    print(f"PASS: {label}: {val:.2f}:1 (target {threshold:g}:1)")
passed(f"{len(pairs)} declared text, focus and control-border contrast combinations.")

scripts = [a for t, a in tags if t == "script" and "src" in a]
assert len(scripts) == 2 and all("defer" in a for a in scripts)
for script in scripts:
    assert (ROOT / script["src"]).is_file()
styles = [a for t, a in tags if t == "link" and a.get("rel") == "stylesheet"]
assert len(styles) == 1 and (ROOT / styles[0]["href"]).is_file()
assert not re.search(r'url\(\s*["\']?https?://|@import\s', CSS)
assert not re.search(r'(?:src|href)="https?://', HTML)
source_bytes = sum((ROOT / file).stat().st_size for file in ["index.html", "css/style.css", "js/main.js", "js/booking.js"])
for name, size in sorted(sizes.items()):
    print(f"  HTML + CSS + JS + {Path(name).name}: {source_bytes+size:,} bytes uncompressed")
passed("Local stylesheet, deferred local scripts, no external font or library requests.")
print("All source-level accessibility and performance checks passed.")
print("Browser keyboard traversal and live performance timing are separate manual checks.")
