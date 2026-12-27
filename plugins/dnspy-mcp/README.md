# dnSpy MCP

在 Windows 上用 Codex 浏览 .NET DLL 和 EXE，反编译为 C#、IL 或 VB，查找调用关系，提取资源或修改程序集副本。插件内置 dnSpy.Mcp 6.6.0，通过标准输入输出在本机运行。需要 .NET Framework 4.8 或兼容的更高版本，无需单独安装 dnSpy 图形界面。

## 安装与试用

按[仓库安装说明](https://github.com/sgs844575/CodexPlugins#从-github-安装)添加 **CodexPlugins** 后，选择 **dnSpy MCP** 安装，或使用 PowerShell。

```powershell
codex plugin add dnspy-mcp@codex-plugins-projects
```

新建对话并选择 **dnSpy MCP**。先试试「调用 dnspy 的 list_languages 查看支持的反编译语言」。在项目中可以指定文件和任务，例如「把 bin 目录里 TextLib.dll 的 LocalDemo.Label::Describe 反编译成 C#，列出调用它的方法，保留原文件」。

## 从 ZCode 迁移

原来的三个斜杠命令已改为 Codex 技能。可以直接描述需求，也可以按下表选择技能。

| 原入口 | Codex 技能 | 功能 |
| --- | --- | --- |
| 主技能 | [`dnspy-mcp:dnspy`](skills/dnspy/SKILL.md) | 载入模块、查看类型和资源、导出项目 |
| `/dnspy-decompile` | [`dnspy-mcp:dnspy-decompile`](skills/dnspy-decompile/SKILL.md) | 指定类型、成员、语言及分页 |
| `/dnspy-analyze` | [`dnspy-mcp:dnspy-analyze`](skills/dnspy-analyze/SKILL.md) | 引用、继承、字符串搜索和 token 解析 |
| `/dnspy-patch` | [`dnspy-mcp:dnspy-patch`](skills/dnspy-patch/SKILL.md) | 修改、另存副本并重新加载验证 |

服务名为 `dnspy`。默认开放 29 个工具，设置只读模式后开放 16 个。编辑先发生在内存里。**直接调用 `save_module` 时省略 `outFile` 会覆盖原文件且不备份。** 编辑技能默认另存副本。保存到新路径后，原模块仍指向编辑过的内存状态，因此要重新打开副本进行验证。

## 配置

原 ZCode 插件中的五个选项改用启动 Codex 的进程环境变量。下面的示例只影响当前 PowerShell 及从中启动的进程。

```powershell
$env:DNSPY_MCP_READ_ONLY = '1'
$env:DNSPY_MCP_LANG = 'csharp'
$env:DNSPY_MCP_OUT_DIR = Join-Path (Get-Location) 'dnspy-output'
codex
```

| 环境变量 | 原选项 | 用途 |
| --- | --- | --- |
| `DNSPY_MCP_READ_ONLY` | `read_only` | 设为 `1` 或 `true` 禁用程序集编辑与文件导出。默认允许。 |
| `DNSPY_MCP_LANG` | `lang` | 默认 `csharp`，也支持 `il`、`vb`、`il-with-csharp`。 |
| `DNSPY_MCP_MAX_CHARS` | `max_chars` | 单次反编译输出上限，默认为 60000 个字符。 |
| `DNSPY_MCP_OUT_DIR` | `out_dir` | `decompile` 和 `export_project` 解析相对输出路径时使用的基准目录。 |
| `DNSPY_MCP_LOG` | `log` | 可选诊断日志的绝对路径。默认不写日志。 |

桌面端需让 Codex 进程继承相同的环境变量，修改后重新启动。安装插件不会替你设置全局变量。

**手动调用工具时请使用绝对路径。** 随包的 6.6.0 版服务在提取资源时，会将 `extract_resource` 的相对 `outFile` 解析到进程工作目录，即使已设置 `DNSPY_MCP_OUT_DIR`。工作目录可能位于插件缓存中。

## 运行文件与排查

[标准清单](plugin.json)搭配 [mcp.json](mcp.json)，[Codex 兼容清单](.codex-plugin/plugin.json)搭配 [.mcp.json](.mcp.json)。两种配置都通过相对路径启动 `./bin/dnSpy.Mcp.exe mcp`，无需手动向全局配置重复注册服务。

若服务未加载，可在本插件目录中运行以下只读命令。

```powershell
& '.\bin\dnSpy.Mcp.exe' version
& '.\bin\dnSpy.Mcp.exe' languages
& '.\bin\dnSpy.Mcp.exe' decompile --help
```

## 来源与维护

- 插件版本沿用 [ZCodePlugins 的 dnspy-mcp 0.1.0](https://github.com/sgs844575/ZCodePlugins/tree/b0fe605bffbeda44a7a77df010eda816eba41560/dnspy-mcp)。`bin/` 中的 23 个文件与该提交一致。该 EXE 未带 Authenticode 签名，原始 SHA-256 为 `6a93ef4b754f4e821b3684794a437e68e90d3b6b55612bdd58abdef38178c536`。
- 原插件标注 [GPL-3.0-only](LICENSE)，作者为 dnSpyEx / dnSpy.Mcp contributors。随包依赖保留各自的许可。图标取自本机 dnSpy 源码树中的 `dnSpy/dnSpy/Images/dnSpy.ico`，转换为 PNG 供 Codex 使用。
- 此次适配调整了插件清单、服务路径、技能、文档和打包脚本。日常使用无需构建。维护者如有包含 `dnSpy/dnSpy.Mcp` 且支持 `net48` 的源码树，可在 Git Bash 中从插件目录运行 `bash scripts/pack.sh <源码根目录>`。该[脚本](scripts/pack.sh)会构建并更新 `bin/`，更新后应核对依赖和版本信息。
