# GitHub CLI (Z.ai) for Codex

[中文说明](README_CN.md)

This adaptation of Z.ai's GitHub 0.1.4 plugin provides ten Codex skills. It uses Git for staged commits and the local [GitHub CLI](https://cli.github.com/) for GitHub operations. The CLI has its own authentication, independent of the GitHub connector in Codex.

## Install

Add **CodexPlugins** once with `codex plugin marketplace add sgs844575/CodexPlugins` or run `codex plugin marketplace add .` from the root of a local clone. Select **GitHub CLI (Z.ai)** in **CodexPlugins** or run the command below.

```sh
codex plugin add github@codex-plugins-projects
```

Open a new conversation and ask Codex to check the GitHub CLI version, host and active account. The plugin does not install software, sign you in, store credentials or register an MCP server. See the [CLI setup and account checks](references/github-cli-preflight.md) for details. Complete sign-in in your terminal and browser. Keep tokens, passwords and device codes out of chat.

## Available skills

| Skill | Purpose |
| --- | --- |
| [`github:setup`](skills/setup/SKILL.md) | Check the CLI, host and authenticated account. |
| [`github:commit`](skills/commit/SKILL.md) | Create a local Conventional Commit from staged changes without pushing. |
| [`github:pr`](skills/pr/SKILL.md) | Create, list, check out, review and merge pull requests. |
| [`github:issue`](skills/issue/SKILL.md) | Manage issues, labels and milestones. |
| [`github:release`](skills/release/SKILL.md) | Prepare changelogs and releases. |
| [`github:workflow-run`](skills/workflow-run/SKILL.md) | Inspect, dispatch and follow GitHub Actions runs. |
| [`github:repo`](skills/repo/SKILL.md) | Clone, fork or browse a repository. |
| [`github:gist`](skills/gist/SKILL.md) | View and manage gists. |
| [`github:codespace`](skills/codespace/SKILL.md) | Create, connect to and manage Codespaces. |
| [`github:secret`](skills/secret/SKILL.md) | Manage Actions repository secrets. |

The [Python 3 helper](scripts/secret_sync.py) previews names and checks the preview digest before submitting values to `gh` through standard input. Changes are applied one at a time. A later failure leaves earlier successful writes in effect.

## Provenance

The Codex port includes a [portable manifest](plugin.json), a [Codex manifest](.codex-plugin/plugin.json), a local icon from the Codex GitHub plugin, conversational examples, PowerShell guidance and Windows adjustments for the helper. It preserves the original ZCode and Claude manifests.

This package includes the [Apache License 2.0 from the ZCode plugin repository](licenses/zcode-plugins/LICENSE). The [upstream note](UPSTREAM.md) says the original GitHub CLI workflow project mentions MIT in its README but has no standalone license file or detected SPDX license. Confirm redistribution terms with that project's maintainer before publishing.
