import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const rules = join(root, ".agents/rules");
const adapters = join(root, ".claude/rules");
const check = process.argv.includes("--check");
const names = readdirSync(rules)
    .filter((name) => name.endsWith(".md"))
    .sort();
if (names.length === 0) throw new Error("No shared agent rules found");
if (!check) mkdirSync(adapters, { recursive: true });

for (const name of names) {
    const source = readFileSync(join(rules, name), "utf8");
    const rule = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!rule) throw new Error(`${name} is missing front matter`);
    const pathBlock = rule[1].match(/^paths:\n((?:[\t ]*\n|  - [^\n]*(?:\n|$))*)/m)?.[1];
    const pathLines = pathBlock?.split("\n").filter((line) => line.startsWith("  - ")) ?? [];
    const title = rule[2].match(/^# (.+)$/m)?.[1];
    if (!pathLines.length || !title) throw new Error(`${name} needs paths and a top-level heading`);

    const paths = pathLines.map((line) => {
        const path = line.slice(4).trim().replace(/^"|"$/g, "");
        return `  - ${JSON.stringify(path)}`;
    });
    const expected = [
        "---",
        "paths:",
        ...paths,
        "---",
        "",
        `# ${title}`,
        "",
        `@../../.agents/rules/${name}`,
        "",
    ].join("\n");
    const path = join(adapters, name);
    const target = Bun.file(path);
    if (!check) {
        writeFileSync(path, expected);
    } else if (!(await target.exists()) || (await target.text()) !== expected) {
        console.error(`Out of sync: .claude/rules/${name}. Run bun scripts/sync-agent-rules.ts.`);
        process.exitCode = 1;
    }
}

for (const name of existsSync(adapters) ? readdirSync(adapters) : []) {
    if (name.endsWith(".md") && !names.includes(name)) {
        console.error(
            `Obsolete adapter: .claude/rules/${name}. Remove it manually if the shared rule was deleted or renamed.`,
        );
        process.exitCode = 1;
    }
}

if (check) {
    const diff = Bun.spawnSync(
        [
            "git",
            "diff",
            "HEAD",
            "--check",
            "--",
            "AGENTS.md",
            ".agents",
            ".claude/rules",
            "opencode.json",
            "docs/development/ai-agent-harness.md",
            "scripts/sync-agent-rules.ts",
        ],
        { cwd: root, stdout: "inherit", stderr: "inherit" },
    );
    if (diff.exitCode !== 0) process.exitCode = 1;
}
if (!process.exitCode)
    console.log(`${check ? "Checked" : "Synchronized"} ${names.length} shared agent rules.`);
