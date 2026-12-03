import { existsSync } from "node:fs";
import { posix, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const stagedGuides = fileURLToPath(new URL("../src/content/docs/guides/", import.meta.url));
const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
const repository = "https://github.com/LotusAndCompany/devtools/blob/main/";

type LinkNode = {
    type: string;
    url?: string;
    children?: LinkNode[];
};

export default function remarkGuideLinks({ base }: { base: string }) {
    return (tree: LinkNode, file: { path?: string }) => {
        if (!file.path?.startsWith(stagedGuides)) return;

        const guidePath = relative(stagedGuides, file.path);
        function rewriteLinks(node: LinkNode) {
            if ((node.type === "link" || node.type === "definition") && node.url) {
                const [, target, suffix = ""] = /^([^?#]*)(.*)$/s.exec(node.url) ?? [];
                if (target && !/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(target)) {
                    const repoPath = posix.normalize(
                        posix.join("docs", posix.dirname(guidePath), target),
                    );
                    const stagedPath = repoPath.startsWith("docs/") && repoPath.slice(5);
                    if (!existsSync(resolve(repoRoot, decodeURI(repoPath)))) {
                        throw new Error(`Broken link in docs/${guidePath}: ${node.url}`);
                    }
                    node.url =
                        stagedPath && existsSync(resolve(stagedGuides, decodeURI(stagedPath)))
                            ? `${base}/guides/${stagedPath.replace(/\.md$/, "")}/${suffix}`
                            : `${repository}${repoPath}${suffix}`;
                }
            }
            node.children?.forEach(rewriteLinks);
        }
        rewriteLinks(tree);
    };
}
