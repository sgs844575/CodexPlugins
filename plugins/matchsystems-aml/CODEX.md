# Match Systems AML · Codex

通过 Match Systems 查询链上地址或交易的风险评分和类别，按接口返回的依据整理报告。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **Match Systems AML**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add matchsystems-aml@codex-plugins-projects
```

新建对话并选择插件，可以说「说明查询一笔以太坊交易需要提供哪些公开信息，暂不提交查询。」

## 使用条件

Match Systems 账号和远程 MCP。

MCP 服务 `matchsystems-aml` 的地址为 `https://mcp.matchsystems.com/mcp`。需要登录时，在 Codex 的 MCP 连接中完成对应服务的授权。仅将本次请求所需的数据发送给该服务，不在对话中粘贴凭据。

只发送用户指定的公开地址或交易哈希，无需私钥或助记词。保留网络、风险类别和数据时间。

## 已适配的技能

- [`matchsystems-aml:aml-report`](skills/aml-report/SKILL.md)
- [`matchsystems-aml:screen-address`](skills/screen-address/SKILL.md)
- [`matchsystems-aml:screen-transaction`](skills/screen-transaction/SKILL.md)

## 来源与许可

由 `external_plugins/matchsystems-aml` 0.1.0 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
