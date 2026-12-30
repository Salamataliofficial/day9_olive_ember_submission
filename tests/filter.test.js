/*
 * Dependency-free repeat-click test for Day 6.
 * Run: node tests/filter.test.js
 * This runs the site's actual main.js with a small simulated DOM populated
 * from index.html. Use a browser for final visual and tap-target checks.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "css", "style.css"), "utf8");
const script = fs.readFileSync(path.join(root, "js", "main.js"), "utf8");

function attributes(tag) {
    return Object.fromEntries(
        Array.from(tag.matchAll(/([\w-]+)="([^"]*)"/g), match => [match[1], match[2]])
    );
}

// Use the real HTML declarations rather than a duplicate menu dataset.
class Button extends EventTarget {
    constructor(tag) {
        super();
        this.attributes = attributes(tag);
        this.dataset = { filter: this.attributes["data-filter"] };
    }

    setAttribute(name, value) {
        this.attributes[name] = value;
    }

    getAttribute(name) {
        return this.attributes[name];
    }

    click() {
        this.dispatchEvent(new Event("click"));
    }
}

const buttons = [...html.matchAll(/<button\b[^>]*class="filter-button"[^>]*>/g)]
    .map(match => new Button(match[0]));
const cards = [...html.matchAll(/(<article\b[^>]*class="menu-card"[^>]*>)([\s\S]*?)<\/article>/g)]
    .map(match => ({
        dataset: { category: attributes(match[1])["data-category"] },
        name: match[2].match(/<h3>([^<]+)<\/h3>/)[1],
        hidden: /\bhidden\b/.test(match[1])
    }));

const filterControls = { hidden: true };
const filterStatus = { textContent: "" };

const document = {
    getElementById(id) {
        if (id === "menu-filter") return filterControls;
        if (id === "menu-filter-status") return filterStatus;
        throw new Error("Unexpected element ID: " + id);
    },
    querySelectorAll(selector) {
        if (selector === ".filter-button") return buttons;
        if (selector === ".menu-card[data-category]") return cards;
        throw new Error("Unexpected selector: " + selector);
    }
};

assert.match(html, /<script src="js\/main\.js" defer><\/script>/);
assert.match(css, /\.menu-card\[hidden\]\s*\{\s*display:\s*none/);
assert.match(css, /\.filter-button\[aria-pressed="true"\]\s*\{/);
assert.deepEqual(buttons.map(b => b.dataset.filter), ["all", "starters", "mains", "desserts"]);
assert.ok(buttons.every(b => b.getAttribute("type") === "button"));
assert.equal(cards.length, 6);
assert.ok(cards.every(c => !c.hidden), "Without JS all dishes are visible");

const expected = {
    all: [
        "Garden Herb Pasta", "Ember-Grilled Chicken", "Roasted Garden Bowl",
        "Smoky Beef Sliders", "Citrus Feta Salad", "Honey Citrus Tart"
    ],
    starters: ["Roasted Garden Bowl", "Citrus Feta Salad"],
    mains: ["Garden Herb Pasta", "Ember-Grilled Chicken", "Smoky Beef Sliders"],
    desserts: ["Honey Citrus Tart"]
};

vm.runInNewContext(script, { document }, { filename: "js/main.js" });

function check(category) {
    const visible = cards.filter(card => !card.hidden).map(card => card.name);
    assert.deepEqual(visible, expected[category]);
    assert.equal(filterStatus.textContent, "Showing " + expected[category].length + " of 6 dishes");
    assert.deepEqual(
        buttons.filter(button => button.getAttribute("aria-pressed") === "true")
            .map(button => button.dataset.filter),
        [category]
    );
    assert.equal(cards.length, 6);
}

assert.equal(filterControls.hidden, false);
check("all");
console.log("PASS: Initial All state, six dishes, active highlight and visible filter controls.");

const sequence = ["starters", "mains", "desserts", "all",
                  "desserts", "mains", "starters", "all"];
sequence.forEach(function (category, index) {
    buttons.find(button => button.dataset.filter === category).click();
    check(category);
    console.log("PASS: Click " + (index + 1) + " (" + category + ") — " +
        expected[category].length + " visible; correct active button and count.");
});

// Extra check: repeatedly clicking an already-active filter must not toggle it off.
buttons.find(button => button.dataset.filter === "all").click();
check("all");
buttons.find(button => button.dataset.filter === "all").click();
check("all");

console.log("PASS: Same-filter repeat clicks and full-menu restoration.");
console.log("All four category buttons passed at least two simulated click tests.");
