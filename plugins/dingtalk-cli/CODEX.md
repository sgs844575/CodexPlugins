# 钉钉 Workspace CLI · Codex

用 dws 检查钉钉工作区、授权状态和组织身份，按需查询和操作工作区资源。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **钉钉 Workspace CLI**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add dingtalk-cli@codex-plugins-projects
```

新建对话并选择插件，可以说「检查 dws 的登录状态，核对当前组织，不修改数据。」

## 使用条件

本机 dws 和钉钉账号。

钉钉命令使用 dws。按需登录，使用当前插件无需安装其他客户端的全局技能。

## 已适配的技能

- [`dingtalk-cli:cli`](skills/cli/SKILL.md)
- [`dingtalk-cli:setup`](skills/setup/SKILL.md)

## 来源与许可

由 `plugins/dingtalk-cli` 0.1.1 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
