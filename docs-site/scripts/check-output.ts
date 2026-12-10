import { join } from "node:path";

const dist = join(import.meta.dir, "../dist");
const bridge = "guides/development/native-bridge/index.html";
for (const path of ["index.html", "privacy/index.html", bridge, "pagefind/pagefind.js"]) {
    const file = Bun.file(join(dist, path));
    if (!(await file.exists()) || file.size === 0) throw new Error(`Missing output: ${path}`);
}

const home = await Bun.file(join(dist, "index.html")).text();
if (!home.includes('href="/petal/privacy/"')) throw new Error("Missing privacy policy link on the home page");

const html = await Bun.file(join(dist, bridge)).text();
for (const link of [
    "/petal/guides/development/architecture/",
    "https://github.com/LotusAndCompany/petal/blob/main/frontend/src/shared/bridge/types.ts",
]) {
    if (!html.includes(`href="${link}"`)) throw new Error(`Missing link in ${bridge}: ${link}`);
}
