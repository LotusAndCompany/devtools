import { copyFile, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const docs = new URL("../../docs/", import.meta.url);
const publicAssets = new URL("../public/", import.meta.url);
const output = new URL("../src/content/docs/guides/", import.meta.url);
const firstGuides = ["overview.md", "architecture.md", "native-bridge.md", "adding-new-tools.md"];

await mkdir(publicAssets, { recursive: true });
await copyFile(
    new URL("../../res/dev-tools_logo.png", import.meta.url),
    new URL("favicon.png", publicAssets),
);
await rm(output, { recursive: true, force: true });
for (const section of ["getting-started", "user-guide", "development", "troubleshooting"]) {
    await mkdir(new URL(section, output), { recursive: true });
    for (const file of await readdir(new URL(section, docs), { withFileTypes: true })) {
        if (!file.isFile() || !file.name.endsWith(".md")) continue;

        const path = join(section, file.name);
        const source = await readFile(new URL(path, docs), "utf8");
        const heading = source.match(/^# (.+)\r?\n/);
        if (!heading) throw new Error(`docs/${path} must begin with a level-one heading`);

        const title = JSON.stringify(heading[1].trim());
        const editUrl = `https://github.com/LotusAndCompany/devtools/edit/main/docs/${path}`;
        const order = firstGuides.indexOf(file.name);
        const sidebar = order >= 0 ? `\nsidebar:\n  order: ${order}` : "";
        await writeFile(
            new URL(path, output),
            `---\ntitle: ${title}\neditUrl: ${editUrl}${sidebar}\n---\n\n${source.slice(heading[0].length)}`,
        );
    }
}
