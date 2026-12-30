/* Dependency-free tests of the actual booking script with a simulated DOM.
 * Run: node tests/booking.test.js
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const script = fs.readFileSync(path.join(root, "js", "booking.js"), "utf8");
const fields = ["name", "phone", "date", "guests"];

let focused = null;
class Element extends EventTarget {
    constructor(id) {
        super();
        this.id = id;
        this.value = "";
        this.hidden = true;
        this.textContent = "";
        this.attributes = {};
    }
    setAttribute(name, value) { this.attributes[name] = value; }
    removeAttribute(name) { delete this.attributes[name]; }
    getAttribute(name) { return this.attributes[name] ?? null; }
    focus() { focused = this.id; }
    input(value) {
        this.value = value;
        this.dispatchEvent(new Event("input"));
    }
}

const elements = new Map();
for (const match of html.matchAll(/id="([^"]+)"/g)) {
    assert.ok(!elements.has(match[1]), "Duplicate ID: " + match[1]);
    elements.set(match[1], new Element(match[1]));
}
const get = id => {
    assert.ok(elements.has(id), "Missing HTML ID: " + id);
    return elements.get(id);
};
const document = { getElementById: get };
assert.match(html, /<script src="js\/booking\.js" defer><\/script>/);
for (const [field, type] of [["name", "text"], ["phone", "tel"], ["date", "date"], ["guests", "number"]]) {
    assert.match(html, new RegExp('<label for="booking-' + field + '"'));
    assert.match(html, new RegExp('<input[^>]*id="booking-' + field + '"[^>]*type="' + type + '"[^>]*required'));
    assert.ok(elements.has(field + "-error"));
}
assert.match(html, /<label for="booking-note"/);
assert.match(html, /<textarea id="booking-note"/);
vm.runInNewContext(script, { document }, { filename: "js/booking.js" });

function submit() {
    const event = new Event("submit", { cancelable: true });
    get("booking-form").dispatchEvent(event);
    assert.equal(event.defaultPrevented, true, "Submission must never navigate or send data.");
}
function set(values) {
    Object.entries(values).forEach(([field, value]) => get("booking-" + field).input(value));
}
function checkErrors(expected) {
    for (const field of fields) {
        const invalid = expected.includes(field);
        assert.equal(get(field + "-error").hidden, !invalid, field + " error hidden");
        assert.equal(get("booking-" + field).getAttribute("aria-invalid"), invalid ? "true" : null);
        assert.equal(Boolean(get(field + "-error").textContent), invalid);
    }
}
const today = get("booking-date").min;
assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(today));
assert.equal(get("booking-form").hidden, false);

submit();
checkErrors(fields);
assert.equal(focused, "booking-name");
assert.equal(get("booking-confirmation").hidden, true);
console.log("PASS: All four required fields reject blanks; inline errors and focus.");

const valid = { name: "Demo Guest", phone: "+92 300 1234567", date: today, guests: "4", note: "" };
const cases = [
    ["name", "   "],
    ["phone", "abc123"],
    ["phone", "123456789"],
    ["phone", "1234567890123456"],
    ["phone", "0300+1234567"],
    ["phone", "0000000000"],
    ["date", "2000-01-01"],
    ["date", "2099-02-30"],
    ["guests", "0"],
    ["guests", "13"],
    ["guests", "1.5"],
    ["guests", "not a number"]
];
for (const [field, invalid] of cases) {
    set({ ...valid, [field]: invalid });
    submit();
    checkErrors([field]);
    assert.equal(get("booking-confirmation").hidden, true);
    assert.equal(focused, "booking-" + field);
    console.log("PASS: Invalid " + field + " (" + JSON.stringify(invalid) + ") rejected.");
}

set(valid);
submit();
checkErrors([]);
assert.equal(get("booking-confirmation").hidden, false);
assert.equal(get("summary-name").textContent, "Demo Guest");
assert.equal(get("summary-phone").textContent, "+92 300 1234567");
assert.equal(get("summary-guests").textContent, "4 guests");
assert.ok(get("summary-date").textContent);
assert.equal(get("summary-note-row").hidden, true);
assert.equal(focused, "booking-confirmation");
console.log("PASS: Today's date and valid phone accepted; optional blank note omitted.");

set({ guests: "1", phone: "0300-1234567", note: "Window seat, please." });
assert.equal(get("booking-confirmation").hidden, true);
submit();
checkErrors([]);
assert.equal(get("summary-guests").textContent, "1 guest");
assert.equal(get("summary-note").textContent, "Window seat, please.");
assert.equal(get("summary-note-row").hidden, false);
set({ guests: "12", date: "2099-01-01", note: "<b>Demo text</b>" });
submit();
assert.equal(get("booking-confirmation").hidden, false);
assert.equal(get("summary-guests").textContent, "12 guests");
assert.equal(get("summary-note").textContent, "<b>Demo text</b>");
console.log("PASS: Guest bounds 1 and 12, future dates, note, safe text and repeat submission.");

set({ guests: "13" });
submit();
checkErrors(["guests"]);
set({ guests: "5" });
checkErrors([]);
assert.equal(get("booking-confirmation").hidden, true);
submit();
assert.equal(get("booking-confirmation").hidden, false);
console.log("PASS: Correcting an invalid field clears its error; a new success is shown only after submission.");
console.log("All booking validation and simulated DOM tests passed.");
