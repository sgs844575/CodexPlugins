---
name: jp-egov-legal-research
description: "Use for Japanese law: what a statute or ordinance says, its current revision and enforcement date, or its English translation."
---

<!-- Codex port: public sources, standard links and host tools. See CODEX.md for scope. -->

# Japan e-Gov Legal Research

Before starting, if you have not read them in this conversation, read the [shared legal working rules](../legal/SKILL.md) and follow them throughout.

## Scope

Apply this skill only to Japanese law. Never apply another jurisdiction's rule to a Japanese question, and never present a translation as the official text without saying so.

## Tools

Server `legal-jp-egov` (read-only). Use these tool names under the server as exposed by Codex. The installed host may qualify them with a prefix.

- `egov_search_laws` (`query` as the Japanese law title; optional `limit`, `offset`)
- `egov_get_law` (`law_id` as returned by the search; optional `cursor`)

Check the current Codex tool list and use the installed schema. If the provider is unavailable, report the gap and rely on first-party sources. Use available web search and the browser for courts, ministries, agencies, Diet records, local rules, recent developments, and official translations. Never invent a law id or cursor and never pass an arbitrary URL to the provider.

## Workflow

1. Identify the issue, the relevant facts, the governing date, the authority, and the requested output. Search by the Japanese title; if you only know the English name, find the Japanese title first with available web search rather than guessing.
2. Search with `egov_search_laws`, select the canonical law id from the official metadata (title, law number, revision information), retrieve the law tree with `egov_get_law`, and continue every cursor that covers the relevant provisions.
3. Verify the law number, revision, promulgation and enforcement dates, amendments, definitions, exceptions, and the subordinate rules (cabinet orders and ministerial ordinances) that give a provision its content.
4. For court decisions, ministry and agency guidance, Diet records, local ordinances, recent developments, and official translations outside e-Gov Laws, use web search when available to find the issuing institution and the browser to read the first-party text. Public sources outside the provider can also be located in the [source catalog](../../legal-public-sources/catalog.json) (a reviewed priority list, not an allowlist).
5. Separate the controlling Japanese text, any translation, verified authority, synthesis, assumptions, and open case-law or later-history checks.

## Authority and limits

- The Japanese text controls. An English translation is informative unless its official legal status is independently established; say which one you read and give the Japanese source next to any translated quotation.
- The provider has no complete case-law, local-law, guidance, or citator coverage. State unverified later history, court treatment, translation status, and local implementation explicitly; do not describe public-web retrieval as exhausting later developments.

## Citations

- For a statute give the official Japanese title (with the English name as a gloss if useful), the law number, the relevant article, the revision or effective date, and the e-Gov link, at the point of reliance. For a translation, cite the Japanese source and label the translation's status. For a judgment or administrative material, give the issuing institution and source.
- Cite the verified official source with its title and version. When asked to keep a record, save a permitted excerpt in the requested workspace with its official URL, provision, date and retrieval time, then link the saved file.

## Failure rules

- Do not claim a provision is current without the revision and enforcement dates, and do not treat a search snippet as the text.
- If the provider fails, name the gap, continue with first-party web sources, and never fill it from memory.
- This is legal information, not legal advice from counsel admitted in Japan.
