import { join } from "node:path";

const dist = join(import.meta.dir, "../dist");
const bridge = "guides/development/native-bridge/index.html";
for (const path of ["index.html", bridge, "pagefind/pagefind.js"]) {
    const file = Bun.file(join(dist, path));
    if (!(await file.exists()) || file.size === 0) throw new Error(`Missing output: ${path}`);
}

const html = await Bun.file(join(dist, bridge)).text();
for (const link of [
    "/devtools/guides/development/architecture/",
    "https://github.com/LotusAndCompany/devtools/blob/main/frontend/src/shared/bridge/types.ts",
]) {
    if (!html.includes(`href="${link}"`)) throw new Error(`Missing link in ${bridge}: ${link}`);
}
