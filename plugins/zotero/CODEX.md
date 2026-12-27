# Zotero · Codex 0.2.2

在 Codex 中安装 `zotero@codex-plugins-projects`，新建对话后可以说「请只读列出本机 Zotero 的文献分类。」

插件通过 Node.js 启动本地 `zotero` MCP 服务。上游要求 Node.js 24 或更新版。服务和网页资源均随包提供，无需在安装目录执行 npm install。交互面板依赖宿主支持 MCP Apps，插件能加载工具并不代表当前客户端能显示面板。

## 工作区与配置

默认工作区为 `~/CodexPluginWorkspaces/zotero`，首次使用时创建。插件不会把安装缓存当作工作区，也不会自动切换到对话的目录。使用已有项目时，创建 UTF-8 配置文件 `~/.config/codex-plugins/zotero.json`。将示例路径改为已存在的项目和程序的绝对路径，省略不需要的字段。修改后新建会话。

```json
{
  "workspace": "D:/Projects/References",
  "zoteroUrl": "http://127.0.0.1:23119"
}
```

`~` 表示用户主目录，Windows 对应 `%USERPROFILE%`。不要将整个用户主目录或磁盘根目录授权给插件。在包目录运行 `node start.mjs --show-config` 可查看路径，配置中不要存放口令或令牌。服务内部数据保存在 Codex 分配的插件数据目录，独立运行时保存在 `~/.local/share/codex-plugins/zotero`。

## 可用功能与依赖

- 安装 Zotero 7 或更新版，开启本地 API。默认连接 `http://127.0.0.1:23119`，`zoteroUrl` 仅接受不含用户名、密钥、查询串或路径的 HTTP 回环地址。
- 通过 `list_collections` 核实连接，使用 `search_library` 检索。只在 Zotero 提示时由用户授权写入。禁止直接修改数据库文件。
- 读取和检索可通过工具执行。面板内 PDF 阅读和选中文字还需要兼容的 MCP Apps 宿主。

## 来源与构建

源代码来自 [zai-org/zcode-plugins](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/ui-plugins/zotero)。构建环境使用 Node.js 24.14.0 和 pnpm 10.33.2。在该仓库的独立副本中执行下列命令。

```sh
git checkout --detach 35fbf90512809331040e83ea07952b183cb78f8a
pnpm install --frozen-lockfile --ignore-scripts
pnpm --dir ui-plugins/zotero build
```

将生成的 `ui-plugins/zotero/dist/` 作为插件的 `dist/`，保留 Codex 的 [启动器](start.mjs)、[服务清单](mcp.json)、技能及原始许可。详见[第三方依赖声明](dist/THIRD_PARTY_NOTICES.txt)和 [ZCode 仓库许可](licenses/zcode-plugins/LICENSE)。
