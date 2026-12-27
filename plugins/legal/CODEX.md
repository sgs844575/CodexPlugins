# 法律研究（公开法源）

从 `zcode-plugins-official/legal` 0.4.2 迁移。23 个技能覆盖合同审阅、争议分析、法律文书、引用核验和跨法域研究。四个本机服务提供 18 个官方公开法源工具。七项商业数据库依赖、付费接口、自动保存钩子和专用文献面板不随本版提供。

## 安装与使用

添加 **CodexPlugins** 后安装本插件，再打开新对话。

```sh
codex plugin add legal@codex-plugins-projects
```

- 「对照主协议和补充协议，按生效时间列出付款条款的变更，标出原文位置。」
- 「从日本 e-Gov 查找民法，返回正式名称、版本和官方链接。」
- 「请核验这份意见书中的法条是否有原文支持，并把无法核验的条目标出来。」

技能可以处理用户授权的本机资料。联网时只使用必要的公开检索词。公开法源接口不会自动读取或上传合同。商业数据库示例不代表本机有查询权限。资料不足时标明没有核实的部分，涉及具体决策时应由相关法域的专业人士复核。

## 法源服务

需要本机 Node.js 20 以上，推荐 Node.js 22 以上。四个服务使用 stdio，通过 HTTPS 向公开机构查询。无需供应商密钥，也无需另装 npm 依赖。

| 服务器 | 工具数量 | 来源 |
| --- | ---: | --- |
| [`legal-us-federal`](legal-mcp/us-federal/tools.json) | 7 | eCFR 和 Federal Register |
| [`legal-eu-official`](legal-mcp/eu-official/tools.json) | 4 | CELLAR 和 EDPB |
| [`legal-jp-egov`](legal-mcp/jp-egov/tools.json) | 2 | e-Gov 法令 |
| [`legal-hk-official`](legal-mcp/hk-official/tools.json) | 5 | 电子版香港法例和立法会资料 |

香港服务的索引缓存放在 `${PLUGIN_DATA}/hk-official-cache`。[Codex 适配入口](mcp/stdio.cjs) 使用原有工具定义、完整性校验和请求处理器。它不传递原宿主的进程监控通知或项目目录元数据，也不向项目自动写入法律原文。需要留存时，请指定允许写入的工作区和范围。技能使用原文链接和本机文件链接，不能把缓存当成已保存的完整依据。

中国大陆法规和案例研究优先核对制定机关、法院等公开材料，另有用户授权材料时可交叉验证。其他来源请参考[公开来源目录](legal-public-sources/catalog.json)。

## 技能

| 技能 | 用途 |
| --- | --- |
| [`legal`](skills/legal/SKILL.md) | 入口：工作规则、技能路由、数据来源 |
| [`legal-qa`](skills/legal-qa/SKILL.md) | 输出前自检法条、案例引用的可核验性 |
| [`legal-article-retrieval`](skills/legal-article-retrieval/SKILL.md)、[`legal-norm-validity-check`](skills/legal-norm-validity-check/SKILL.md) | 法条、类案、背景与学术的综合检索；法规现行效力与修订沿革核验 |
| [`case-retrieval`](skills/case-retrieval/SKILL.md) | 类案、判例与裁判规则检索 |
| [`contract-review`](skills/contract-review/SKILL.md)、[`review`](skills/review/SKILL.md) | 立场化逐条审查合同；多份合同文件（主协议、订单、DPA、补充协议）的联审与整合 |
| [`tabular-review`](skills/tabular-review/SKILL.md) | 多份文档按同一组确认字段批量审查，一行一份 |
| [`amendment-history`](skills/amendment-history/SKILL.md) | 补充协议与版本沿革：哪一版有效、条款如何演变 |
| [`contract-desensitize`](skills/contract-desensitize/SKILL.md) | 合同脱敏，输出可外发的 .docx 与仅留本地的映射表 |
| [`legal-research-drafting`](skills/legal-research-drafting/SKILL.md) | 法律研究与文书起草（起诉状、律师函、意见书等） |
| [`legal-risk-assessment`](skills/legal-risk-assessment/SKILL.md)、[`dispute-issue-identification`](skills/dispute-issue-identification/SKILL.md)、[`evidence-evaluation`](skills/evidence-evaluation/SKILL.md) | 企业资质与监管处罚风险评估、争议焦点识别、证据评估 |
| [`legal-element-extraction`](skills/legal-element-extraction/SKILL.md)、[`legal-interpretation-argument`](skills/legal-interpretation-argument/SKILL.md)、[`argument-chain-construction`](skills/argument-chain-construction/SKILL.md) | 要件抽取、法律解释与论证、论证链构建 |
| [`legal-document-summarization`](skills/legal-document-summarization/SKILL.md)、[`multi-document-summarization`](skills/multi-document-summarization/SKILL.md) | 单份与多份法律文书摘要 |
| [`us-federal-legal-research`](skills/us-federal-legal-research/SKILL.md)、[`eu-official-legal-research`](skills/eu-official-legal-research/SKILL.md)、[`jp-egov-legal-research`](skills/jp-egov-legal-research/SKILL.md)、[`hk-official-legal-research`](skills/hk-official-legal-research/SKILL.md) | 美国联邦（eCFR、联邦公报）、欧盟（CELLAR、EDPB）、日本（e-Gov）、中国香港（电子版香港法例、立法会）官方法源检索 |

## 文档和验证

Word 文书的生成、修订、脱敏与版面核对可配合 Codex 的 `documents` 技能，表格可使用 `spreadsheets`。单独的 [Word 文书检查器](skills/legal-research-drafting/scripts/check_docx.py) 仅需 Python 3 标准库。该脚本会读取文书并输出检查结果，原件保持不变。检查结果可能包含文字片段，请在本机处理。

迁移时使用 Node.js 22 验证四个服务的启动完整性、18 个工具的发现、错误参数拒绝，以及 `federal_register_search`、`cellar_search_documents`、`egov_search_laws`、`search_legco_materials` 各一次真实公开检索。以两个临时合成文档测试了检查器的通过和报错分支。尚未逐一验证其余 14 个联网工具。

## 来源和文件完整性

四套法源模块及共享运行时来自源库 Git 记录的原始字节。服务器启动时按上游清单核对文件完整性，请勿在 `legal-mcp` 内改行尾或添加文件。原始声明和供应链记录中的商业连接、自动保存与旧宿主说明用于溯源。本版增加标准输入输出适配入口，调整 Codex 配置、法源与工具路由、文件引用、技能和使用说明。

参见 [NOTICE.md](NOTICE.md)、[法源供应链记录](legal-mcp/SUPPLY_CHAIN.md)、[LICENSE](LICENSE)、[第三方许可](LICENSES/claude-for-legal-APACHE-2.0.txt)、[ZCode 许可](licenses/zcode-plugins/LICENSE) 和[原始清单](.zcode-plugin/plugin.json)。
