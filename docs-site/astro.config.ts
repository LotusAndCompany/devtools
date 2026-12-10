import { unified } from "@astrojs/markdown-remark";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import { watchGuides } from "./scripts/prepare-content.ts";
import remarkGuideLinks from "./scripts/remark-guide-links.ts";

const base = "/petal";

export default defineConfig({
    site: "https://lotusandcompany.github.io",
    base,
    trailingSlash: "always",
    markdown: { processor: unified({ remarkPlugins: [[remarkGuideLinks, { base }]] }) },
    integrations: [
        {
            name: "petal-guide-watcher",
            hooks: {
                "astro:server:setup": ({ server, logger }) => watchGuides(server.watcher, logger),
            },
        },
        starlight({
            title: "Petal",
            disable404Route: true,
            favicon: "/favicon.png",
            description: "User guides and developer documentation for Petal on macOS.",
            social: [
                {
                    icon: "github",
                    label: "GitHub",
                    href: "https://github.com/LotusAndCompany/petal",
                },
            ],
            components: { Footer: "./src/components/SiteFooter.astro" },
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
