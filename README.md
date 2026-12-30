# The Olive Ember — Day 9: Code Review & Refactoring

A self-contained responsive restaurant homepage with six menu items, interactive category filtering, a client-side demo booking form, opening hours, fictional contact information, and the Day 8 accessibility/performance improvements.

## Open the project

Extract the ZIP, then open `index.html` in a modern browser. No installation or external library is needed. To publish on GitHub Pages, upload the extracted files and folders to a public repository root and publish from the main branch.

## Refactoring

The complete self-review is in [review-list.md](review-list.md). It includes ten real issues and six concrete before/after examples. The stylesheet uses a mobile-first layout with breakpoints at 481px and 769px; the menu remains one, two and three columns respectively. Both original responsive WebP images are retained (28,828 and 93,510 bytes). The existing menu filter, form validation, focus styles, labels, metadata and all visible content are preserved.

## Run the tests

From the extracted directory, with Python 3 and Node.js installed:

```sh
node tests/filter.test.js
node tests/booking.test.js
python tests/accessibility.test.py
python tests/compare_styles.py /path/to/day8_olive_ember_submission.zip
```

The first two execute the actual site scripts in a simulated DOM. The accessibility test checks markup, links, image sizes and 26 declared contrast combinations. The last compares effective CSS declarations in 72 viewport/media combinations, HTML and image bytes against the original Day 8 ZIP. It requires that separate ZIP; it is not needed to run the website.

Actual automated results are in `regression-results.txt` and `audit-results.txt`. The source checks do not constitute browser-pixel or live keyboard testing.

## Manual regression checklist

- Compare the old and new pages at desktop width and 360px in browser developer tools. Check layout and scrolling, all sections, typography, menu grid, photo and buttons.
- Select All, Starters, Mains and Desserts twice each. Expected counts: 6, 2, 3, 1. The active button and result count should update without reload.
- Submit the empty booking form: four inline errors and focus on the first invalid field. Try an invalid phone, yesterday's date and 13 guests; errors should appear.
- Use fictional valid details, today's date and 1–12 guests; verify the confirmation and optional note. Change an input and verify the old confirmation disappears.
- Tab through the skip link, navigation, filters, form and footer. Check the visible focus outline. Verify all links and controls work using keyboard alone.
- Confirm that no actual booking or personal data is sent.

## Project files

- `index.html` — semantic page
- `css/style.css` — reviewed, responsive styles
- `js/main.js` — menu filter
- `js/booking.js` — booking validation
- `images/` — two original compressed WebP assets
- `review-list.md` — Day 9 review and before/after examples
- `explanation.txt` — short submission note
- `tests/` — regression and accessibility checks
- `regression-results.txt`, `audit-results.txt` — recorded checks
