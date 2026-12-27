# Unreal Engine · Codex

通过本机 Unreal Editor 的 MCP 服务发现工具集，检查关卡、场景对象和蓝图，在操作前核对目标工程。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **Unreal Engine**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add unreal-engine@codex-plugins-projects
```

新建对话并选择插件，可以说「检查本机 Unreal Editor 的 MCP 连接，只读取当前项目及关卡名称。」

## 使用条件

已启动且开启 MCP 的 Unreal Editor，默认使用本机端口 8000。

MCP 服务 `unreal-mcp` 的地址为 `http://127.0.0.1:8000/mcp`。请先验证目标编辑器可以从当前工作环境访问。

使用源插件默认回环地址。先启动目标工程并打开编辑器的 MCP 服务。如需变更端口，请同步修改本地源中的两个 MCP 配置文件并重新安装，保留回环地址。先列工具集并只读确认当前关卡。

## 已适配的技能

- [`unreal-engine:create-toolset`](skills/create-toolset/SKILL.md)
- [`unreal-engine:unreal-mcp`](skills/unreal-mcp/SKILL.md)
- [`unreal-engine:unreal-skill`](skills/unreal-skill/SKILL.md)

## 来源与许可

由 `plugins/unreal-engine` 0.1.3 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
