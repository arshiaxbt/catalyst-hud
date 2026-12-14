/**
 * Optical smart-glasses Micro-HUD & Telegram alert formatter.
 *
 * Designed to match Sightline G2's Even Realities G2 optical viewport constraints
 * (4 lines x 46 characters max, zero visual clutter) plus a source-cited Telegram card.
 */

const HUD_WIDTH = 46;

function clip(text, maxLen = HUD_WIDTH) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

/**
 * Formats a 4-line monochrome optical micro-card for Even Realities G2 smart glasses.
 */
export function formatSmartGlassesHud({ market, catalyst }) {
  const pct = Math.round((market.yesPrice ?? 0.5) * 100);
  const deltaSign = (market.delta1hPct ?? 0) >= 0 ? '+' : '';
  const deltaStr = `${deltaSign}${market.delta1hPct ?? 0}%`;

  const line1 = clip(`YES ${pct}% (${deltaStr}) | ${catalyst.sourceType.toUpperCase()}`);
  const line2 = clip(market.question);
  const line3 = clip(`SRC: ${catalyst.headline}`);
  const line4 = clip(`REF: ${catalyst.citationUrl.replace(/^https?:\/\/(www\.)?/, '')}`);

  const lines = [line1, line2, line3, line4];
  const border = `+${'-'.repeat(HUD_WIDTH + 2)}+`;
  const boxed = [
    border,
    ...lines.map((l) => `| ${l.padEnd(HUD_WIDTH, ' ')} |`),
    border,
  ].join('\n');

  return { lines, boxed };
}

/**
 * Formats a companion Telegram / X source-verified brief.
 */
export function formatTelegramBrief({ market, catalyst }) {
  const pct = Math.round((market.yesPrice ?? 0.5) * 100);
  const deltaSign = (market.delta1hPct ?? 0) >= 0 ? '+' : '';
  return [
    `[CatalystHUD] ${market.question}`,
    `Odds: YES ${pct}% (${deltaSign}${market.delta1hPct ?? 0}%)`,
    `Primary Source (${catalyst.sourceType}): ${catalyst.headline}`,
    `Summary: ${catalyst.summary}`,
    `Verify: ${catalyst.citationUrl}`,
    `Powered by Firecrawl + Alexandria`,
  ].join('\n');
}
