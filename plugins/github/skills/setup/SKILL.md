---
name: setup
description: "Verify the local GitHub CLI installation, host and active account. 检查 gh 环境、指导登录 GitHub 或排查账号切换问题。"
---

# Set Up GitHub CLI

Guide the user through verifying the GitHub CLI installation and authenticating
the intended GitHub account before using the plugin's GitHub workflows.

## Request

Use the parameter guide below to interpret the user’s request in Codex.

`[hostname]`

- `hostname` - GitHub host to authenticate (optional, defaults to the current
  repository remote host or `github.com`)

## Codex 示例

- 检查这台电脑的 GitHub CLI 版本和当前登录账号。
- 核对我在 github.example.com 上使用的账号。

## Instructions

1. Read and complete [the GitHub CLI preflight](../../references/github-cli-preflight.md) in full.
2. If `gh` is missing, guide the user through the appropriate installation
   path, wait for completion, and verify the binary again.
3. If authentication is missing, guide the user through browser-based
   `gh auth login`, wait for completion, and verify authentication again.
4. On success, report:
   - the installed `gh` version;
   - the authenticated hostname;
   - the active GitHub login returned by `gh api`;
   - that the GitHub workflow skills are ready.
5. Do not create, modify, or delete any GitHub resource as part of setup.

## Important

- Never claim setup succeeded until both authentication and identity checks
  pass.
- Never ask the user to paste a token, password, or device code into chat.
- Do not install software or change authentication state without the user's
  explicit participation.
