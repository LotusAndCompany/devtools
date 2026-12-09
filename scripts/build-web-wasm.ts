import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const host = join(root, "src-tauri");
const target = "wasm32-unknown-unknown";
const cliName = process.env.PETAL_WASM_BINDGEN ?? "wasm-bindgen";
const lockfile = await Bun.file(join(host, "Cargo.lock")).text();
const version = lockfile.match(/^name = "wasm-bindgen"\nversion = "([^"]+)"/m)?.[1];
if (!version) throw new Error("Cannot find wasm-bindgen in Cargo.lock.");

const cli = Bun.which(cliName);
const installCommand = `cargo install wasm-bindgen-cli --locked --version ${version}`;
if (!cli) {
    console.error(
        `Cannot find ${cliName}. Install it with:\n  ${installCommand}\nMake sure Cargo's bin directory is on PATH or set PETAL_WASM_BINDGEN to the executable.`,
    );
    process.exit(1);
}

const cliVersion = Bun.spawnSync([cli, "--version"]);
if (!cliVersion.success || cliVersion.stdout.toString().trim() !== `wasm-bindgen ${version}`) {
    const actual = cliVersion.stdout.toString().trim() || cliVersion.stderr.toString().trim();
    console.error(
        `Expected wasm-bindgen ${version} at ${cli}, got ${actual || "no version output"}. Install it with:\n  ${installCommand}`,
    );
    process.exit(1);
}

const targetDir = join(host, "target");
const outputDir = join(root, "frontend", ".cache", "petal-wasm", "wasm");
const build = Bun.spawnSync(
    [
        "cargo",
        "build",
        "--locked",
        "--manifest-path",
        join(host, "Cargo.toml"),
        "--target-dir",
        targetDir,
        "--target",
        target,
        "-p",
        "petal-core",
        "--release",
    ],
    { cwd: root, stdout: "inherit", stderr: "inherit" },
);
if (!build.success) process.exit(build.exitCode || 1);

await mkdir(outputDir, { recursive: true });
const bind = Bun.spawnSync(
    [
        cli,
        "--target",
        "web",
        "--no-typescript",
        "--out-dir",
        outputDir,
        join(targetDir, target, "release", "petal_core.wasm"),
    ],
    { stdout: "inherit", stderr: "inherit" },
);
if (!bind.success) process.exit(bind.exitCode || 1);
