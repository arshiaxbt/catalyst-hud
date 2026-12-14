import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizeGammaMarket } from '../src/polymarket.mjs';
import {
  buildDemoCatalystEvidence,
  discoverCatalystSources,
  selectWithinCreditBudget,
} from '../src/firecrawl-alexandria.mjs';
import { formatSmartGlassesHud, formatTelegramBrief } from '../src/hud-formatter.mjs';

test('normalizeGammaMarket parses outcomePrices JSON string safely', () => {
  const normalized = normalizeGammaMarket({
    id: '42',
    slug: 'fomc-rate-cut',
    question: 'Will the Fed cut 25 bps?',
    outcomePrices: '["0.73", "0.27"]',
    volume24hr: 1500000,
    oneDayPriceChange: 0.124,
  });

  assert.equal(normalized.yesPrice, 0.73);
  assert.equal(normalized.delta1hPct, 12.4);
  assert.equal(normalized.url, 'https://polymarket.com/event/fomc-rate-cut');
});

test('selectWithinCreditBudget enforces per-call Alexandria credit cap', () => {
  const tools = [
    { provider: 'expensive-feed', capability: 'deep/report', credits: 80 },
    { provider: 'fred', capability: 'series/observations', credits: 5 },
  ];

  const picked = selectWithinCreditBudget(tools, 25);
  assert.ok(picked);
  assert.equal(picked.provider, 'fred');
  assert.equal(picked.estimatedCredits, 5);
  assert.equal(selectWithinCreditBudget(tools, 2), null);
});

test('discoverCatalystSources sends Firecrawl v2 web + alexandria payload', async () => {
  let capturedUrl = '';
  let capturedBody = null;

  const mockFetch = async (url, init) => {
    capturedUrl = url;
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      json: async () => ({
        data: {
          web: [{ title: 'FOMC Statement', url: 'https://federalreserve.gov' }],
          tools: [{ provider: 'fred', capability: 'series/observations', credits: 0 }],
        },
      }),
    };
  };

  const result = await discoverCatalystSources({
    query: 'FOMC interest rate decision',
    apiKey: 'fc-test-key',
    limit: 2,
    fetchImpl: mockFetch,
  });

  assert.equal(capturedUrl, 'https://api.firecrawl.dev/v2/search');
  assert.deepEqual(capturedBody.sources, ['web', 'alexandria']);
  assert.equal(result.web.length, 1);
  assert.equal(result.tools[0].provider, 'fred');
});

test('formatSmartGlassesHud strictly bounds 4 lines to <= 46 chars for Even G2 HUD', () => {
  const market = {
    question:
      'Will the SEC approve spot Solana ETF staking amendments before the end of this quarter?',
    yesPrice: 0.61,
    delta1hPct: 9.8,
  };
  const catalyst = buildDemoCatalystEvidence(market.question);
  const hud = formatSmartGlassesHud({ market, catalyst });

  assert.equal(hud.lines.length, 4);
  for (const line of hud.lines) {
    assert.ok(line.length <= 46, `Line exceeded 46 chars: "${line}" (${line.length})`);
  }

  const brief = formatTelegramBrief({ market, catalyst });
  assert.match(brief, /Powered by Firecrawl \+ Alexandria/);
});
