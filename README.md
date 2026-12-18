# Awesome Lists Directory (Updated)

Drop-in update package for the Awesome Lists Jekyll site. Your existing `/logo.svg` and `/data/lists.json` are **not** overwritten.

## Included Files
- `_layouts/default.html` — Removes unused MDL dependency, fixes broken `<div>` and nested `<main>`, updates `#lists` anchor to `#directory`, adds `defer` to JS, preloads `/data/lists.json` on the homepage.
- `index.html` — Removes duplicate `<main>`, updates primary repo link to `https://github.com/awelist/awesome`, adds keyboard shortcut hint (`/`), adds `aria-live="polite"` and `aria-hidden="true"` attributes.
- `assets/app.js` — Removes the ~110 KB duplicated inline `DATA` constant, pre-computes search haystacks and token sets once on load, adds debounced search, `/` focus shortcut, event delegation for chips and pagination, and a **Clear filters** empty-state button.
- `assets/styles.css` — Clean, responsive stylesheet matching the updated markup without Material Design Lite.

## Optional `data/lists.json` Fixes to Apply
- Rename `"JavaScript"` to `"Awesome JavaScript"` so it sorts with the rest of the lists.
- Complete the truncated description for `"Awesome Static Website Services"` (`"...managing static web"`).
- Clean up mismatched category aliases (e.g., `Awesome Cloud Native` / `Awesome Kubernetes` under `Emerging Tech: Drones & IoT`, and AI/LLM aliases on `Awesome Tailwind CSS` / `Awesome Rails`).
