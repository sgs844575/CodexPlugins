# GitHub CLI (Z.ai) · Codex

[English](README.md)

这个插件把 Z.ai 的 GitHub 0.1.4 工作流适配为 10 个 Codex 技能。它使用本机 Git 和 [GitHub CLI](https://cli.github.com/)（`gh`），没有额外的 MCP 服务。它与 Codex 的 GitHub 连接器使用各自的登录状态。

## 安装

首次使用时，运行 `codex plugin marketplace add sgs844575/CodexPlugins` 添加仓库，也可在本地克隆的仓库根目录运行 `codex plugin marketplace add .`。已添加 **CodexPlugins** 的用户可直接选择 **GitHub CLI (Z.ai)** 安装，或运行以下命令。

```sh
codex plugin add github@codex-plugins-projects
```

新建对话并选择插件，试着说「检查本机 GitHub CLI 的版本，确认当前仓库使用的主机和登录账号」。在 Codex 里直接描述需求即可。技能名用于区分工作流。

## 技能与示例

| 技能 | 用途 | 可以这样说 |
| --- | --- | --- |
| [`github:setup`](skills/setup/SKILL.md) | CLI 安装与登录检查 | 检查 gh 是否可用，告诉我当前登录的账号。 |
| [`github:commit`](skills/commit/SKILL.md) | 仅提交暂存区改动 | 按 Conventional Commits 规范提交已暂存的改动，不推送。 |
| [`github:pr`](skills/pr/SKILL.md) | 列出、创建、检出、审查或合并 PR | 列出等待我审查的 PR。 |
| [`github:issue`](skills/issue/SKILL.md) | 议题、标签和里程碑 | 汇总当前里程碑里仍未关闭的议题。 |
| [`github:release`](skills/release/SKILL.md) | 版本说明与发布 | 为下一个版本起草更新说明。 |
| [`github:workflow-run`](skills/workflow-run/SKILL.md) | Actions 工作流和运行记录 | 检查上一次失败的构建，定位失败步骤。 |
| [`github:repo`](skills/repo/SKILL.md) | 克隆、派生和浏览仓库 | 克隆指定仓库，跳过依赖安装。 |
| [`github:gist`](skills/gist/SKILL.md) | 管理 Gist | 列出我的 Gist。 |
| [`github:codespace`](skills/codespace/SKILL.md) | 管理 Codespaces | 查看有哪些开发环境仍在运行。 |
| [`github:secret`](skills/secret/SKILL.md) | 管理仓库 Actions Secrets | 只预览指定文件中的名称，不上传。 |

## 运行前准备

- 仅创建本地提交需要 Git 和已暂存的变更。这个技能不会推送到远端。
- 远程工作流要先核对 `gh`、主机、当前账号及目标仓库。安装插件不会自动安装 GitHub CLI、登录或更改 Git 配置。检查方法见[共享指引](references/github-cli-preflight.md)。
- 如果 Windows 上没有 `gh`，可以使用 `winget install --id GitHub.cli --exact`，再重启终端和 Codex。登录 GitHub.com 可运行 `gh auth login --hostname github.com --web`，按照终端与浏览器的提示完成登录。请勿将令牌、设备码或密码粘贴到对话中。
- 需要改变远端状态时，先核对目标和影响。创建或删除 Codespace、发布公开 Gist、合并 PR、变更 Secrets 等操作保留原插件的确认步骤。
- 批量同步使用 [secret_sync.py](scripts/secret_sync.py) 和 Python 3。预览只列出名称，导入前校验预览摘要。脚本逐项通过标准输入传值，文件变化时需要重新预览。中途失败时，之前已成功的项目可能已生效。

## 来源

源包为 `zcode-plugins-official/github` 0.1.4。保留[源清单](.zcode-plugin/plugin.json)、[Claude 清单](.claude-plugin/plugin.json)和[上游说明](UPSTREAM.md)。Codex 版本新增[标准清单](plugin.json)、[兼容清单](.codex-plugin/plugin.json)与本地 GitHub 图标，并适配对话示例、PowerShell 和 Windows 下的脚本执行。图标来自本机 Codex GitHub 插件资源。

本插件随附 [ZCode 插件仓库的 Apache License 2.0](licenses/zcode-plugins/LICENSE)。据[上游说明](UPSTREAM.md)，原始 GitHub CLI 工作流项目的 README 提到 MIT，但该项目没有独立的 LICENSE 文件或可识别的 SPDX 声明。公开分发前请核实该项目的授权。
