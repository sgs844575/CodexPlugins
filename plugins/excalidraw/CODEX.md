# Excalidraw · Codex 0.3.4

在 Codex 中安装 `excalidraw@codex-plugins-projects`，新建对话后可以说「列出 Excalidraw 画板，再帮我把指定画板导出为 .excalidraw 文件。」

插件通过 Node.js 启动本地 `excalidraw` MCP 服务。上游要求 Node.js 24 或更新版。服务和网页资源均随包提供，无需在安装目录执行 npm install。交互面板依赖宿主支持 MCP Apps，插件能加载工具并不代表当前客户端能显示面板。

## 工作区与配置

默认工作区为 `~/CodexPluginWorkspaces/excalidraw`，首次使用时创建。插件不会把安装缓存当作工作区，也不会自动切换到对话的目录。使用已有项目时，创建 UTF-8 配置文件 `~/.config/codex-plugins/excalidraw.json`。将示例路径改为已存在的项目和程序的绝对路径，省略不需要的字段。修改后新建会话。

```json
{
  "workspace": "D:/Projects/Diagrams"
}
```

`~` 表示用户主目录，Windows 对应 `%USERPROFILE%`。不要将整个用户主目录或磁盘根目录授权给插件。在包目录运行 `node start.mjs --show-config` 可查看路径，配置中不要存放口令或令牌。服务内部数据保存在 Codex 分配的插件数据目录，独立运行时保存在 `~/.local/share/codex-plugins/excalidraw`。

## 可用功能与依赖

- 画板与历史版本通过 Node.js 内置 SQLite 按工作区隔离保存。可调用 `list_diagrams`、`read_scene`、`create_diagram` 和 `apply_operations`。写入时使用最新的 revision。
- `export_diagram` 可导出 .excalidraw 文件，手绘、PNG 和 SVG 面板导出需要兼容的交互视图。导入现有画图文件不会自动覆盖原件。
- Windows 构建补丁修正浏览器打包许可文件的路径分隔符。

## 来源与构建

源代码来自 [zai-org/zcode-plugins](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/ui-plugins/excalidraw)。构建环境使用 Node.js 24.14.0 和 pnpm 10.33.2。在该仓库的独立副本中执行下列命令。请将补丁路径改为此插件中的 [codex-build.patch](codex-build.patch) 的实际路径。

```sh
git checkout --detach 35fbf90512809331040e83ea07952b183cb78f8a
git apply /path/to/excalidraw/codex-build.patch
pnpm install --frozen-lockfile --ignore-scripts
pnpm --dir ui-plugins/excalidraw build
```

将生成的 `ui-plugins/excalidraw/dist/` 作为插件的 `dist/`，保留 Codex 的 [启动器](start.mjs)、[服务清单](mcp.json)、技能及原始许可。详见[第三方依赖声明](dist/THIRD_PARTY_NOTICES.txt)和 [ZCode 仓库许可](licenses/zcode-plugins/LICENSE)。
