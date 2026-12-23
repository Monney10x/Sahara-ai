import type { Deal, Status } from "@/data/deals";

type Counts = Record<string, number>;
type Flags = Record<string, boolean>;

function opportunity(followers: number) {
  if (followers < 500) return 1.7;
  if (followers < 2000) return 1.28;
  if (followers < 5000) return 1;
  return 0.78;
}

function dateBoost(date: string) {
  if (date.includes("21 Dec")) return 1.12;
  if (date.includes("18 Dec")) return 1.06;
  if (date) return 1;
  return 0.96;
}

export function rankForYou(
  deals: Deal[],
  status: Record<string, Status>,
  saved: Flags,
  views: Counts,
  copies: Counts,
  niche = "",
) {
  const tokens = niche
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2);
  const taste: Record<string, number> = {};
  for (const deal of deals) {
    const state = status[deal.id] ?? "Saved";
    const pushed = state === "Won" || state === "Replied" ? 3 : state === "Pitched" ? 1.4 : 0;
    taste[deal.category] =
      (taste[deal.category] ?? 0) +
      pushed +
      (saved[deal.id] ? 1.6 : 0) +
      Math.min(copies[deal.id] ?? 0, 3) * 0.8 +
      Math.min(views[deal.id] ?? 0, 3) * 0.25;
  }

  const scored = deals.map((deal) => {
    const seen = views[deal.id] ?? 0;
    const state = status[deal.id] ?? "Saved";
    const personal = 1 + (taste[deal.category] ?? 0) * 0.55;
    const fresh = seen === 0 ? 1.35 : 1 / (1 + seen * 0.35);
    const keep = state === "Won" || state === "Replied" ? 0.9 : 1;
    const yours = deal.added ? 1.15 : 1;
    const blob = `${deal.name} ${deal.category} ${deal.summary} ${deal.roundLabel}`.toLowerCase();
    const fit = tokens.reduce((count, word) => count + (blob.includes(word) ? 1 : 0), 0);
    const nicheBoost = tokens.length === 0 ? 1 : fit > 0 ? 1 + fit * 0.85 : 0.55;
    const book = saved[deal.id] ? 1.45 : 1;
    return {
      deal,
      score: personal * opportunity(deal.followers) * fresh * keep * yours * dateBoost(deal.date) * nicheBoost * book,
    };
  });
  scored.sort((a, b) => b.score - a.score);

  const pool = scored.map((item) => item.deal);
  const out: Deal[] = [];
  while (pool.length) {
    const last = out[out.length - 1];
    const prev = out[out.length - 2];
    let pick = 0;
    if (last && prev && last.category === prev.category) {
      const alt = pool.findIndex((deal) => deal.category !== last.category);
      if (alt >= 0) pick = alt;
    }
    out.push(pool.splice(pick, 1)[0]);
  }
  return out;
}
