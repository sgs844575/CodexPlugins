# Typst Workbench · Codex 0.2.0

在 Codex 中安装 `typst-workbench@codex-plugins-projects`，新建对话后可以说「请用 status 检查 Typst 版本和可用的 .typ 文件。」

插件通过 Node.js 启动本地 `typst` MCP 服务。上游要求 Node.js 24 或更新版。服务和网页资源均随包提供，无需在安装目录执行 npm install。交互面板依赖宿主支持 MCP Apps，插件能加载工具并不代表当前客户端能显示面板。

## 工作区与配置

默认工作区为 `~/CodexPluginWorkspaces/typst-workbench`，首次使用时创建。插件不会把安装缓存当作工作区，也不会自动切换到对话的目录。使用已有项目时，创建 UTF-8 配置文件 `~/.config/codex-plugins/typst-workbench.json`。将示例路径改为已存在的项目和程序的绝对路径，省略不需要的字段。修改后新建会话。

```json
{
  "workspace": "D:/Projects/Papers",
  "typstPath": "D:/Tools/Typst/typst.exe"
}
```

`~` 表示用户主目录，Windows 对应 `%USERPROFILE%`。不要将整个用户主目录或磁盘根目录授权给插件。在包目录运行 `node start.mjs --show-config` 可查看路径，配置中不要存放口令或令牌。服务内部数据保存在 Codex 分配的插件数据目录，独立运行时保存在 `~/.local/share/codex-plugins/typst-workbench`。

## 可用功能与依赖

- `status` 可报告编译器缺失或当前状态。编译和预览需要独立安装 Typst CLI，`typstPath` 可指定可执行文件绝对路径。
- 可用 `set_main` 选择主文件，`check` 查看错误并用 `export_pdf` 导出。编译引用外部包的文档可能下载资源。
- 实时预览需要宿主支持 MCP Apps 及相应的 PDF 渲染权限。PDF.js 运行数据和第三方授权随包附送。

## 来源与构建

源代码来自 [zai-org/zcode-plugins](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/ui-plugins/typst-workbench)。构建环境使用 Node.js 24.14.0 和 pnpm 10.33.2。在该仓库的独立副本中执行下列命令。

```sh
git checkout --detach 35fbf90512809331040e83ea07952b183cb78f8a
pnpm install --frozen-lockfile --ignore-scripts
pnpm --dir ui-plugins/typst-workbench build
```

将生成的 `ui-plugins/typst-workbench/dist/` 作为插件的 `dist/`，保留 Codex 的 [启动器](start.mjs)、[服务清单](mcp.json)、技能及原始许可。详见[第三方依赖声明](dist/THIRD_PARTY_NOTICES.txt)和 [ZCode 仓库许可](licenses/zcode-plugins/LICENSE)。
