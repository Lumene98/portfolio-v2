# Luca Meneghini

Interactive light surf portfolio built with React, TypeScript, Three.js and Vite.

Run `npm ci` and `npm run dev`. The page lives at `/portfolio-v2/`. Move the pointer to steer, then click, tap or press Space for a move. The ride resumes after 2.2 seconds without input. The play button starts the scene when reduced motion is enabled.

- `npm run build` checks types and writes the production site to `dist/`.
- `npm run preview` serves the built site locally.
- `npm run review` also creates a standalone `review.html` for offline viewing.

The public URL is configured for GitHub Pages at `https://lumene98.github.io/portfolio-v2/`. Keep the Vite base, HTML metadata and sitemap in sync when changing domains. The social card is `public/share.jpg`. The desktop and portrait stills keep the portfolio visible without JavaScript or WebGL.

## Publishing

The source lives on `main`. GitHub Pages serves the root of the `gh-pages` branch. To publish an update, build from a clean checkout and copy the contents of `dist/`, including `.nojekyll`, to a separate checkout of `gh-pages`. Remove obsolete generated assets, commit the build and push the branch. The offline preview stays local.
