# The Olive Ember — Day 9 self-review and refactoring

## Objective

I reviewed the Day 8 HTML, CSS and JavaScript from top to bottom. My aim was to make the existing code easier to maintain without adding features or intentionally changing the design, menu, booking rules or accessibility improvements.

## Issues found and changes made

| # | Issue in Day 8 (before) | Refactoring in Day 9 (after) | Why it matters |
|---|---|---|---|
| 1 | Three separate 481px media-query blocks and four separate 769px blocks were spread through the stylesheet. | One tablet block and one desktop block, with distinct hover, reduced-motion and forced-colors blocks. | Each responsive breakpoint now has one clear place to maintain. |
| 2 | Earlier desktop rules for navigation gap, hero padding and hero headline size were overridden by later rules. | Removed the superseded declarations and kept the final effective values. | Prevents confusion about which value actually controls the page. |
| 3 | Header, hero and footer repeated background and text colours; the main sections repeated width and margin; cards and the booking panel repeated surface styles. | Grouped selectors for shared styles, retaining component-specific rules. | Common changes can be made in one place and components remain consistent. |
| 4 | Raw colour, shadow and control-size values appeared in multiple declarations, and an unused accent token remained. | Added descriptive palette, shadow, radius and tap-target variables; removed the unused accent token. | A single source of truth makes the theme simpler to update. |
| 5 | Classes such as `.brand`, `.price`, `.card-topline`, `.card-bottom`, `.section-note` and `.button-link` were generic. | Renamed six classes consistently in HTML and CSS to identify their actual purpose. | A future developer can find a component without guessing. |
| 6 | Hidden states were maintained in separate rules for menu cards, filter controls and form feedback. | Combined the six hidden selectors into one rule. | Filtering and form feedback can use a consistent hiding mechanism. |
| 7 | Filter logic was in global scope, with a separate anonymous handler for each button and repeated literal "all". | Scoped the script, named the shared event handler and reused an `ALL_CATEGORY` constant. | Easier to follow and less risk of global name conflicts. |
| 8 | Booking validation mixed four field checks into one long conditional function and repeatedly queried the DOM. | Separate named validators, cached fields/errors and summary outputs, and named limits. | Easier to test, maintain, and change one rule independently. |
| 9 | Booking submission mixed validation, focus, date formatting and summary rendering in one callback. | Split into clear functions for required-field validation, field errors, confirmation rendering and the submit handler. | Each function has one responsibility. |
| 10 | Some CSS rules were compressed onto one line, and the salad tag used a raw ampersand. | Formatted CSS consistently, added short comments and escaped the ampersand as `&amp;`. | Source is easier to review; the visible text is unchanged. |

## Concrete before/after examples

### 1. Shared section widths (CSS)

Before:
```css
.intro-section, .menu-section {
    width: min(var(--content-width), calc(100% - 2 * var(--gutter)));
    margin: 0 auto;
}
/* The same width and margin were declared again in .booking-section. */
```

After:
```css
.intro-section, .menu-section, .booking-section {
    width: min(var(--content-width), calc(100% - 2 * var(--gutter)));
    margin: 0 auto;
}
```

### 2. Reusable CSS values

Before:
```css
/* Repeated values in different components */
.menu-card { border-radius: 8px; }
.booking-panel { border-radius: 8px; }
```
After (excerpt of the shared declarations):
```css
:root { --radius-panel: 8px; }
.menu-card, .booking-panel {
    border-radius: var(--radius-panel);
}
```
The same approach is used for shared shadows, accent colours and control heights.

### 3. Meaningful HTML/CSS names

Before:
```html
<div class="card-bottom"><p class="price">Rs. 1,250</p></div>
```
After:
```html
<div class="menu-card-price-row"><p class="menu-card-price">Rs. 1,250</p></div>
```
The matching CSS selectors were renamed together. Dish text and prices are unchanged.

### 4. Remove overridden desktop styles

Before (effective and obsolete values were in separate blocks):
```css
@media (min-width: 769px) {
    .nav-links { gap: 2rem; }
}
@media (min-width: 769px) {
    .nav-links { gap: clamp(.75rem, 2vw, 2rem); }
}
```
After (within the single desktop block):
```css
@media (min-width: 769px) {
    .nav-links { gap: clamp(.75rem, 2vw, 2rem); }
}
```
The browser was already using the second value at desktop widths.

### 5. Filter event handling (JavaScript)

Before:
```js
filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        applyFilter(button.dataset.filter);
    });
});
```
After:
```js
function handleFilterClick(event) {
    updateMenu(event.currentTarget.dataset.filter);
}
filterButtons.forEach(button =>
    button.addEventListener("click", handleFilterClick)
);
```
The selected button's category still determines which cards are visible; the count and pressed state update as before.

### 6. Booking validation (JavaScript)

Before (inside the long field-error function):
```js
if (field === "guests") {
    if (!trimmed) return "Please enter the number of guests.";
    const guests = Number(trimmed);
    if (!Number.isInteger(guests) || guests < 1 || guests > 12) {
        return "Please enter a whole number from 1 to 12.";
    }
}
```
After:
```js
function validateGuests(value) {
    if (!value) return "Please enter the number of guests.";
    const guests = Number(value);
    if (!Number.isInteger(guests) || guests < GUEST_MIN || guests > GUEST_MAX) {
        return "Please enter a whole number from 1 to 12.";
    }
    return "";
}
```
The named limits remain 1 and 12, and the central validation function calls the appropriate field validator.

## Regression verification

- The original Day 8 and refactored Day 9 filter and booking test suites pass.
- The before/after source comparison verifies 72 combinations: nine viewport widths (360, 390, 480, 481, 600, 768, 769, 1024 and 1440), hover/no hover, reduced motion on/off, and forced colours on/off. Final declared values for each selector match after resolving variables and class renames.
- HTML matches exactly apart from the six class renames and equivalent ampersand escaping.
- Both responsive image files are byte-for-byte unchanged.
- All 26 declared accessibility contrast checks pass. Labels, keyboard-focus styles, local asset references, image sizes, and metadata remain intact.
- Both versions pass repeated menu-filter and booking validation tests, including error messages/visibility, focus, limits, optional notes and successful confirmation.

These are source-level and simulated-DOM tests. A live browser pixel comparison and physical keyboard/mobile check were not available in the execution environment. Before submitting, open the old and new sites side by side, check desktop and 360px mobile, click all four filters twice, then submit a blank and valid demo form. No real bookings are transmitted. The supplied evidence does not claim a browser screenshot match before that manual check.
