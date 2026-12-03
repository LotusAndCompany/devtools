import { copyFile, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { AstroIntegration } from "astro";

type ServerSetup = Parameters<NonNullable<AstroIntegration["hooks"]["astro:server:setup"]>>[0];

const docs = new URL("../../docs/", import.meta.url);
const publicAssets = new URL("../public/", import.meta.url);
const output = new URL("../src/content/docs/guides/", import.meta.url);
const firstGuides = ["overview.md", "architecture.md", "native-bridge.md", "adding-new-tools.md"];

const sections = ["getting-started", "user-guide", "development", "troubleshooting"];
const docsRoot = fileURLToPath(docs);

async function stageGuide(path: string) {
    const source = await readFile(resolve(docsRoot, path), "utf8");
    const heading = source.match(/^# (.+)\r?\n/);
    if (!heading) throw new Error(`docs/${path} must begin with a level-one heading`);

    const title = JSON.stringify(heading[1].trim());
    const editUrl = `https://github.com/LotusAndCompany/devtools/edit/main/docs/${path}`;
    const order = firstGuides.indexOf(basename(path));
    const sidebar = order >= 0 ? `\nsidebar:\n  order: ${order}` : "";
    await writeFile(
        new URL(path, output),
        `---\ntitle: ${title}\neditUrl: ${editUrl}${sidebar}\n---\n\n${source.slice(heading[0].length)}`,
    );
}

export function watchGuides(
    watcher: ServerSetup["server"]["watcher"],
    logger: ServerSetup["logger"],
) {
    let pending = Promise.resolve();
    watcher.add(sections.map((section) => resolve(docsRoot, section)));
    watcher.on("all", (event, file) => {
        if (event !== "add" && event !== "change" && event !== "unlink") return;
        const path = relative(docsRoot, file);
        if (!sections.includes(dirname(path)) || !path.endsWith(".md")) return;

        pending = pending
            .then(() =>
                event === "unlink" ? rm(new URL(path, output), { force: true }) : stageGuide(path),
            )
            .catch((error: unknown) =>
                logger.error(error instanceof Error ? error.message : String(error)),
            );
    });
}

if (import.meta.main) {
    await mkdir(publicAssets, { recursive: true });
    await copyFile(
        new URL("../../res/dev-tools_logo.png", import.meta.url),
        new URL("favicon.png", publicAssets),
    );
    await rm(output, { recursive: true, force: true });
    for (const section of sections) {
        await mkdir(new URL(section, output), { recursive: true });
        for (const file of await readdir(new URL(section, docs), { withFileTypes: true })) {
            if (file.isFile() && file.name.endsWith(".md")) {
                await stageGuide(join(section, file.name));
            }
        }
    }
}
