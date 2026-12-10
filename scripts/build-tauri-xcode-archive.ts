import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

function required(name: string): string {
    const value = process.env[name];
    if (!value) throw new Error(`Xcode must set ${name}`);
    return value;
}

const project = required("PROJECT_DIR");
const temp = required("PROJECT_TEMP_DIR");
const build = required("TARGET_BUILD_DIR");
const product = required("FULL_PRODUCT_NAME");
const dsymFolder = required("DWARF_DSYM_FOLDER_PATH");
const version = required("CURRENT_PROJECT_VERSION");
if (!/^\d+$/.test(version)) {
    throw new Error(`CURRENT_PROJECT_VERSION must be an integer: ${version}`);
}

const root = resolve(project, "..");
const config = join(temp, "tauri-xcode-archive.conf.json");
const cargoTarget = join(temp, "cargo-target");
const env = {
    ...process.env,
    PATH: [join(homedir(), ".cargo/bin"), "/opt/homebrew/bin", process.env.PATH]
        .filter(Boolean)
        .join(":"),
};
if (!Bun.which("cargo", { PATH: env.PATH }))
    throw new Error("cargo is required; install Rust before archiving");

function run(args: string[], capture = false): string {
    const result = Bun.spawnSync(args, {
        cwd: join(root, "frontend"),
        env,
        stdin: "inherit",
        stdout: capture ? "pipe" : "inherit",
        stderr: "inherit",
    });
    if (!result.success) throw new Error(`${args[0]} failed (exit code ${result.exitCode})`);
    return result.stdout?.toString().trim() ?? "";
}

mkdirSync(temp, { recursive: true });
writeFileSync(
    config,
    JSON.stringify({
        bundle: {
            targets: ["app"],
            macOS: {
                bundleVersion: version,
                infoPlist: join(project, "PetalArchive/AppStoreInfo.plist"),
                files: {
                    "Resources/ja.lproj/InfoPlist.strings": join(
                        project,
                        "PetalArchive/ja.lproj/InfoPlist.strings",
                    ),
                },
            },
        },
    }),
);
run([
    "/usr/bin/env",
    `CARGO_TARGET_DIR=${cargoTarget}`,
    "CARGO_PROFILE_RELEASE_DEBUG=1",
    process.execPath,
    "run",
    "tauri:build",
    "--target",
    "aarch64-apple-darwin",
    "--bundles",
    "app",
    "--no-sign",
    "--config",
    config,
]);

const source = join(cargoTarget, "aarch64-apple-darwin/release/bundle/macos/Petal.app");
if (!statSync(source, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`Tauri did not produce the expected app bundle: ${source}`);
}
const executable = run(
    [
        "/usr/libexec/PlistBuddy",
        "-c",
        "Print :CFBundleExecutable",
        join(source, "Contents/Info.plist"),
    ],
    true,
);
const binary = join(source, "Contents/MacOS", executable);
if (!statSync(binary, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Tauri app executable is missing: ${binary}`);
}

function uuid(path: string): string | undefined {
    return run(["xcrun", "dwarfdump", "--uuid", path], true).match(/^UUID:\s+(\S+)/)?.[1];
}

const dsym = join(dsymFolder, "Petal.app.dSYM");
mkdirSync(dsymFolder, { recursive: true });
rmSync(dsym, { recursive: true, force: true });
run(["xcrun", "dsymutil", binary, "--out", dsym]);

const binaryUuid = uuid(binary);
const dsymUuid = uuid(join(dsym, "Contents/Resources/DWARF", executable));
if (!binaryUuid || binaryUuid !== dsymUuid) {
    throw new Error(`dSYM UUID does not match app binary: binary=${binaryUuid} dSYM=${dsymUuid}`);
}
run(["/usr/bin/strip", "-S", binary]);
const strippedUuid = uuid(binary);
if (binaryUuid !== strippedUuid) {
    throw new Error(`Stripping changed the app UUID: before=${binaryUuid} after=${strippedUuid}`);
}

const destination = join(build, product);
rmSync(destination, { recursive: true, force: true });
run(["ditto", source, destination]);
console.log(`Tauri app archived with matching dSYM UUID ${binaryUuid}`);
