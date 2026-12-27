# OpenPencil · Codex 0.3.2

在 Codex 中安装 `openpencil@codex-plugins-projects`，新建对话后可以说「请先列出工作区的 .fig 和 .pen 文件，再只读概述我选中的设计稿。」

插件通过 Node.js 启动本地 `design` MCP 服务。上游要求 Node.js 24 或更新版。服务和网页资源均随包提供，无需在安装目录执行 npm install。交互面板依赖宿主支持 MCP Apps，插件能加载工具并不代表当前客户端能显示面板。

## 工作区与配置

默认工作区为 `~/CodexPluginWorkspaces/openpencil`，首次使用时创建。插件不会把安装缓存当作工作区，也不会自动切换到对话的目录。使用已有项目时，创建 UTF-8 配置文件 `~/.config/codex-plugins/openpencil.json`。将示例路径改为已存在的项目和程序的绝对路径，省略不需要的字段。修改后新建会话。

```json
{
  "workspace": "D:/Projects/Designs",
  "enableEval": false
}
```

`~` 表示用户主目录，Windows 对应 `%USERPROFILE%`。不要将整个用户主目录或磁盘根目录授权给插件。在包目录运行 `node start.mjs --show-config` 可查看路径，配置中不要存放口令或令牌。服务内部数据保存在 Codex 分配的插件数据目录，独立运行时保存在 `~/.local/share/codex-plugins/openpencil`。

## 可用功能与依赖

- 上游市场将该插件标为未上架。无需面板即可列出设计文件（list_designs）、创建空白 .fig（new_design，open 设为 false）、打开文件（open_design）、将 .pen 转为新的 .fig（convert_pen_to_fig）和读取 .fig 的页、图层与顶层节点摘要（describe_design）。以上操作均已在临时工作区测试。读取现有 .pen 的结构前需先经用户同意另存为 .fig，保留原件。
- 实时编辑、选中节点与视觉导出依赖可连接本地 WebSocket、执行 WebAssembly 和编译设计格式所需脚本的 MCP Apps 宿主。面板若无法连接，请使用无界面读取功能。启动时本机服务分配临时回环端口与随机访问令牌。
- `enableEval` 默认为 `false`。开启会允许运行任意 Figma Plugin API 脚本。仅在理解影响且信任工作区与脚本时才可启用。
- 编辑器使用 OpenPencil 0.14.0 固定提交 `c29654cd07ac46b53e76c16b18505919f16571be`。服务端按包内相对路径加载 Skia 资源。构建还需要 curl、tar、Bun 1.3.11 和访问固定版本的上游源码及其依赖。构建前将 BUN_BIN 设为该可执行文件的绝对路径。构建使用固定的 Bun 锁文件，不需要运行依赖的安装脚本。

## 来源与构建

源代码来自 [zai-org/zcode-plugins](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/ui-plugins/openpencil)。构建环境使用 Node.js 24.14.0 和 pnpm 10.33.2。在该仓库的独立副本中执行下列命令。请将补丁路径改为此插件中的 [codex-build.patch](codex-build.patch) 的实际路径。

```sh
git checkout --detach 35fbf90512809331040e83ea07952b183cb78f8a
git apply /path/to/openpencil/codex-build.patch
pnpm install --frozen-lockfile --ignore-scripts
pnpm --dir ui-plugins/openpencil build
```

将生成的 `ui-plugins/openpencil/dist/` 作为插件的 `dist/`，保留 Codex 的 [启动器](start.mjs)、[服务清单](mcp.json)、技能及原始许可。详见[第三方依赖声明](dist/THIRD_PARTY_NOTICES.txt)和 [ZCode 仓库许可](licenses/zcode-plugins/LICENSE)。
