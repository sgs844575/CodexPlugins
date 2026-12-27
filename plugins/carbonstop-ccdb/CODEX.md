# 碳阻迹 CCDB · Codex

通过 CCDB 查询电力、燃料、原材料和运输排放因子，按地区、年份、单位及系统边界比较来源。

## 安装与试用

在 Codex 中添加本地 CodexPlugins 仓库并选择 **碳阻迹 CCDB**，或在已注册该仓库的终端中执行以下命令。

```sh
codex plugin add carbonstop-ccdb@codex-plugins-projects
```

新建对话并选择插件，可以说「查找中国电网的电力排放因子，注明来源、年份、单位和适用范围。」

## 使用条件

碳阻迹远程 MCP 和账号授权。

MCP 服务 `carbonstop-ccdb` 的地址为 `https://gateway.carbonstop.com/mcp/ccdb`。需要登录时，在 Codex 的 MCP 连接中完成对应服务的授权。仅将本次请求所需的数据发送给该服务，不在对话中粘贴凭据。

先确认地区、单位、年度和系统边界。引用中保留数据来源及适用范围。

## 已适配的技能

- [`carbonstop-ccdb:ccdb`](skills/ccdb/SKILL.md)

## 来源与许可

由 `external_plugins/carbonstop-ccdb` 1.0.0 适配。保留原作者与组件声明，随包附带 [ZCode 仓库许可证](licenses/zcode-plugins/LICENSE)。Codex 版调整了插件入口、说明和调用方式。
