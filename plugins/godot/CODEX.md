# Godot CLI · Codex

在本地项目中定位 Godot、打开原版编辑器、迭代场景和脚本，并按需运行项目检查结果。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **Godot CLI**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add godot@codex-plugins-projects
```

新建对话并选择插件，可以说「查找本机 Godot，打开当前项目并检查主场景。」

## 使用条件

本机 Godot，预览需要可见桌面。

原 open 命令已转为 `godot:open` 技能。打开项目会启动原版桌面编辑器，保留已有窗口中未保存的内容。旧版插件的日志和迁移文件只作识别用途。

## 已适配的技能

- [`godot:cli`](skills/cli/SKILL.md)
- [`godot:open`](skills/open/SKILL.md)
- [`godot:setup`](skills/setup/SKILL.md)

## 来源与许可

由 `plugins/godot` 0.4.0 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
