---
name: dnspy-decompile
description: "Decompile a managed .NET assembly, namespace, type or member with dnSpy to C#, IL, Visual Basic or annotated IL. 用户希望查看 DLL 或 EXE 中的方法实现、还原代码或导出指定类型时使用。"
---

# 反编译 .NET 代码

按[会话准备](../dnspy/SKILL.md#会话准备)确认程序集和 `module.id`。使用 `dnspy` 的 `decompile` 工具。

- 只有文件路径时，先浏览命名空间和类型。可执行程序优先看入口，类库按用户目标选择相关公开类型，说明选择依据和覆盖范围。
- 指定类型时传 `type`，指定命名空间时传 `namespace`，指定成员时传 `member`。例如 `LocalDemo.Label::Describe`。有重载时先用 `get_type` 获取精确签名或 token。
- 先用 `list_languages` 确认默认语言。将用户的 `--il`、`--vb` 或混合视图要求映射到 `IL`、`Visual Basic`、`IL with C#`。一般源码视图使用 `C#`。
- 读取返回的全部文本块。第一块含目标、token、语言及分页信息，后续块包含代码。若 `truncated` 为真，保留原参数并将 `offset` 设为 `nextOffset`，直到获取所需范围。长内容可在允许写入时指定绝对路径 `outFile`。导出完整项目使用 `export_project`。
- 按请求给出带语言标记的代码块或文件路径，标明程序集、精确类型和成员。保留有意义的注释及 IL 偏移。反编译结果可能与原始项目中的局部变量名和语法有差异。
