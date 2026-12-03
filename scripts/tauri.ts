import { join } from "node:path";

const root = join(import.meta.dir, "..");
const cli = join(root, "frontend/node_modules/@tauri-apps/cli/tauri.js");
const [command, ...args] = process.argv.slice(2);
if (command !== "dev" && command !== "build") throw new Error("Expected the dev or build command");
const result = Bun.spawnSync(
    [process.execPath, cli, command, "--config", "src-tauri/tauri.conf.json", ...args],
    { cwd: root, stdin: "inherit", stdout: "inherit", stderr: "inherit" },
);
process.exitCode = result.exitCode ?? 1;
