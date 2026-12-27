# RFAuto · Codex

本地启动器使用 PATH 里的 `python`（Python 3.10+）。射频仿真还需要安装 `rfauto[mcp]` 的 Python 3.10–3.12 环境及所选求解器。安装插件不会自动安装这些依赖。仅有 `rf_env_doctor` 时可请求“检查 RFAuto 运行环境”，诊断会列出上游固定版本及安装方式。

可选配置文件为 `~/.config/codex-plugins/rfauto.json`，示例如下。只填已有的绝对路径。`rfautoSrc` 可指向单独检出并审阅过的上游 `src` 目录。

```json
{"pythonPath":"D:/Tools/rfauto/Scripts/python.exe","workspace":"D:/RF/experiments"}
```

默认使用启动器的 Python 环境，工作目录为 `~/CodexPluginWorkspaces/rfauto`。更改配置后请重启会话。直接运行启动器时可通过 `RFAUTO_PYTHON`、`RFAUTO_SRC` 覆盖，同一环境中的 `RFAUTO_PLUGIN_DATA/launcher.json` 可作后备。

`rf-check` 和 `rf-judge` 已分别转换为 Codex 技能。可请求“只读验证给定 Touchstone 文件并说明证据”。求解器、许可证和计算资源由用户提供。请按本次发现的工具选择能力，勿把诊断模式当成已经运行的求解器。
