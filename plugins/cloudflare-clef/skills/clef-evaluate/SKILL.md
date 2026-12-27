---
name: clef-evaluate
description: "Use Cloudflare Workers AI CLEF to evaluate structured decision questions against explicitly approved evidence. 用 CLEF 对布尔、分类或评分问题做概率判定。"
---

Use the `clef_evaluate` MCP tool only when the user wants hosted evaluation on Cloudflare. Check the [local configuration](../../CODEX.md) without reading or printing credentials.

1. Confirm which evidence may be transmitted and which model to use. `clef-flash` is the default, `clef` is optional. Keep secrets and sensitive unrelated data out of the payload. All absolute PNG, JPG, JPEG and WEBP paths anywhere in `state` may be embedded and uploaded. Check all such paths before sending.
2. Build `questions` with one to 64 distinct IDs. Use `boolean` for true or false, `choice` with two to 255 labeled criteria, or `score` with two to ten ordered levels. Keep text under 24 KiB and attach up to four approved images of at most 4 MiB each.
3. Return the question IDs, decisions, probabilities and uncertainty. Never invent unavailable answers. Report configuration or billing errors instead of retrying a paid request blindly.
