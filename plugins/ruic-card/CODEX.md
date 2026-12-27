# RuiC 全息闪卡 · Codex

将分层画稿或照片制作为带视差效果的 Blender 卡牌和 Three.js 页面，按需导出视频或动图。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **RuiC 全息闪卡**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add ruic-card@codex-plugins-projects
```

新建对话并选择插件，可以说「用我提供的分层素材制作一张可交互的全息卡片，先检查缺少哪些素材。」

## 使用条件

Python、Blender，网页预览和渲染按需使用 Node.js、浏览器及 FFmpeg。

按输入选择分层画稿或照片流程。将输出写入项目目录，运行脚本前核对依赖。安装 Blender 或下载模型前确认许可和写入位置。

## 已适配的技能

- [`ruic-card:photo-card`](skills/photo-card/SKILL.md)
- [`ruic-card:ruic-card`](skills/ruic-card/SKILL.md)

## 来源与许可

由 `external_plugins/ruic-card` 1.1.1 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
