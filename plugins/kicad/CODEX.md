# KiCad · Codex 0.6.1

在 Codex 中安装 `kicad@codex-plugins-projects`，新建对话后可以说「请调用 kicad_edit_status 检查是否存在编辑会话，不改动电路板。」

插件通过 Node.js 启动本地 `kicad` MCP 服务。上游要求 Node.js 24 或更新版。服务和网页资源均随包提供，无需在安装目录执行 npm install。交互面板依赖宿主支持 MCP Apps，插件能加载工具并不代表当前客户端能显示面板。

## 工作区与配置

默认工作区为 `~/CodexPluginWorkspaces/kicad`，首次使用时创建。插件不会把安装缓存当作工作区，也不会自动切换到对话的目录。使用已有项目时，创建 UTF-8 配置文件 `~/.config/codex-plugins/kicad.json`。将示例路径改为已存在的项目和程序的绝对路径，省略不需要的字段。修改后新建会话。

```json
{
  "workspace": "D:/Projects/Boards",
  "kicadApp": "C:/Program Files/KiCad/10.0",
  "pythonPath": "D:/Envs/kicad/Scripts/python.exe",
  "pcbnewPython": "C:/Program Files/KiCad/10.0/bin/python.exe"
}
```

`~` 表示用户主目录，Windows 对应 `%USERPROFILE%`。不要将整个用户主目录或磁盘根目录授权给插件。在包目录运行 `node start.mjs --show-config` 可查看路径，配置中不要存放口令或令牌。服务内部数据保存在 Codex 分配的插件数据目录，独立运行时保存在 `~/.local/share/codex-plugins/kicad`。

## 可用功能与依赖

- MCP 服务需要 Python 3.11 或更新版。单独准备一个虚拟环境，安装 `fastmcp>=4,<5`、`pydantic>=2,<3` 和 `numpy>=2,<3`。可选的实时联动还需要 `kicad-python>=0.8,<0.9`。隔离测试环境使用 Python 3.14 与 FastMCP 4.2.11。用 `pythonPath` 指向该解释器。启动器也会搜索 PATH，但不会自动联网安装依赖。如果 Python 未配置，服务只提供安装提示和面板诊断。
- 电路板操作需要安装 KiCad 10、官方元件库及封装库。`kicadApp` 指向 KiCad 安装根目录，macOS 使用 `/Applications/KiCad/KiCad.app`。`pcbnewPython` 指向能导入 `pcbnew` 的 KiCad Python，通常与 MCP 服务使用的 Python 不同。Linux 支持从 PATH 调用 `kicad-cli` 并在 `/usr/share/kicad` 查找库。
- 可用 `kicad_info` 检查实际能力。自动启动外部 PCB 编辑器的上游实现只支持 macOS。其他系统需手动打开导出文件。DRC、布线、制造文件导出及 KiCad 实时硬件工作流需另行实测。
- Windows 适配补充安装目录及 CLI 查找、Python 环境选择和 UTF-8 通信。

## 来源与构建

源代码来自 [zai-org/zcode-plugins](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/ui-plugins/kicad)。构建环境使用 Node.js 24.14.0 和 pnpm 10.33.2。在该仓库的独立副本中执行下列命令。请将补丁路径改为此插件中的 [codex-build.patch](codex-build.patch) 的实际路径。

```sh
git checkout --detach 35fbf90512809331040e83ea07952b183cb78f8a
git apply /path/to/kicad/codex-build.patch
pnpm install --frozen-lockfile --ignore-scripts
pnpm --dir ui-plugins/kicad build
```

将生成的 `ui-plugins/kicad/dist/` 作为插件的 `dist/`，保留 Codex 的 [启动器](start.mjs)、[服务清单](mcp.json)、技能及原始许可。详见[第三方依赖声明](dist/THIRD_PARTY_NOTICES.txt)和 [ZCode 仓库许可](licenses/zcode-plugins/LICENSE)。
