# Finance for Codex

[中文使用说明](CODEX.md) · [Source handling](skills/finance-overview/references/data-access.md)

Install `finance@codex-plugins-projects` from CodexPlugins. The eleven workflows cover company research, financial modeling, deals, funds, credit, macro, quantitative studies, portfolios, due diligence, prospecting and review. Try “Reconcile these two statements using only my files and show the formula for each change.”

Bring your own authorized data or use verified public filings. The original five paid data connections and automatic capture hooks are not included. The optional local MCP server uses Node.js 20+ and no third-party packages. Ask to save a permitted excerpt with `financial_analysis_save_source` and list or read that named collection with `financial_analysis_sources`. Collections persist across chats in the same local profile. They are unencrypted. Keep credentials and private account data out of them.

Run `node --test tests/sources.test.mjs` from this directory to check the local workflow using synthetic data.

See the [original notice](NOTICE), [license](LICENSE) and [ZCode repository license](licenses/zcode-plugins/LICENSE).
