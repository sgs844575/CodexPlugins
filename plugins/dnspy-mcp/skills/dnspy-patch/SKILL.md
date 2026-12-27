---
name: dnspy-patch
description: "Edit an authorized .NET assembly with dnSpy when the user requests a change to a member, type, attribute or IL body. 保存独立副本并重新加载验证，适用于修复自有程序集、重命名成员和调整元数据。"
---

# 编辑并验证程序集副本

1. 按[会话准备](../dnspy/SKILL.md#会话准备)定位程序集和目标成员。先检查实际提供的工具。若缺少编辑工具或 `save_module`，说明只读限制。核对 `isDirty`，避免混入其他任务未保存的更改。
2. 用 `get_type`、`get_member` 和 `decompile` 保存修改前的签名与实现。修改公开接口之前先用 `find_references` 评估对调用方的影响。
3. 仅执行用户要求的变更。用 `rename_member` 重命名，`edit_type`、`edit_method`、`edit_field` 调整元数据，`set_attributes` 修改特性。增删时按实际工具定义使用 `add_type`、`add_method`、`add_field` 或 `delete_member`。等待每次编辑完成并检查 `warnings`、`changes` 和 `messages`。
4. 在内存中重新检查签名和实现，再保存。除非用户明确要求原地修改，给 `save_module` 传新的绝对路径 `outFile`，例如将 `Library.dll` 保存为 `Library.edited.dll`。省略 `outFile` 会覆盖原文件且不备份。不要覆盖无关的已有文件。
5. 保存副本后，旧模块仍代表编辑过的内存状态。用 `load_assembly` 加载输出路径，以返回的新 ID 重新查找目标并核验。报告输入和输出路径、改动前后差异、保存选项、token、警告及占位行。明确区分静态验证和实际运行测试。

## 方法体及保存选项

- 修改方法体时先以 `language: "IL"` 反编译完整方法，保留分支目标、局部变量和异常处理结构。将修改后的 IL 传给 `edit_method_body` 的 `il` 参数。检查结果，再用 C# 和 IL 对照验证。出现汇编错误时按具体行处理，避免重复提交已经生效的修改。
- 标签如 `IL_0000:` 是符号。保留 `.maxstack`、`.locals init` 和 `.try` 等必要信息。方法引用带有返回类型、所属类型和参数签名。类型名按原 IL 表示，注意数组、引用参数及泛型变量 `!0`、`!!0`。
- `save_module` 默认保留 token。删除可能产生 `placeholderRows`。关闭 `options.preserveTokens` 会改变这一行为。新增成员的最终 token 在保存后核对。默认 `writePdb` 为假。
- 强命名程序集需考虑签名影响。需要保留签名时，仅使用项目有权使用且已指定的签名文件，按工具定义传 `options.strongNameKeyFile`。不要在聊天中展示密钥内容。
