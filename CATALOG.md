# CodexPlugins 插件目录

当前工作树提供 **40 个可独立安装的插件**，合计 151 个技能和 30 项 MCP 服务配置。点击插件名称可查看配置、示例和运行限制。表中的安装名用在 `codex plugin add` 命令里。

首次使用本地源时，在仓库根目录运行 `codex plugin marketplace add .`。已添加本地源的用户可直接按需安装，例如安装 Godot 和 Obsidian。

```sh
codex plugin add godot@codex-plugins-projects
codex plugin add obsidian@codex-plugins-projects
```

插件名相同的其他市场可能提供不同实现。选择时请核对市场 ID 为 `codex-plugins-projects`。使用 GitHub 源时，实际可见条目由所选远程版本决定。

## 开发和云服务

| 插件与使用说明 | 安装名 | 版本 | 技能数 | 主要用途 | 运行条件 |
| --- | --- | --- | ---: | --- | --- |
| [Codex 使用统计](plugins/codex-usage/README.md) | `codex-usage` | 0.4.1 | 1 | 查看 Token 趋势、缓存、套餐额度变化与各模型可用 Token 估算 | Node.js 22.13+，支持 Codex 面板与浏览器 |
| [GitHub CLI (Z.ai)](plugins/github/README_CN.md) | `github` | 0.1.4 | 10 | 提交代码并管理 PR、Issue 和 Actions | Git、gh，批量导入 Secrets 还需 Python |
| [GitLab CLI](plugins/gitlab/CODEX.md) | `gitlab` | 0.1.3 | 3 | 管理合并请求、议题和 CI 流水线 | 本机 Git、glab 和 GitLab 登录 |
| [阿里云 CLI](plugins/alibaba-cloud-cli/CODEX.md) | `alibaba-cloud-cli` | 0.1.2 | 2 | 核对云账号、地域和资源变更 | 本机 aliyun CLI 及云账号 |
| [腾讯云 CloudBase](plugins/cloudbase-skills/CODEX.md) | `cloudbase-skills` | 0.1.0 | 1 | 开发小程序、云函数和云数据库 | Node.js 和 npx，云端操作需授权 |
| [Apify](plugins/apify/CODEX.md) | `apify` | 1.0.2 | 7 | 查找、运行和开发 Apify Actor | Apify 登录，开发按需使用 CLI 或 SDK，运行可能计费 |
| [AutoResearch](plugins/autoresearch/CODEX.md) | `autoresearch` | 0.1.0 | 6 | 用可重复的基准评估实验改动 | Node.js 22.18+ 或 24+、Git、Bash 和独立工作树 |
| [Mimosa](plugins/mimosa/CODEX.md) | `mimosa` | 1.0.4 | 4 | 在本地显式检查代码变更 | Node.js 22+，封装的上游引擎需显式启用 |
| [dnSpy MCP](plugins/dnspy-mcp/README.md) | `dnspy-mcp` | 0.1.0 | 4 | 浏览 .NET 程序集和反编译 | Windows 和 .NET Framework 4.8 |

## 办公与知识管理

| 插件与使用说明 | 安装名 | 版本 | 技能数 | 主要用途 | 运行条件 |
| --- | --- | --- | ---: | --- | --- |
| [钉钉 Workspace CLI](plugins/dingtalk-cli/CODEX.md) | `dingtalk-cli` | 0.1.1 | 2 | 管理钉钉工作区和登录授权 | 本机 dws 和钉钉账号 |
| [企业微信 CLI](plugins/wecom-cli/CODEX.md) | `wecom-cli` | 0.1.1 | 2 | 管理企微消息、文档、表格和日历 | 本机 wecom-cli 和企业微信登录 |
| [飞书与 Lark CLI](plugins/lark-cli/CODEX.md) | `lark-cli` | 0.1.2 | 2 | 查询文档、表格、日历和消息 | 本机 lark-cli、应用配置及登录 |
| [腾讯会议 CLI](plugins/tencent-meeting-cli/CODEX.md) | `tencent-meeting-cli` | 0.1.3 | 2 | 查询会议、录制和参会报告 | 本机 tmeet 和 OAuth 登录 |
| [Obsidian](plugins/obsidian/CODEX.md) | `obsidian` | 0.1.2 | 9 | 编辑笔记、Bases 数据库和 Canvas 白板 | 文件编辑可离线，连接知识库按需使用 Obsidian、Defuddle 和 Knap |

## 游戏和三维创作

| 插件与使用说明 | 安装名 | 版本 | 技能数 | 主要用途 | 运行条件 |
| --- | --- | --- | ---: | --- | --- |
| [Blender](plugins/blender/README_CN.md) | `blender` | 0.4.1 | 2 | 建模、渲染和格式转换 | 本机 Blender 和 bpy |
| [Unity CLI (Z.ai)](plugins/unity/README_CN.md) | `unity` | 0.1.6 | 2 | 编辑场景、调试并运行测试 | Unity CLI、Unity Editor 和 Pipeline |
| [Godot CLI](plugins/godot/CODEX.md) | `godot` | 0.4.0 | 3 | 在桌面编辑器中开发和预览 Godot 项目 | 本机 Godot，预览需要可见桌面 |
| [Unreal Engine](plugins/unreal-engine/CODEX.md) | `unreal-engine` | 0.1.3 | 3 | 在本机虚幻编辑器中搭建关卡和蓝图 | 已启动且开启 MCP 的 Unreal Editor，默认使用本机端口 8000 |
| [Hyper3D Rodin](plugins/hyper3d-rodin/CODEX.md) | `hyper3d-rodin` | 0.1.1 | 1 | 创建、拆分和下载三维模型 | Hyper3D OAuth，生成和拆分消耗额度 |
| [Tripo 3D · 国内站](plugins/tripo-3d/CODEX.md) | `tripo-3d` | 0.1.4 | 2 | 制作、绑定和导出三维资产 | Tripo 国内站账号及 OAuth，生成消耗积分 |
| [RuiC 全息闪卡](plugins/ruic-card/CODEX.md) | `ruic-card` | 1.1.1 | 2 | 制作可交互的立体闪卡和动画 | Python、Blender，网页预览和渲染按需使用 Node.js、浏览器及 FFmpeg |

## 图像、视频与音频

| 插件与使用说明 | 安装名 | 版本 | 技能数 | 主要用途 | 运行条件 |
| --- | --- | --- | ---: | --- | --- |
| [可灵 AI · 国际站](plugins/kling-ai/CODEX.md) | `kling-ai` | 1.0.0 | 4 | 使用国际站制作图片、视频和音频 | kling.ai 国际站账号和 OAuth，生成可能计费 |
| [可灵 AI · 国内站](plugins/kling-ai-cn/CODEX.md) | `kling-ai-cn` | 1.0.0 | 4 | 使用国内站制作图片、视频和音频 | klingai.com 国内站账号和 OAuth，生成可能计费 |
| [LibTV CLI](plugins/libtv-cli/CODEX.md) | `libtv-cli` | 0.2.0 | 2 | 组织视频画布、节点和素材 | 本机 libtv 和账号，生成可能计费 |
| [Video Agent Kit（本地剪辑）](plugins/video-agent-kit/CODEX.md) | `video-agent-kit` | 0.5.2 | 5 | 检查素材、处理字幕和本地剪辑 | Python 3.10+、FFmpeg 及 FFprobe |

## 图表、设计与工程

| 插件与使用说明 | 安装名 | 版本 | 技能数 | 主要用途 | 运行条件 |
| --- | --- | --- | ---: | --- | --- |
| [Excalidraw](plugins/excalidraw/CODEX.md) | `excalidraw` | 0.3.4 | 1 | 创建和修改本地手绘风格示意图 | 建议 Node.js 24 和本地工作区 |
| [OpenPencil](plugins/openpencil/CODEX.md) | `openpencil` | 0.3.2 | 1 | 在本地工作区处理可编辑的设计文件 | 建议 Node.js 24 和本地工作区，源市场未公开列出 |
| [KiCad](plugins/kicad/CODEX.md) | `kicad` | 0.6.1 | 1 | 检查本地 KiCad 工程和电路板 | 建议 Node.js 24、KiCad，部分操作需 Python |
| [RFAuto](plugins/rfauto/CODEX.md) | `rfauto` | 0.1.0 | 11 | 进行射频器件设计、仿真和结果复核 | Python 3.10–3.12、RFAuto 和仿真后端 |

## 科研、商业与法律

| 插件与使用说明 | 安装名 | 版本 | 技能数 | 主要用途 | 运行条件 |
| --- | --- | --- | ---: | --- | --- |
| [Jupyter Notebook](plugins/jupyter-notebook/CODEX.md) | `jupyter-notebook` | 0.2.1 | 1 | 读取和编辑本地 Jupyter 笔记本 | 建议 Node.js 24、可选的 Python 和 Jupyter 内核环境 |
| [Typst 工作台](plugins/typst-workbench/CODEX.md) | `typst-workbench` | 0.2.0 | 1 | 管理 Typst 文档和编译输出 | 建议 Node.js 24 和本机 Typst |
| [Zotero](plugins/zotero/CODEX.md) | `zotero` | 0.2.2 | 1 | 在本地文献库中检索条目和引用 | 建议 Node.js 24 和开启本地接口的 Zotero |
| [金融分析（自备数据）](plugins/finance/CODEX.md) | `finance` | 0.4.4 | 11 | 用自备数据做建模和来源核对 | 来源快照使用 Node.js 20+，数据由用户提供 |
| [法律研究（公开法源）](plugins/legal/CODEX.md) | `legal` | 0.4.2 | 23 | 使用公开法源比对条文和审阅文书 | 建议 Node.js 22+，公开法源查询需联网，文书质检按需使用 Python |
| [碳阻迹 CCDB](plugins/carbonstop-ccdb/CODEX.md) | `carbonstop-ccdb` | 1.0.0 | 1 | 查询和核对碳排放因子 | 碳阻迹远程 MCP 和账号授权 |
| [Match Systems AML](plugins/matchsystems-aml/CODEX.md) | `matchsystems-aml` | 0.1.0 | 3 | 查询钱包地址和交易风险报告 | Match Systems 账号和远程 MCP |

## 自动化与决策

| 插件与使用说明 | 安装名 | 版本 | 技能数 | 主要用途 | 运行条件 |
| --- | --- | --- | ---: | --- | --- |
| [AgentNetwork](plugins/anet/CODEX.md) | `anet` | 0.1.3 | 3 | 发现智能体并跟踪委托任务 | Node.js 22+ 和本机 anet 节点 |
| [Jev Decisions](plugins/jev-decisions/CODEX.md) | `jev-decisions` | 0.1.0 | 1 | 对照证据核实结论并比较候选项 | Node.js 22+、jev-mcp 0.10.0 和 TypeSafe 密钥 |
| [Cloudflare CLEF](plugins/cloudflare-clef/CODEX.md) | `cloudflare-clef` | 0.3.0 | 1 | 使用 CLEF 对候选项进行结构化评估 | Node.js 22+、Cloudflare 账号，Windows 支持 DPAPI |
| [Namefi](plugins/namefi/CODEX.md) | `namefi` | 1.0.1 | 6 | 查询域名并管理 DNS 和动态解析 | Namefi 授权，注册等操作可能计费 |

## 使用前需要了解的差异

- **使用统计**　Codex 使用统计读取本机 Codex 的会话和归档，在数据目录下维护增量索引，无需配置项目工作区。面板依赖客户端的 MCP Apps 支持，也可在本机浏览器查看。
- **本机工作区**　Excalidraw、OpenPencil、Jupyter Notebook、KiCad、Typst 和 Zotero 的 MCP 服务默认使用 `~/CodexPluginWorkspaces/<插件名>`。要使用已有目录，请按对应说明配置 `~/.config/codex-plugins/<插件名>.json` 中的 `workspace` 绝对路径。只授予所需的项目目录。Windows 的 `~` 为当前用户主目录。
- **交互视图**　上述六个插件保留了 MCP Apps 资源，能独立使用的工具各不相同。交互面板、实时选区、可视化导出等需要具体客户端支持。OpenPencil 在源市场未公开列出，当前适配支持无面板列出、转换和读取设计文件。其脚本求值功能默认关闭。
- **数据来源**　金融分析用自备数据和明确请求的本地快照。法律研究保留美国联邦、欧盟、日本及香港公开法源。原有付费数据库和自动采集钩子没有接入。视频插件提供本机素材、字幕、时间线、剪辑与质检，无需 ZCode 账号。
- **运行程序**　Mimosa 原始后端是封装程序，默认只运行公开的环境诊断。AutoResearch 要求用户授权的独立工作树。CloudBase 首次启动会通过 npx 获取并执行指定版本的 MCP。其他需要登录、计费、第三方上传或本机软件的插件见各自使用说明。
- **归属**　每个从 ZCode 迁移的插件都单独携带 `licenses/zcode-plugins/LICENSE`，并保留原组件许可及上游说明。dnSpy MCP 独立维护，沿用自己的 GPL 许可。图标优先使用源仓库资源，缺少图标的六个插件使用本地绘制的中性图形。浅色和深色共用图标，使用 Codex 默认配色。

## 迁移范围

本次比对 [ZCode 源码快照 35fbf90](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a) 的 65 个已列出条目和 1 个未列出条目。沿用 Blender、Unity、GitHub CLI 三个既有版本，新增 35 个可独立使用的版本，共覆盖 38 个来源条目。下列 28 个依赖原宿主或明确限定客户端。原库的 `plugins/example-plugin` 是未登记的教学脚手架，`plugins/mimosa/payload` 是内嵌运行包，两者不单列。

| 未迁移范围 | 安装名 | 原因 |
| --- | --- | --- |
| 绑定 ZCode 的数据源 | [fatianshi](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/fatianshi)、[finance-search](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/finance-search)、[hexin](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/hexin)、[jianwei](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/jianwei)、[mozlen](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/mozlen)、[pkulaw](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/pkulaw)、[sec-search](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/sec-search)、[tianyancha](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/tianyancha)、[wind](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/wind)、[yuandian](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/yuandian)、[zhihuiya](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/zhihuiya) | 服务地址和官方身份由 ToolHub 提供，需要 ZCode 授权。 |
| 绑定 ZCode 的生成服务 | [happyhorse-video](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/happyhorse-video)、[hi3d-3d](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/hi3d-3d)、[hyper3d-3d](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/hyper3d-3d)、[image-generation](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/image-generation)、[meshy-3d](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/meshy-3d)、[video-generation](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/video-generation) | 随包桥接程序要求宿主提供官方登录令牌。另有可独立授权的 Hyper3D Rodin 插件。 |
| ZCode 专属编辑面板 | [cadcraft](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/external_plugins/cadcraft)、[deckcraft](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/external_plugins/deckcraft)、[designcraft](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/external_plugins/designcraft)、[gridcraft](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/external_plugins/gridcraft)、[pdfcraft](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/external_plugins/pdfcraft)、[photocraft](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/external_plugins/photocraft)、[soundcraft](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/external_plugins/soundcraft)、[vectorcraft](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/external_plugins/vectorcraft)、[wordcraft](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/external_plugins/wordcraft) | 这些编辑器的实质操作通过共享的 [Craft 面板桥接代码](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/ui-plugins/craft-runtime/automation.mjs) 转发给 ZCode 宿主，并依赖其文件打开和导出能力。 |
| 宿主开发套件 | [zcode-mcp-app-dev](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/plugins/zcode-mcp-app-dev) | 教程和工具主要面向 ZCode 宿主扩展及专用 SDK。 |
| 明确限定客户端 | [360tianyu](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/external_plugins/360tianyu) | 源技能在[开头](https://github.com/zai-org/zcode-plugins/tree/35fbf90512809331040e83ea07952b183cb78f8a/external_plugins/360tianyu/skills/360tianyu/SKILL.md)明确写明仅用于 ZCode。 |

## 验证范围

- Codex 使用统计另行检查了日志汇总、增量扫描、工具发现、面板资源和本机浏览器交互。
- 原有 39 个插件使用独立的 Codex 配置从临时 Git 签出安装。检查市场、实际安装文件、清单、图标、150 个技能及 29 项服务的发现结果。
- 20 个标准输入输出服务通过握手和工具发现。ANet 和 RFAuto 在缺少节点或求解环境时只提供诊断，Mimosa 的封装后端保持关闭。Jev 仅用测试配置检查工具发现。KiCad 分别验证了缺依赖提示和隔离 Python 环境下的工具。没有使用真实账号测试扣费操作。
- 8 个公开 HTTPS 服务都返回了授权要求。不同账号下的业务调用和本机 Unreal Editor 联机操作尚未验证。六个交互插件已读取面板资源，Codex 桌面端可视交互尚未实测。
- 实际用例包括四个公开法源各一次检索、金融快照存取、独立工作树中的性能实验、OpenPencil 设计文件转换以及合成视频的剪辑、字幕和 H.264 导出。Zotero 读取测试使用本地模拟接口。

[返回安装说明](README.md)
