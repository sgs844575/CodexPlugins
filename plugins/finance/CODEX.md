# 金融分析（自备数据）

从 `zcode-plugins-official/finance` 0.4.4 迁移。11 个技能和参考方法可直接分析已有数据，适合财报核对、模型检查、持仓分析和尽调。分析需要的数据来自用户授权提供的材料、可访问的公开披露，或用户另行连接的数据源。本版不附带行情、付费账户或交易功能。

## 快速使用

添加 **CodexPlugins** 后安装本插件，再打开新对话。

```sh
codex plugin add finance@codex-plugins-projects
```

- 「根据这两张报表复算单季同比，列出单位、公式、期间和原表位置。不要联网。」
- 「检查这个估值模型的营运资金、终值和折现率之间是否存在口径冲突。」
- 「把这段获授权的示例披露保存到本机 `demo-annual` 集合，然后读回核对金额和时点。」

| Skill | 用途 |
|---|---|
| [`finance-overview`](skills/finance-overview/SKILL.md) | 可选总览、跨域组合与已有成品独立复核 |
| [`finance-company-research`](skills/finance-company-research/SKILL.md) | 公司、行业、竞争与业绩 |
| [`finance-modeling`](skills/finance-modeling/SKILL.md) | 估值、三表与模型 |
| [`finance-deals`](skills/finance-deals/SKILL.md) | 并购、融资与交易测算 |
| [`finance-funds`](skills/finance-funds/SKILL.md) | 基金、经理、费用与持仓 |
| [`finance-credit`](skills/finance-credit/SKILL.md) | 债券、曲线与信用 |
| [`finance-macro`](skills/finance-macro/SKILL.md) | 宏观与跨资产研究 |
| [`finance-quant`](skills/finance-quant/SKILL.md) | 策略、回测与因子 |
| [`finance-portfolio`](skills/finance-portfolio/SKILL.md) | 账户、持仓、风险与跟踪 |
| [`finance-due-diligence`](skills/finance-due-diligence/SKILL.md) | 工商、股权与司法尽调 |
| [`finance-prospecting`](skills/finance-prospecting/SKILL.md) | 对公客户筛选与研究 |

## 本机来源存取

Node.js 20 以上可运行 [MCP 服务](mcp/sources.mjs)。仅使用 Node.js 内置模块。默认不监听、不保存其他工具的返回，不需要账户。两个工具仅处理本机指定集合中的摘录。

| 工具 | 用途 |
| --- | --- |
| `financial_analysis_save_source` | 在用户要求留存时写入带标题、出处、可选数据时点的摘录。相同内容重复保存会返回原来的编号。 |
| `financial_analysis_sources` | 使用 `list` 列出指定集合的记录，使用 `read` 按编号分页回读原摘录。 |

数据保存在 Codex 分配的 `${PLUGIN_DATA}/sources-v1/`。同一主机配置中的其他会话可以访问同名集合。按任务选用不同的集合名称，不要将名称当作访问密码。内容保存在本机明文文件中，常见凭据字段会被过滤，但请勿提交密钥、个人账单、非公开账户或无权保留的摘录。该工具不会读取任意文件、下载 URL 或导入旧版数据库。

一条摘录最多 120000 个 UTF-16 代码单元，序列化后不得超过 512 KiB。仅支持允许创建硬链接的本地文件系统。使用方式和数据口径见[取数与来源](skills/finance-overview/references/data-access.md)。未安装 Node.js 时仍可阅读方法和核对材料。

## 与原包的差异

原包的五项商业数据依赖以及用来自动收集返回值的宿主钩子没有接入。技能使用 Codex 可用的数据来源，必须说明缺失信息。移植保留了源库的常见凭据过滤、不可覆盖快照、索引与分页逻辑。留存改为显式操作，集合按本机名称区分，不依赖原宿主的会话身份。原版归属、授权和来源清单见 [NOTICE](NOTICE)、[LICENSE](LICENSE)、[ZCode 许可](licenses/zcode-plugins/LICENSE) 和[原始清单](.zcode-plugin/plugin.json)。

在插件目录内运行 `node --test tests/sources.test.mjs` 可离线复测。迁移时以临时数据测试了跨进程回读、分页、集合隔离、重复写入、中文及高精度数字、常见凭据过滤与无效输入拒绝。实测没有使用真实账户或财务数据。
