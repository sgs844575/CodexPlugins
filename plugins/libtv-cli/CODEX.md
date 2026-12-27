# LibTV CLI · Codex

通过 LibTV CLI 检查账号、工作区、画布及节点，准备生成计划并跟踪经授权的任务。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **LibTV CLI**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add libtv-cli@codex-plugins-projects
```

新建对话并选择插件，可以说「检查 LibTV 登录状态，列出当前工作区的画布，不启动生成。」

## 使用条件

本机 libtv 和账号，生成可能计费。

安装前阅读随包的脚本和版本记录。生成前核对个人或团队空间、画布、用量和上传素材，不在缓存中运行自更新。

## 已适配的技能

- [`libtv-cli:libtv-cli`](skills/libtv-cli/SKILL.md)
- [`libtv-cli:setup`](skills/setup/SKILL.md)

## 来源与许可

由 `plugins/libtv-cli` 0.2.0 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
