# AI Agent Harness

This repository shares project instructions across AI tools while keeping
tool-specific settings in their native configuration files.

## Sources and generated adapters

- `AGENTS.md` contains repository-wide instructions and the shared rule index.
- `.agents/rules/*.md` contains path-scoped rules.
- `bun scripts/sync-agent-rules.ts` creates Claude Code rule adapters under
  `.claude/rules/`.
- `.codex/rules/project.rules` controls Codex shell commands.
- `.coderabbit.yaml` configures pull request reviews.
- `opencode.json` loads the shared rules for OpenCode.

When changing `AGENTS.md` or a shared rule, run:

~~~sh
bun scripts/sync-agent-rules.ts
~~~

Run `bun scripts/sync-agent-rules.ts --check` to check the generated adapters before
submitting changes to the agent harness.

If you delete or rename a shared rule, remove its old generated adapter from
`.claude/rules/`. Both sync and check report obsolete adapters for manual removal.

## Removing a legacy pre-commit hook

An existing checkout can still have a hook that uses the removed
`.pre-commit-config.yaml`. If a commit fails because that file is missing, run
`pre-commit uninstall --hook-type pre-commit` from the repository root. If a
push fails for the same reason, run `pre-commit uninstall --hook-type pre-push`.

## Shared rule index

| Rule | Purpose |
|---|---|
| `project.md` | Tauri architecture, build, dependencies, and CI |
| `frontend.md` | UI conventions, React architecture, and Tauri bridge boundaries |
| `testing.md` | Rust and frontend tests |
| `i18n.md` | English and Japanese UI copy |
| `docs.md` | Documentation accuracy and translation mirrors |
| `design-files.md` | Pencil .pen file workflow |
| `generated-files.md` | Generated outputs and vendor files |
| `git-workflow.md` | Pull requests and release-please |

The shared rules are the source of truth. Keep tool-specific configuration
limited to command permissions, review settings, and other tool-specific
behavior.

For component, layout, shadcn CLI, and styling examples, read the
[UI development guide](ui-development.md).
