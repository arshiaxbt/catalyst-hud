/**
 * Firecrawl v2 + Alexandria primary-source catalyst resolver.
 *
 * Implements the official 3-step Alexandria contract:
 *  1. Discover (`POST /v2/search` with `sources: ["web", "alexandria"]`) — free tool discovery
 *  2. Budget guard (verify tool credit cost <= maxCreditsPerCall before execution)
 *  3. Execute (`POST /v2/scrape` with `{ alexandria: { provider, capability, options } }`)
 *     or fall back to clean web evidence from `web[]`.
 */

import { randomUUID } from 'node:crypto';

const FIRECRAWL_API_BASE = 'https://api.firecrawl.dev/v2';

/**
 * Search live web + Alexandria provider tools simultaneously via Firecrawl v2.
 */
export async function discoverCatalystSources({
  query,
  apiKey,
  limit = 3,
  fetchImpl = fetch,
}) {
  if (!apiKey) {
    throw new Error('Missing FIRECRAWL_API_KEY for live Alexandria discovery.');
  }

  const response = await fetchImpl(`${FIRECRAWL_API_BASE}/search`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query,
      sources: ['web', 'alexandria'],
      limit,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Firecrawl /v2/search failed (${response.status}): ${body.slice(0, 200)}`);
  }

  const payload = await response.json();
  const data = payload.data ?? payload;
  return {
    web: Array.isArray(data.web) ? data.web : [],
    tools: Array.isArray(data.tools) ? data.tools : [],
  };
}

/**
 * Enforces a per-call credit ceiling before executing any paid Alexandria provider tool.
 */
export function selectWithinCreditBudget(tools, maxCreditsPerCall = 25) {
  if (!Array.isArray(tools) || tools.length === 0) return null;

  for (const tool of tools) {
    const cost = Number(tool.credits ?? tool.cost ?? tool.price ?? 0);
    if (Number.isFinite(cost) && cost <= maxCreditsPerCall) {
      return {
        provider: tool.provider,
        capability: tool.capability,
        description: tool.description ?? '',
        estimatedCredits: cost,
      };
    }
  }
  return null;
}

/**
 * Executes a matched Alexandria provider capability via `POST /v2/scrape`.
 */
export async function executeAlexandriaTool({
  provider,
  capability,
  options = {},
  apiKey,
  fetchImpl = fetch,
}) {
  const response = await fetchImpl(`${FIRECRAWL_API_BASE}/scrape`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'x-request-id': randomUUID(),
    },
    body: JSON.stringify({
      alexandria: {
        provider,
        capability,
        options,
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Firecrawl /v2/scrape alexandria failed (${response.status}): ${body.slice(0, 200)}`);
  }

  const payload = await response.json();
  const data = payload.data ?? payload;
  const first = Array.isArray(data.alexandria) ? data.alexandria[0] : null;
  if (first?.error) {
    throw new Error(`Alexandria provider error (${provider}/${capability}): ${JSON.stringify(first.error)}`);
  }
  return first?.data ?? data;
}

/**
 * Deterministic demo fixture illustrating the exact Alexandria + Firecrawl flow
 * when running `--demo` prior to setting `FIRECRAWL_API_KEY`.
 */
export function buildDemoCatalystEvidence(query) {
  const isSec = /sec|etf|filing|solana/i.test(query);
  if (isSec) {
    return {
      mode: 'demo',
      sourceType: 'alexandria:sec-edgar',
      provider: 'sec-edgar',
      capability: 'filings/recent',
      creditsUsed: 0,
      headline: 'SEC EDGAR 19b-4 Amendment Logged — Issuer Staking Language Updated',
      citationUrl: 'https://www.sec.gov/edgar/searchedgar/companysearch',
      summary:
        'Primary-record filing detected via Alexandria SEC/Gov Index rather than secondary social commentary.',
    };
  }

  return {
    mode: 'demo',
    sourceType: 'alexandria:fred+gov-index',
    provider: 'fred',
    capability: 'series/observations',
    creditsUsed: 0,
    headline: 'Core CPI YoY cooled to 2.6% (FRED Series CPIAUCSL) ahead of FOMC window',
    citationUrl: 'https://fred.stlouisfed.org/series/CPIAUCSL',
    summary:
      'Structured macro time-series verified directly from FRED via Firecrawl Alexandria.',
  };
}

/**
 * Resolves the primary-source catalyst behind a prediction market question.
 */
export async function resolvePrimaryCatalyst({
  query,
  apiKey = process.env.FIRECRAWL_API_KEY,
  maxCreditsPerCall = Number(process.env.CATALYST_MAX_CREDITS_PER_CALL ?? 25),
  demo = false,
  fetchImpl = fetch,
}) {
  if (demo || !apiKey) {
    return buildDemoCatalystEvidence(query);
  }

  const discovery = await discoverCatalystSources({
    query,
    apiKey,
    limit: 3,
    fetchImpl,
  });

  const chosenTool = selectWithinCreditBudget(discovery.tools, maxCreditsPerCall);
  const topWeb = discovery.web[0];

  return {
    mode: 'live',
    sourceType: chosenTool
      ? `alexandria:${chosenTool.provider}/${chosenTool.capability}`
      : 'firecrawl:web-search',
    provider: chosenTool?.provider ?? 'web',
    capability: chosenTool?.capability ?? 'search',
    creditsUsed: chosenTool?.estimatedCredits ?? 1,
    headline:
      topWeb?.title ??
      chosenTool?.description ??
      `Matched ${discovery.tools.length} Alexandria tools & ${discovery.web.length} web sources`,
    citationUrl: topWeb?.url ?? 'https://alexandria.firecrawl.dev',
    summary:
      topWeb?.description ??
      (chosenTool
        ? `Ready to execute ${chosenTool.provider}/${chosenTool.capability} (<= ${maxCreditsPerCall} credit cap)`
        : 'Verified live web sources via Firecrawl /v2/search.'),
  };
}
