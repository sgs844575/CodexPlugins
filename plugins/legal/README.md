# Legal research for Codex

[中文使用说明](CODEX.md) · [Public source catalog](legal-public-sources/catalog.json)

Install `legal@codex-plugins-projects` from CodexPlugins. The package includes 23 skills for contract review, evidence and issue analysis, drafting, citation checks and legal research. Try “Compare these amendments with the original agreement and cite the precise location of each change.”

Use Node.js 20+ (22+ recommended) for 18 public-source tools covering US federal, EU, Japanese and Hong Kong authorities. The servers send your search terms to official providers. Minimize query contents and keep confidential data local. The Hong Kong provider stores its index in the plugin data directory. Commercial database subscriptions, proprietary capture hooks and a host-specific library panel are excluded. For Mainland China questions, use verified public authorities or authorized documents. Check unresolved points with qualified counsel.

The optional [DOCX checker](skills/legal-research-drafting/scripts/check_docx.py) only needs Python 3. The official provider bundles perform integrity checks at startup. Preserve the original bytes in `legal-mcp/`.

See the [upstream notices](NOTICE.md), [supply-chain record](legal-mcp/SUPPLY_CHAIN.md), [license](LICENSE) and [ZCode repository license](licenses/zcode-plugins/LICENSE).
