import { unified } from "@astrojs/markdown-remark";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import { watchGuides } from "./scripts/prepare-content.mjs";
import remarkGuideLinks from "./scripts/remark-guide-links.mjs";

const base = "/devtools";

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
            customCss: ["./src/site.css"],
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
