# 阿里云 CLI · Codex

使用 aliyun CLI 配置 profile，按地域查询云资源，执行变更前核对账号、目标和参数。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **阿里云 CLI**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add alibaba-cloud-cli@codex-plugins-projects
```

新建对话并选择插件，可以说「检查阿里云 CLI 是否可用，只列出当前默认地域和配置名称。」

## 使用条件

本机 aliyun CLI 及云账号。

先核对 profile、地域和账号。不要在聊天中提供 AccessKey，也不要在未确认范围时修改云资源。

## 已适配的技能

- [`alibaba-cloud-cli:cli`](skills/cli/SKILL.md)
- [`alibaba-cloud-cli:setup`](skills/setup/SKILL.md)

## 来源与许可

由 `plugins/alibaba-cloud-cli` 0.1.2 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
