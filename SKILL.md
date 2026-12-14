---
name: catalyst-hud
description: Verify primary-source catalysts behind prediction-market spikes using Firecrawl v2 + Alexandria and format 4-line optical HUD cards for Even Realities G2 smart glasses & Telegram.
---

# CatalystHUD Skill (Firecrawl v2 + Alexandria)

Use this skill when an AI agent needs to verify **why** a prediction market (Polymarket / Kalshi) just moved by checking **official primary records first** through **Firecrawl Alexandria** (`SEC EDGAR`, `FRED`, `Government & Legal Index`, `Research Index`, `Benzinga`) before falling back to secondary web pages.

## Workflow

1. **Discover tools & web context simultaneously (free tool discovery):**
   - CLI:
     ```bash
     firecrawl search "<market question>" --sources web,alexandria --domain-tools --limit 3
     ```
   - API (`POST https://api.firecrawl.dev/v2/search`):
     ```json
     { "query": "<market question>", "sources": ["web", "alexandria"], "limit": 3 }
     ```
2. **Inspect contract & enforce credit ceiling (free):**
   - CLI:
     ```bash
     firecrawl find-tools --options '{"providers":["<provider>"],"level":"tools","expand":["options","response"]}' --include-costs
     ```
   - Verify the listed credit price is within `CATALYST_MAX_CREDITS_PER_CALL` (default `25`).
3. **Execute primary-source tool or run `catalyst-hud` formatter:**
   - CLI:
     ```bash
     node ./src/cli.mjs --query "Will the Federal Reserve cut interest rates at the next FOMC meeting?"
     ```
4. **Recurring monitoring (optional):**
   - When tracking an upcoming ruling or filing page continuously, prefer `firecrawl monitor create` with an explicit `--goal` AI judge over repeated polling scrapes.
