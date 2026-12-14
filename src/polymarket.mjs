/**
 * Live Polymarket Gamma API market fetcher (zero API key required)
 * Pairs with Sightline G2 (https://arshiaxbt.github.io/sightline-g2/)
 */

const GAMMA_MARKETS_URL =
  'https://gamma-api.polymarket.com/markets?active=true&closed=false&order=volume24hr&ascending=false&limit=5';

export const DEMO_MARKETS = [
  {
    id: 'demo-fed-rates',
    question: 'Will the Federal Reserve cut interest rates at the next FOMC meeting?',
    yesPrice: 0.68,
    volume24hr: 4_280_000,
    delta1hPct: +11.4,
    url: 'https://polymarket.com',
  },
  {
    id: 'demo-sec-etf',
    question: 'Will the SEC approve spot Solana ETF staking amendments this quarter?',
    yesPrice: 0.54,
    volume24hr: 1_910_000,
    delta1hPct: +8.2,
    url: 'https://polymarket.com',
  },
];

/**
 * Normalizes raw Gamma API market records into concise catalyst queries.
 */
export function normalizeGammaMarket(raw) {
  let yesPrice = 0.5;
  try {
    const prices =
      typeof raw.outcomePrices === 'string'
        ? JSON.parse(raw.outcomePrices)
        : raw.outcomePrices;
    if (Array.isArray(prices) && prices.length > 0) {
      const parsed = Number(prices[0]);
      if (Number.isFinite(parsed)) yesPrice = parsed;
    }
  } catch {
    // Keep 0.5 fallback when outcomePrices is malformed
  }

  const delta = Number(raw.oneDayPriceChange ?? raw.oneHourPriceChange ?? 0) * 100;

  return {
    id: String(raw.id ?? raw.slug ?? 'market'),
    question: String(raw.question ?? 'Unknown market').trim(),
    yesPrice,
    volume24hr: Number(raw.volume24hr ?? raw.volumeNum ?? 0),
    delta1hPct: Number.isFinite(delta) ? Number(delta.toFixed(1)) : 0,
    url: raw.slug ? `https://polymarket.com/event/${raw.slug}` : 'https://polymarket.com',
  };
}

export async function fetchActivePolymarketSpikes({ limit = 3, fetchImpl = fetch } = {}) {
  const res = await fetchImpl(GAMMA_MARKETS_URL, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Polymarket Gamma API returned HTTP ${res.status}`);
  }
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    return DEMO_MARKETS.slice(0, limit);
  }
  return rows.slice(0, limit).map(normalizeGammaMarket);
}
