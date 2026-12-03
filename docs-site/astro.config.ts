import { unified } from "@astrojs/markdown-remark";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import { watchGuides } from "./scripts/prepare-content.ts";
import remarkGuideLinks from "./scripts/remark-guide-links.ts";

const base = "/devtools";
const siteStyles = `
:root {
    --sl-color-accent-low: #112f3d;
    --sl-color-accent: #48b9d8;
    --sl-color-accent-high: #cbeff8;
}

:root[data-theme="light"] {
    --sl-color-accent-low: #dff3f8;
    --sl-color-accent: #086d88;
    --sl-color-accent-high: #134857;
}

.hero {
    border-bottom: 1px solid var(--sl-color-hairline-light);
}

.hero img {
    width: min(100%, 8rem);
    margin-inline: auto;
    object-fit: contain;
}

@media (min-width: 64rem) {
    .hero {
        padding-block: 4.5rem;
    }

    .home-guides .card-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
}
`;

export default defineConfig({
    site: "https://lotusandcompany.github.io",
    base,
    trailingSlash: "always",
    markdown: { processor: unified({ remarkPlugins: [[remarkGuideLinks, { base }]] }) },
    integrations: [
        {
            name: "devtools-guide-watcher",
            hooks: {
                "astro:server:setup": ({ server, logger }) => watchGuides(server.watcher, logger),
            },
        },
        starlight({
            title: "DevTools",
            favicon: "/favicon.png",
            description: "User guides and developer documentation for DevTools on macOS.",
            social: [
                {
                    icon: "github",
                    label: "GitHub",
                    href: "https://github.com/LotusAndCompany/devtools",
                },
            ],
            head: [{ tag: "style", content: siteStyles }],
            sidebar: [
                {
                    label: "Getting started",
                    items: [
                        "guides/getting-started/installation",
                        "guides/getting-started/quick-start",
                    ],
                },
                {
                    label: "User guide",
                    items: [{ autogenerate: { directory: "guides/user-guide" } }],
                },
                {
                    label: "Development",
                    items: [{ autogenerate: { directory: "guides/development" } }],
                },
                {
                    label: "Troubleshooting",
                    items: [{ autogenerate: { directory: "guides/troubleshooting" } }],
                },
            ],
        }),
    ],
});
