# CodexPlugins

在 Codex 中使用 Blender 建模、操作 Unity 编辑器、用 dnSpy 分析 .NET 程序集，或通过 GitHub CLI 管理开发工作。四个插件可独立安装。

| 插件 | 版本 | 主要功能 | 运行环境 |
| --- | --- | --- | --- |
| [Blender](plugins/blender/README_CN.md) | 0.4.1 | 交互建模、预览、渲染和格式转换 | Blender 自带的命令行和 bpy |
| [Unity CLI (Z.ai)](plugins/unity/README_CN.md) | 0.1.6 | 环境检查、场景编辑与调试 | Unity CLI 和匹配项目的 Unity Editor |
| [dnSpy MCP](plugins/dnspy-mcp/README.md) | 0.1.0 | 反编译、分析和编辑 .NET 程序集 | Windows 和 .NET Framework 4.8，已内置 MCP 服务 |
| [GitHub CLI (Z.ai)](plugins/github/README_CN.md) | 0.1.4 | Git 提交、PR、Issue、Actions、Release 等 10 个技能 | 本地 Git、GitHub CLI，批量同步 Secrets 还需要 Python 3 |

## 从 GitHub 安装

在 Codex 的插件管理页添加 Git 仓库，填入 `https://github.com/sgs844575/CodexPlugins.git`。添加后打开 **CodexPlugins**，选择需要的插件。

也可以在终端通过 Codex CLI 添加仓库。

```sh
codex plugin marketplace add sgs844575/CodexPlugins
```

按需运行下面的安装命令，安装后在新对话中选择插件。

```sh
codex plugin add blender@codex-plugins-projects
codex plugin add unity@codex-plugins-projects
codex plugin add dnspy-mcp@codex-plugins-projects
codex plugin add github@codex-plugins-projects
```

仓库在 Codex 中的标识是 `codex-plugins-projects`。如果已经添加了同名本地仓库，可继续使用本地源，无需重复添加。若有多个 Unity 插件，请认准 `unity@codex-plugins-projects`。

## 查看和更新

```sh
# 查看已安装和可安装的插件
codex plugin list --marketplace codex-plugins-projects --available --json

# 刷新从 GitHub 添加的仓库
codex plugin marketplace upgrade codex-plugins-projects
```

若使用本地克隆，在仓库根目录运行 `codex plugin marketplace add .` 即可添加本地源。之后通过 Git 更新工作目录。刷新仓库后，按需重新安装有更新的插件。

## Blender 0.4.1

| 技能 | 用途 |
| --- | --- |
| [`blender:setup`](plugins/blender/skills/setup/SKILL.md) | 查找 Blender、验证命令行和 bpy。获得明确授权后可安装 Blender。 |
| [`blender:cli`](plugins/blender/skills/cli/SKILL.md) | 使用 Blender 进行建模、查看渲染预览并修改同一项目，也支持批量渲染和格式转换。 |

插件使用本机 Blender 自带的命令行，无需额外的 MCP 服务。安装插件不会自动安装 Blender。交互建模需要可见桌面和读取预览图的能力，详见[原插件中文说明](plugins/blender/README_CN.md)。

本仓库保留 Z.ai 发布的 `zcode-plugins-official/blender` 0.4.1 的全部原始文件及其 [GPL-3.0-or-later 许可](plugins/blender/LICENSE)。新增了 [Agent Plugins 清单](plugins/blender/plugin.json) 和 [Codex 兼容清单](plugins/blender/.codex-plugin/plugin.json)。[图标](plugins/blender/assets/blender.png) 取自 Blender 5.3.1 的应用资源，用于标识所操作的软件。

## Unity CLI (Z.ai) 0.1.6

| 技能 | 用途 |
| --- | --- |
| [`unity:unity-setup`](plugins/unity/skills/unity-setup/SKILL.md) | 检查 CLI、编辑器版本和项目环境，排查安装、许可与连接问题。 |
| [`unity:unity-cli`](plugins/unity/skills/unity-cli/SKILL.md) | 通过 Unity CLI 编辑场景和资源、执行 C#、调试运行中的游戏，也提供构建和测试指引。 |

在 Unity 项目根目录新建对话后，可以先说「只读检查当前项目的 Unity CLI、编辑器版本和 Pipeline 连接状态」。

插件不会自动安装 Unity 软件或注册 MCP 服务。调用编辑器需要 Unity CLI、匹配项目版本的编辑器和有效许可。实时操作需要运行中的 Unity 6 或更高版本编辑器及项目内的 Unity Pipeline 包。可选的[只读检查脚本](plugins/unity/skills/unity-setup/scripts/check-environment.mjs) 使用 Node.js。

本仓库保留 `zcode-plugins-official/unity` 的全部原始文件。版本以[源清单](plugins/unity/.zcode-plugin/plugin.json)的 0.1.6 为准，[原中文说明](plugins/unity/README_CN.md)仍标注 0.1.4。新增了 [Agent Plugins 清单](plugins/unity/plugin.json) 和 [Codex 兼容清单](plugins/unity/.codex-plugin/plugin.json)，并将源清单引用的[图标](plugins/unity/assets/unity.png)保存在本地。Unity 官方技能、Z.ai 辅助脚本及图标的来源和许可见[第三方声明](plugins/unity/THIRD_PARTY_NOTICES.md)。

## dnSpy MCP 0.1.0

从 [sgs844575/ZCodePlugins](https://github.com/sgs844575/ZCodePlugins/tree/b0fe605bffbeda44a7a77df010eda816eba41560/dnspy-mcp) 迁移，随包提供 Windows 版 dnSpy.Mcp 6.6.0 和依赖。安装后可在新对话中选择 **dnSpy MCP**，例如「请只读分析这个 DLL，列出公开类型并找到调用指定方法的位置」。

原有主技能和三个命令已适配成四个 Codex 技能。默认启用编辑功能。仅需查看时可设置 `DNSPY_MCP_READ_ONLY=1`。详见[插件说明、配置与验证方法](plugins/dnspy-mcp/README.md)。

dnSpy MCP 沿用 [GPL-3.0-only 许可](plugins/dnspy-mcp/LICENSE)。随包 EXE 未带 Authenticode 签名，插件说明中提供了来源提交和 SHA-256 校验值。

## GitHub CLI (Z.ai) 0.1.4

安装后新建对话，选择 **GitHub CLI (Z.ai)**，试着说「检查本机 gh 版本、GitHub 主机和当前登录账号」。

本地提交只用 Git。远程操作依赖本机 GitHub CLI（`gh`）的登录状态。插件不会自动安装软件或登录。详见[十个技能与配置](plugins/github/README_CN.md)和[上游授权说明](plugins/github/UPSTREAM.md)。

## 维护仓库

- 新增插件时，在 `plugins/<插件名>/` 放置插件，再向 [`marketplace.json`](.agents/plugins/marketplace.json) 的 `plugins` 数组添加一项。插件路径相对于仓库根目录，例如 `./plugins/blender`。
- 从 ZCode 官方仓库迁移插件时，将该仓库根目录的 `LICENSE`（Apache License 2.0）原样复制到插件内的 `licenses/zcode-plugins/LICENSE`，并保留插件原有的许可和第三方声明。[Blender](plugins/blender/licenses/zcode-plugins/LICENSE)、[Unity](plugins/unity/licenses/zcode-plugins/LICENSE) 和 [GitHub CLI](plugins/github/licenses/zcode-plugins/LICENSE) 均随包附带这份文件。独立开发的 dnSpy MCP 沿用自己的许可。
- 更新插件时，保持 `plugin.json` 和 `.codex-plugin/plugin.json` 中的名称、版本和展示信息一致。修改源码后重新安装插件，让 Codex 加载更新后的副本。
