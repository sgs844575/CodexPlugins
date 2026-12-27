---
name: finance-credit
description: "债券与曲线的专业判读规则。在分析债券条款/估值、现金流定价、久期/DV01、转债强赎与转股价沿革、发行人偿债、期限/信用利差、到期压力或信用事件前读取；已给券表、曲线也适用。Not for: 期货/期权到期损益（finance-modeling）、宏观政策解读（finance-macro）或工商司法全域尽调（finance-due-diligence）。"
---

<!-- Adapted from Zwork Skill Store finance-credit 1.0.1: relative links and financial tool integration. Codex adaptation uses user-supplied data and optional local snapshots. -->
# 固收与信用

Codex 版默认使用用户授权的文件、公开披露或已连接的数据源。本包不提供实时行情或商业数据库。下文及参考资料中的供应商仅为示例，不代表有访问权限。先按[取数与来源](../finance-overview/references/data-access.md)核对可用性。

沿用用户已明确的口径。若结合前文仍有多种合理解释，且选错会明显改变结果或造成返工，只问一个能区分选项的问题，等答复后再做相关取数或计算，不提前给出各口径的结果。字段含义不明先查来源；查不到符合要求的数据就说明缺口，不用其他口径替代，也不反问用户是否改口径。

## 在相应分析前读取

先按分析对象读取下列方法，再确定口径和形成判断；已有曲线或券表也适用。只查询一个已明字段、不作比较或风险分析时可直接作答。已读且仍适用的内容复用。

| 问题 | 方法 |
|---|---|
| 单券条款、付息兑付、估值与利率风险 | [债券画像](references/bond-profile.md) |
| 从现金流重算价格/收益率、久期/凸性、DV01或完整冲击价格 | [债券定价](references/bond-pricing.md) |
| 转股价沿革、强赎窗口、承诺期及发行人决定 | [转债条款](references/convertible-terms.md) |
| 发行人财务、区域/产业、流动性和偿债能力 | [发行人信用](references/issuer-credit.md) |
| 国债等基准曲线、券池曲线、期限/信用/品种利差及其变化 | [曲线与利差](references/curve-spread.md)及[债券口径](references/bond-spread-traps.md) |
| 名单信用跟踪、到期墙、评级与担保传导 | [信用跟踪](references/credit-watch.md) |

处理评级或缺失曲线前读[债券口径](references/bond-spread-traps.md)。来源冲突、样本覆盖和发现分级先读[证据与覆盖](../finance-overview/references/evidence.md)；进入股权/担保/司法数据前读[企业记录](../finance-overview/references/enterprise-records.md)。

## 口径与取数

确认券码、真正债务人、日期和样本；集团、发行子公司及担保人不能互换。票面、估值、成交/报价收益率分开，利差必须有基准、期限和日期。评级要核对象、类型、机构及日期；未取到评级不等于无评级或稳定。查询/留存时间和请求日期不能代替数据时点；原始返回或披露未给出数据时点时，明确标为未提供。

只引用机构实际评级/展望，不自行评级、预测违约概率、宣称安全或提供配置/交易执行意见。具名且注明时点的聚合一致预期可引用，单家券商预测不作关键输入。政府背景或支持预期不等于担保。

条款及评级定位现有Wind债券/公告能力，行情风险定位同花顺债券，曲线/区域指标定位Wind经济，关系定位天眼查；实际工具和schema由宿主MCP发现。先复用有效资料，只传必要信息。

同一任务金融查询预计累计超100次（含委派、扩查），先询问用户再查；已同意范围内不重复问。

派生数值可复算，缺失不补零；结论带期间、来源和覆盖。主 Agent 直接执行，用户明确要求时可委派，已有综合工作不重复展开。文件、记录保存与调度用宿主能力，建立、续更或恢复信用跟踪记录前读[研究状态](../finance-overview/references/research-state.md)。

只有用户要求在本机留存时，才用 `financial_analysis_save_source` 保存授权摘录。用 `financial_analysis_sources` 在同一集合中查找和回读。完整性和口径仍需对照原始文件。
