---
name: eu-official-legal-research
description: "Use for EU-law questions: what a regulation, directive, decision, CELEX document, or EDPB guidance says, and whether it changed."
---

<!-- Codex port: public sources, standard links and host tools. See CODEX.md for scope. -->

# EU Official Legal Research

Before starting, if you have not read them in this conversation, read the [shared legal working rules](../legal/SKILL.md) and follow them throughout.

## Scope

Apply this skill only to EU law and its institutions. Member State implementation is a separate layer: never present one as the other, and state explicitly what national-law research remains.

## Tools

Server `legal-eu-official` (read-only). Use these tool names under the server as exposed by Codex. The installed host may qualify them with a prefix.

- `cellar_search_documents` (`query` as title keywords or a CELEX number; optional `language`, `date_from`, `date_to`, `limit`, `offset`)
- `cellar_get_document` (`cellar_id`; optional `language`, `cursor`)
- `edpb_search_documents` (`query`; optional `page`)
- `edpb_get_document` (`document_id`; optional `attachment_id`, `cursor`, `max_pages`)

Check the current Codex tool list and use the installed schema. If the provider is unavailable, report the gap and rely on first-party sources. Use available web search and the browser for other EU institutions, the Court of Justice (Curia), and Member State sources. Never invent a CELLAR UUID, EDPB document id, attachment id, or cursor; never run arbitrary SPARQL or pass arbitrary URLs.

## Workflow

1. Identify the governing EU instrument, the relevant date, the Member State dimension, and the requested output.
2. Search CELLAR by title or CELEX and retrieve the selected work with `cellar_get_document`, using the canonical CELLAR UUID the search returned. Choose the language that matches the question and say which language you read.
3. For EDPB material, search with `edpb_search_documents`, call `edpb_get_document` first for the metadata and attachment ids, then again with an attachment id to extract an official PDF's text. When the result says `ocrRequired: true` or lists `pagesWithoutText`, those pages were not read: say so and do not rely on them.
4. Continue every cursor until the relied-on passage is complete. Verify instrument type, CELEX identity, language, corrigenda, amendments, consolidated status, application date, and whether a directive needs national transposition.
5. For Court of Justice judgments, other EU institutions, and Member State law, use web search when available to find the issuing institution and the browser to read the primary text. Public sources outside the provider can also be located in the [source catalog](../../legal-public-sources/catalog.json) (a reviewed priority list, not an allowlist).
6. Separate verified EU authority, synthesis, assumptions, Member State questions, and open checks.

## Authority and limits

- EDPB guidelines, opinions, and statements can be highly relevant but are not legislation. State the document type, number, adoption date, version or final status, and its legal weight.
- The provider has no complete Court of Justice or national case-law coverage and no citator. Do not claim those source classes were checked; state unresolved currency, national-implementation, or later-history checks explicitly.
- Do not treat guidance as binding law, and do not imply that retrieving an EU text proved how a Member State implemented it.

## Citations

- Use the official title and CELEX number where available, identify the instrument type and the relevant article, and link the official representation or the issuing institution at the point of reliance. For EDPB material give the document type, number, adoption date, version or final status, and the official page or attachment.
- Cite the verified official source with its title and version. When asked to keep a record, save a permitted excerpt in the requested workspace with its official URL, provision, date and retrieval time, then link the saved file.
- Label unverified national implementation or case status instead of implying that EU-source retrieval proved it.

## Failure rules

- A search snippet is a lead, not the text. An empty result only means the search performed found nothing; change the terms before reporting a gap.
- If a provider fails, name the gap, continue with first-party web sources, and never fill it from memory.
- This is legal information, not legal advice from counsel admitted in the relevant Member State.
