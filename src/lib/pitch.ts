import type { Deal } from "@/data/deals";

export type Kit = {
  name: string;
  handle: string;
  portfolio: string;
  telegram: string;
  bio: string;
  avatar: string;
};

export function emptyKit(): Kit {
  return { name: "", handle: "", portfolio: "", telegram: "", bio: "", avatar: "" };
}

export function kitSummary(kit: Kit) {
  const handle = kit.handle.trim();
  return [
    kit.name.trim(),
    handle && (handle.startsWith("@") ? handle : `@${handle}`),
    kit.bio.trim(),
    kit.portfolio.trim() && `Portfolio: ${kit.portfolio.trim()}`,
    kit.telegram.trim() && `Telegram: ${kit.telegram.trim()}`,
  ]
    .map((line) => (line || "").trim())
    .filter(Boolean)
    .join("\n");
}

export function draftPitch(deal: Deal, kit: Kit) {
  const name = kit.name.trim() || "[Your Name]";
  const raw = kit.handle.trim();
  const handle = raw ? (raw.startsWith("@") ? raw : `@${raw}`) : "[Your Handle]";
  const portfolio = kit.portfolio.trim() || "[Your Portfolio]";
  const round = [deal.amount, deal.roundType].filter(Boolean).join(" · ");
  const when = deal.date ? `${round} (${deal.date})` : round;
  const summary = deal.summary.trim();
  const lines = [
    `Hey ${deal.name} — congrats on ${when}.`,
    summary ? `What caught me: ${summary}` : `Following ${deal.name} after this round.`,
    `I'm ${name} (${handle}). Work: ${portfolio}.`,
    `If a short post on ${deal.name} would help, I can write it around what you want public.`,
  ];
  const body = lines.join("\n");
  return { subject: `${deal.name} — ${deal.amount || "quick note"}`, body, full: body };
}
