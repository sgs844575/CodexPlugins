# Apify · Codex

使用 Apify MCP、CLI 或 SDK 选择已有 Actor，开发和测试自定义 Actor，读取数据集并整合到项目。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **Apify**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add apify@codex-plugins-projects
```

新建对话并选择插件，可以说「搜索可以提取公开页面标题的 Actor，比较输入格式和费用，先不运行。」

## 使用条件

Apify 登录，开发按需使用 CLI 或 SDK，运行可能计费。

MCP 服务 `apify` 的地址为 `https://mcp.apify.com/?client=codex+plugin`。需要登录时，在 Codex 的 MCP 连接中完成对应服务的授权。仅将本次请求所需的数据发送给该服务，不在对话中粘贴凭据。

原来的代理路由与创建命令分别转为 `apify` 和 `create-actor` 技能。优先检查 Actor 的输入、目标站点、允许访问的范围和费用。不要把令牌作为参数传递给模型。

## 已适配的技能

- [`apify:apify`](skills/apify/SKILL.md)
- [`apify:apify-actor-development`](skills/apify-actor-development/SKILL.md)
- [`apify:apify-actorization`](skills/apify-actorization/SKILL.md)
- [`apify:apify-generate-output-schema`](skills/apify-generate-output-schema/SKILL.md)
- [`apify:apify-sdk-integration`](skills/apify-sdk-integration/SKILL.md)
- [`apify:apify-ultimate-scraper`](skills/apify-ultimate-scraper/SKILL.md)
- [`apify:create-actor`](skills/create-actor/SKILL.md)

## 来源与许可

由 `external_plugins/apify` 1.0.2 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
