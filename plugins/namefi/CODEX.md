# Namefi · Codex

使用 Namefi 查询域名和报价，管理 DNS 记录、动态 DNS、HTTPS 及流量路由。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **Namefi**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add namefi@codex-plugins-projects
```

新建对话并选择插件，可以说「查询这个域名的注册状态和报价，不购买也不修改 DNS。」

## 使用条件

Namefi 授权，注册等操作可能计费。

MCP 服务 `namefi-mcp` 的地址为 `https://api.namefi.io/mcp`。需要登录时，在 Codex 的 MCP 连接中完成对应服务的授权。仅将本次请求所需的数据发送给该服务，不在对话中粘贴凭据。

查询也可能需要授权。更改 DNS、购买域名、安装 DDNS 客户端和签发证书属于独立操作，各自核对范围与费用。

## 已适配的技能

- [`namefi:namefi-domains`](skills/namefi-domains/SKILL.md)
- [`namefi:namefi-dyndns`](skills/namefi-dyndns/SKILL.md)
- [`namefi:namefi-dyndns-with-cli`](skills/namefi-dyndns-with-cli/SKILL.md)
- [`namefi:namefi-dyndns-with-ddclient`](skills/namefi-dyndns-with-ddclient/SKILL.md)
- [`namefi:namefi-dyndns-without-tooling`](skills/namefi-dyndns-without-tooling/SKILL.md)
- [`namefi:namefi-https-and-routing`](skills/namefi-https-and-routing/SKILL.md)

## 来源与许可

由 `external_plugins/namefi` 1.0.1 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
