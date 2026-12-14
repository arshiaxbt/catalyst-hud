# CatalystHUD — Primary-Source Prediction-Market Verifier for Smart Glasses (Firecrawl + Alexandria)

> **Stop trading rumors. Read the primary filing on your HUD in <5 seconds.**
>
> Companion module to **[Sightline G2](https://arshiaxbt.github.io/sightline-g2/)** ([`github.com/arshiaxbt/sightline-g2`](https://github.com/arshiaxbt/sightline-g2)) — an optical heads-up display for **Even Realities G2** smart glasses and Telegram execution bridge.

When Polymarket or Kalshi odds suddenly spike, generic scrapers pull recycled commentary blogs. **CatalystHUD** uses **[Firecrawl v2 + Alexandria](https://docs.firecrawl.dev/features/alexandria)** (`sources: ["web", "alexandria"]`) to check **550+ structured primary data providers** (`FRED` economic releases, `SEC EDGAR` filings, Firecrawl's `Government & Legal Index`, `Benzinga`) with deterministic per-call credit caps—and formats the verified record into a **`4 × 46` optical smart-glasses micro-card** and a source-cited **Telegram alert**.

---

## Architecture

```text
Polymarket / Kalshi Spike ──► Firecrawl /v2/search (sources: ["web", "alexandria"])
                                     │
                                     ├──► Credit Guard (<= CATALYST_MAX_CREDITS_PER_CALL)
                                     │
                                     ├──► Alexandria Primary Record (/v2/scrape { alexandria })
                                     │    (FRED / SEC EDGAR / Gov Index / Benzinga)
                                     │
                                     ▼
                       ┌───────────────────────────┐
                       │  Even Realities G2 HUD    │  (4 lines × 46 chars)
                       │  + Telegram Source Brief  │
                       └───────────────────────────┘
```

## Quickstart (Zero-Install Node 22+)

```bash
# 1. Run instant offline demo (no API key required)
npm run demo

# 2. Pull live top-volume Polymarket markets + format G2 HUD cards
npm run live:polymarket

# 3. Connect your Firecrawl v2 + Alexandria key for live provider discovery
cp .env.example .env
# Edit .env -> FIRECRAWL_API_KEY=fc-...
node ./src/cli.mjs --query "Federal Reserve FOMC interest rate decision"

# 4. Run unit test suite
npm test
```

## Agent Skill Included (`SKILL.md`)

Drop [`SKILL.md`](./SKILL.md) into Claude Code, Codex, Cursor, or Antigravity alongside the official Firecrawl CLI (`npx -y firecrawl-cli@latest init --all --browser`) so your agent checks Alexandria primary records first with built-in credit guardrails.

---

*Built with [Firecrawl](https://www.firecrawl.dev) & [Alexandria](https://alexandria.firecrawl.dev) by [@0xarshia](https://x.com/0xarshia) (`github.com/arshiaxbt`).*
