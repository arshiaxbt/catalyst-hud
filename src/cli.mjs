#!/usr/bin/env node
/**
 * CatalystHUD CLI — Firecrawl v2 + Alexandria primary-source verifier
 * for Polymarket/Kalshi spikes & Even Realities G2 smart-glasses HUDs.
 */

import { DEMO_MARKETS, fetchActivePolymarketSpikes } from './polymarket.mjs';
import { resolvePrimaryCatalyst } from './firecrawl-alexandria.mjs';
import { formatSmartGlassesHud, formatTelegramBrief } from './hud-formatter.mjs';

function parseArgs(argv) {
  const args = {
    demo: argv.includes('--demo') || !process.env.FIRECRAWL_API_KEY,
    liveMarkets: argv.includes('--live-markets'),
    json: argv.includes('--json'),
    query: null,
  };

  const qIdx = argv.indexOf('--query');
  if (qIdx !== -1 && argv[qIdx + 1]) {
    args.query = argv[qIdx + 1];
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  let markets = DEMO_MARKETS.slice(0, 1);
  if (args.query) {
    markets = [
      {
        id: 'custom-query',
        question: args.query,
        yesPrice: 0.64,
        volume24hr: 2_500_000,
        delta1hPct: +9.5,
        url: 'https://polymarket.com',
      },
    ];
  } else if (args.liveMarkets) {
    try {
      markets = await fetchActivePolymarketSpikes({ limit: 2 });
    } catch (err) {
      console.error(`[warn] Live Polymarket fetch failed (${err.message}); using demo fixture.`);
    }
  }

  const results = [];
  for (const market of markets) {
    const catalyst = await resolvePrimaryCatalyst({
      query: market.question,
      demo: args.demo,
    });
    const hud = formatSmartGlassesHud({ market, catalyst });
    const telegram = formatTelegramBrief({ market, catalyst });
    results.push({ market, catalyst, hud: hud.lines, telegram });

    if (!args.json) {
      console.log('\n=== EVEN REALITIES G2 OPTICAL MICRO-HUD (4x46) ===');
      console.log(hud.boxed);
      console.log('\n--- Source-Verified Brief ---');
      console.log(telegram);
    }
  }

  if (args.json) {
    console.log(JSON.stringify(results, null, 2));
  }
}

main().catch((err) => {
  console.error(`[catalyst-hud] Fatal error: ${err.message}`);
  process.exitCode = 1;
});
