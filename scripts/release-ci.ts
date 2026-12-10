import { appendFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const projectPath = "macos/PetalArchive.xcodeproj/project.pbxproj";
const buildSetting = /^([ \t]*CURRENT_PROJECT_VERSION[ \t]*=[ \t]*)([1-9]\d*)([ \t]*;)/gm;
const command = process.argv[2];

function buildNumber(project: string): bigint {
    const versions = [...project.matchAll(buildSetting)].map(([, , version]) => version);
    if (versions.length !== 2 || versions[0] !== versions[1]) {
        throw new Error("Expected matching positive CURRENT_PROJECT_VERSION values in both Petal Archive build configurations");
    }
    return BigInt(versions[0]);
}

function run(args: string[], stdin?: string): string {
    const result = Bun.spawnSync(args, {
        cwd: root,
        stdin: stdin === undefined ? undefined : Buffer.from(stdin),
        stderr: "inherit",
    });
    if (!result.success) throw new Error(`${args[0]} ${args[1]} failed (exit code ${result.exitCode})`);
    return result.stdout.toString();
}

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
        const project = await Bun.file(join(root, projectPath)).text();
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
        const build = buildNumber(project);
        if (process.env.GITHUB_EVENT_NAME === "pull_request") {
            // The first parent of the PR merge commit is the base branch commit.
            const baseBuild = buildNumber(run(["git", "show", `HEAD^1:${projectPath}`]));
            if (build <= baseBuild) {
                throw new Error(`Xcode build number ${build} must be greater than the base branch build number ${baseBuild}`);
            }
        }
        console.log(`Release versions match (${version}, build ${build})`);
        break;
    }
    case "snapshot-build-number":
    case "bump-build-number": {
        const { GITHUB_REPOSITORY: repository, GITHUB_REF_NAME: base } = process.env;
        if (!repository || !base) throw new Error("GitHub Actions must set GITHUB_REPOSITORY and GITHUB_REF_NAME");

        // Use the action output before the new PR is visible in the pending list.
        // Release Please can return 0 when it creates no PR.
        const prNumber = process.env.RELEASE_PR_NUMBER;
        const releasePrNumber = command === "bump-build-number" && prNumber && /^[1-9]\d*$/.test(prNumber)
            ? prNumber
            : undefined;
        const fields = "number,headRefName,isCrossRepository,baseRefName,state";
        const pullRequests: {
            number: number; headRefName: string; isCrossRepository: boolean;
            baseRefName: string; state: string;
        }[] = releasePrNumber
            ? [JSON.parse(run(["gh", "pr", "view", releasePrNumber, "--repo", repository, "--json", fields]))]
            : JSON.parse(run([
                "gh", "pr", "list", "--repo", repository, "--base", base, "--state", "open",
                "--label", "autorelease: pending", "--json", fields,
            ]));
        const releasePullRequests = pullRequests.filter(pr =>
            pr.state === "OPEN" && pr.baseRefName === base &&
            !pr.isCrossRepository && pr.headRefName.startsWith(`release-please--branches--${base}--components--`)
        );
        if (releasePrNumber && !releasePullRequests.length) {
            throw new Error(`Release Please PR #${releasePrNumber} must be an open release PR for ${base}`);
        }
        if (!releasePullRequests.length) break;
        if (releasePullRequests.length !== 1) throw new Error("Expected a single open Petal release PR");
        const { number, headRefName } = releasePullRequests[0];

        // Pull request metadata can still show the old head after Release Please updates the branch.
        const headRefOid = run([
            "gh", "api", `repos/${repository}/git/ref/heads/${headRefName}`, "--jq", ".object.sha",
        ]).trim();

        const projectAt = (ref: string) => run([
            "gh", "api", `repos/${repository}/contents/${projectPath}`,
            "--method", "GET", "--raw-field", `ref=${ref}`,
            "--header", "Accept: application/vnd.github.raw+json",
        ]);
        const project = projectAt(headRefOid);
        const current = buildNumber(project);
        if (command === "snapshot-build-number") {
            const output = process.env.GITHUB_OUTPUT;
            if (!output) throw new Error("GitHub Actions must set GITHUB_OUTPUT");
            appendFileSync(output, `pr_number=${number}\nbuild_number=${current}\n`);
            break;
        }

        const minimum = buildNumber(projectAt(base)) + 1n;
        const { PREVIOUS_RELEASE_PR, PREVIOUS_BUILD_NUMBER } = process.env;
        const previous = PREVIOUS_RELEASE_PR === String(number) && PREVIOUS_BUILD_NUMBER
            ? BigInt(PREVIOUS_BUILD_NUMBER)
            : 0n;
        const next = previous > minimum ? previous : minimum;
        if (current >= next) break;
        const updated = project.replace(buildSetting, (_setting, prefix, _version, suffix) =>
            `${prefix}${next}${suffix}`
        );
        run(["gh", "api", "graphql", "--input", "-"], JSON.stringify({
            query: `mutation ($input: CreateCommitOnBranchInput!) {
                createCommitOnBranch(input: $input) { commit { oid } }
            }`,
            variables: {
                input: {
                    branch: { repositoryNameWithOwner: repository, branchName: headRefName },
                    expectedHeadOid: headRefOid,
                    message: { headline: `ci: set macos build number to ${next}` },
                    fileChanges: { additions: [{ path: projectPath, contents: Buffer.from(updated).toString("base64") }] },
                },
            },
        }));
        console.log(`Updated release PR build number to ${next}`);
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
        throw new Error("Expected validate, validate-versions, snapshot-build-number, bump-build-number, or summary");
}
