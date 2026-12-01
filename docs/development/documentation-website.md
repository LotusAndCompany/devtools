# Documentation Website

The DevTools documentation site uses Astro and Starlight. The source guides
are Markdown files under `docs/getting-started/`, `docs/user-guide/`,
`docs/development/`, and `docs/troubleshooting/`. Edit those files to update
the site. The development server picks up changes to the guides while it runs.

## Develop locally

From the repository root, use Node.js 26 and Bun 1.3.14:

```sh
cd docs-site
bun install --frozen-lockfile
bun run dev
```

Open the local URL printed by Astro under `/devtools/`. To test full-text
search, run `bun run build` and then `bun run preview` from `docs-site/`.
The production build generates the search index.

## Publish on GitHub Pages

The [Deploy Docs workflow](../../.github/workflows/deploy-docs.yml) verifies
the generated HTML and search assets on pull requests that change the
documentation. When the changes reach `main`, the workflow publishes
`docs-site/dist/` to [GitHub Pages](https://lotusandcompany.github.io/devtools/).
