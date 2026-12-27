---
name: dnspy-analyze
description: "Trace references, callers, derived types and interfaces or search symbols, strings and metadata tokens in .NET assemblies with dnSpy. 适用于查找调用方、实现类、资源和字符串的位置。"
---

# 分析引用与类型关系

按[会话准备](../dnspy/SKILL.md#会话准备)核对目标模块和成员。使用 `dnspy` 的只读工具。跨程序集分析时，先载入相关模块并明确查询范围。

| 用户目标 | 查询方法 |
| --- | --- |
| 谁调用或使用了某个成员 | `find_references` 传 `member` 或 `token`。区分指令、元数据引用和重写关系，按调用类型分组，列出方法签名及可用的 IL 偏移。 |
| 谁实现接口或继承基类 | `find_derived_types` 传 `type`，需要间接派生时设 `includeIndirect` 为真。报告关系和层级。 |
| 查找名字 | 先用 `list_types(filter)`，或给 `search` 指定 `pattern` 和 `kinds`，例如 `["type", "method", "field"]`。 |
| 定位界面文案和异常消息 | 给 `search` 传 `kinds: ["string"]` 和所需文本，只在需要模式匹配时启用 `regex`。返回声明类型、成员和 token，避免输出与任务无关的敏感内容。 |
| 解释元数据 token | 给 `resolve_token` 指定对应的 `module` 和 `token`，再用 `get_member` 或 `get_type` 核对签名。 |
| 查看程序集结构 | `get_module_info`、`list_namespaces`、`list_types` 和 `list_resources`。 |

检查返回的 `scope`、`count` 和 `truncated`。必要时缩小范围或调整 `maxResults`。静态分析可能遗漏反射、动态分派及尚未加载的依赖，结论应标明覆盖范围。
