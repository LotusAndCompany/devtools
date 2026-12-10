import { appendFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const command = process.argv[2];

switch (command) {
    case "validate": {
        for (const name of ["release-please-config.json", ".release-please-manifest.json"]) {
            try {
                await Bun.file(join(root, name)).json();
            } catch (error) {
                throw new Error(`Cannot read valid JSON from ${name}`, { cause: error });
            }
        }
        console.log("Configuration files validated successfully");
        break;
    }
    case "validate-versions": {
        const manifest = await Bun.file(join(root, ".release-please-manifest.json")).json();
        const { version } = await Bun.file(join(root, "frontend/package.json")).json();
        const project = await Bun.file(join(root, "macos/PetalArchive.xcodeproj/project.pbxproj")).text();
        const marketingVersions = [...project.matchAll(/^\s*MARKETING_VERSION\s*=\s*([^;]+);([^\r\n]*)/gm)];

        if (!version || version !== manifest["."]) {
            throw new Error(`Frontend version ${version} must match release version ${manifest["."]}`);
        }
        if (marketingVersions.length !== 2) {
            throw new Error("Expected MARKETING_VERSION in both Petal Archive build configurations");
        }
        for (const [, marketingVersion, comment] of marketingVersions) {
            if (marketingVersion.trim() !== version) {
                throw new Error(`Xcode MARKETING_VERSION ${marketingVersion} must match release version ${version}`);
            }
            if (!comment.includes("x-release-please-version")) {
                throw new Error("Xcode MARKETING_VERSION is missing its x-release-please-version annotation");
            }
        }
        const buildNumbers = [...project.matchAll(/^[ \t]*CURRENT_PROJECT_VERSION[ \t]*=[ \t]*([1-9]\d*)[ \t]*;/gm)]
            .map(([, buildNumber]) => buildNumber);
        if (buildNumbers.length !== 2 || buildNumbers[0] !== buildNumbers[1]) {
            throw new Error("Expected matching positive CURRENT_PROJECT_VERSION values in both Petal Archive build configurations");
        }
        console.log(`Release versions match (${version}, archive build ${buildNumbers[0]})`);
        break;
    }
    case "summary": {
        const { GITHUB_STEP_SUMMARY, RELEASE_CREATED, PR, TAG_NAME, VERSION, REPO } = process.env;
        if (!GITHUB_STEP_SUMMARY) throw new Error("GitHub Actions must set GITHUB_STEP_SUMMARY");
        const heading = "## Release Please Summary\n";
        let details: string;
        if (RELEASE_CREATED === "true") {
            details = `### Release Created\n- **Tag:** ${TAG_NAME}\n- **Version:** ${VERSION}\n[View Release](https://github.com/${REPO}/releases/tag/${TAG_NAME})`;
        } else if (PR) {
            details = `### Release PR Updated\nRelease PR: ${PR}`;
        } else {
            details = "### No Release Action\nNo releasable commits since last release.";
        }
        appendFileSync(GITHUB_STEP_SUMMARY, `${heading}${details}\n`);
        break;
    }
    default:
        throw new Error("Expected validate, validate-versions, or summary");
}
