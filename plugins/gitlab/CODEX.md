# GitLab CLI · Codex

用 glab 核对 GitLab 主机与账号，处理合并请求、议题、CI/CD、Release、API 以及堆叠分支。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **GitLab CLI**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add gitlab@codex-plugins-projects
```

新建对话并选择插件，可以说「检查当前 GitLab 项目最近一次失败的流水线，找出失败步骤。」

## 使用条件

本机 Git、glab 和 GitLab 登录。

先核实目标主机和当前 glab 用户。涉及合并、发布和远程写入时，先核对项目与目标分支。

## 已适配的技能

- [`gitlab:glab`](skills/glab/SKILL.md)
- [`gitlab:glab-stack`](skills/glab-stack/SKILL.md)
- [`gitlab:setup`](skills/setup/SKILL.md)

## 来源与许可

由 `plugins/gitlab` 0.1.3 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
