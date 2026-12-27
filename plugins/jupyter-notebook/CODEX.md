# Jupyter Notebook · Codex 0.2.1

在 Codex 中安装 `jupyter-notebook@codex-plugins-projects`，新建对话后可以说「先列出当前已连接的 Jupyter 服务，不启动内核。」

插件通过 Node.js 启动本地 `jupyter-notebook` MCP 服务。上游要求 Node.js 24 或更新版。服务和网页资源均随包提供，无需在安装目录执行 npm install。交互面板依赖宿主支持 MCP Apps，插件能加载工具并不代表当前客户端能显示面板。

## 工作区与配置

默认工作区为 `~/CodexPluginWorkspaces/jupyter-notebook`，首次使用时创建。插件不会把安装缓存当作工作区，也不会自动切换到对话的目录。使用已有项目时，创建 UTF-8 配置文件 `~/.config/codex-plugins/jupyter-notebook.json`。将示例路径改为已存在的项目和程序的绝对路径，省略不需要的字段。修改后新建会话。

```json
{
  "workspace": "D:/Projects/Notebook",
  "pythonPath": "D:/Projects/Notebook/.venv/Scripts/python.exe"
}
```

`~` 表示用户主目录，Windows 对应 `%USERPROFILE%`。不要将整个用户主目录或磁盘根目录授权给插件。在包目录运行 `node start.mjs --show-config` 可查看路径，配置中不要存放口令或令牌。服务内部数据保存在 Codex 分配的插件数据目录，独立运行时保存在 `~/.local/share/codex-plugins/jupyter-notebook`。

## 可用功能与依赖

- `list_servers` 可在没有 Jupyter 服务时使用。启动本地服务需要安装了 `jupyter-server` 和 `ipykernel` 的 Python，`pythonPath` 可指定其绝对路径。
- 有权访问远程服务器时可连接已有 Jupyter Server。运行单元格会执行任意代码，启动服务、联网、安装依赖和运行单元格前请确认来源与操作意图。
- 兼容面板支持查看和编辑单元格。没有面板时可用 `open_notebook`、`read_notebook` 和 `edit_notebook` 等工具。

## 来源与构建

源代码来自 [zai-org/zcode-plugins](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/ui-plugins/jupyter-notebook)。构建环境使用 Node.js 24.14.0 和 pnpm 10.33.2。在该仓库的独立副本中执行下列命令。

```sh
git checkout --detach 35fbf90512809331040e83ea07952b183cb78f8a
pnpm install --frozen-lockfile --ignore-scripts
pnpm --dir ui-plugins/jupyter-notebook build
```

将生成的 `ui-plugins/jupyter-notebook/dist/` 作为插件的 `dist/`，保留 Codex 的 [启动器](start.mjs)、[服务清单](mcp.json)、技能及原始许可。详见[第三方依赖声明](dist/THIRD_PARTY_NOTICES.txt)和 [ZCode 仓库许可](licenses/zcode-plugins/LICENSE)。
