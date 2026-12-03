import { appendFileSync } from "node:fs";
import { join } from "node:path";

switch (process.argv[2]) {
    case "validate": {
        for (const name of ["release-please-config.json", ".release-please-manifest.json"]) {
            try {
                await Bun.file(join(import.meta.dir, "..", name)).json();
            } catch (error) {
                throw new Error(`Cannot read valid JSON from ${name}`, { cause: error });
            }
        }
        console.log("Configuration files validated successfully");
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
        throw new Error("Expected the validate or summary command");
}
