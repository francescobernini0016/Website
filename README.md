# Francesco Bernini — Portfolio

Personal portfolio with six selected projects, responsive horizontal galleries and expandable captions.

## Live site

https://francescobernini0016.github.io/Website/

## Current site

- `index.html`: biography, project index, captions and contact links.
- `styles.css`: desktop/mobile layouts, gray theme and scroll snapping.
- `scroll.js`: caption toggles and desktop figure positioning.
- `assets/`: fonts, illustration and optimized project images with responsive WebP sources.

Static HTML, CSS and JavaScript; no build step. GitHub Pages serves the repository root. `.nojekyll` keeps the site as plain static files.

## Local preview

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/.

Legacy files from the previous site are retained in the repository but are not loaded by the current page.
