import extraDeals from "./extra-deals.json";

export const ROUNDS = ["Accelerator", "Pre-Seed", "Seed", "Funding", "Strategic", "Series A", "Series A+", "Series B", "Series C", "Public Sale"] as const;
export const STATUSES = ["Saved", "Pitched", "Replied", "Won", "Pass"] as const;

export type RoundType = (typeof ROUNDS)[number];
export type Status = (typeof STATUSES)[number];

export type Deal = {
  id: string;
  name: string;
  handle: string;
  followers: number;
  category: string;
  roundType: RoundType;
  roundLabel: string;
  shortRound: string;
  date: string;
  sourceUrl: string;
  email: string;
  telegram: string;
  website: string;
  caution: string;
  amount: string;
  summary: string;
  logo: string;
  banner: string;
  cover: number;
  added?: boolean;
  deadline?: string;
  pinned?: boolean;
};

export const COLOSSEUM =
  "https://blog.colosseum.com/announcing-colosseums-accelerator-cohort-6/";

export const DEALS: Deal[] = [
  {
    id: "nora",
    name: "Nora Finance",
    handle: "norafinancexyz",
    followers: 1588,
    category: "Finance",
    roundType: "Accelerator",
    roundLabel: "$250K Colosseum Accelerator Cohort 6",
    shortRound: "$250K · Accelerator",
    date: "21 Dec 2026",
    sourceUrl: COLOSSEUM,
    email: "",
    telegram: "",
    website: "",
    caution: "Contact is via X (@norafinancexyz). No email was listed.",
    amount: "$250K",
    summary: "Brazilian Real stablecoin ($BRS) ecosystem for Neobanks & DeFi across Solana, ETH, Base & Polygon.",
    logo: "https://pbs.twimg.com/profile_images/2102578570832867328/Y75KN2YI_400x400.jpg",
    banner: "https://pbs.twimg.com/profile_banners/1979978481338302464/1790130116/600x200",
    cover: 0,
  },
  {
    id: "jpy",
    name: "JPY DeFi",
    handle: "JPYDeFi",
    followers: 447,
    category: "DeFi",
    roundType: "Accelerator",
    roundLabel: "$250K Colosseum Accelerator Cohort 6",
    shortRound: "$250K · Accelerator",
    date: "21 Dec 2026",
    sourceUrl: COLOSSEUM,
    email: "support@jpydf.com",
    telegram: "",
    website: "",
    caution: "",
    amount: "$250K",
    summary: "Crypto-backed JPY stablecoin ($JPYdf) by ex-Animoca, Uniswap, Nomura & Pendle builders.",
    logo: "https://pbs.twimg.com/profile_images/2133834826826608640/ny6XFWzQ_400x400.jpg",
    banner: "https://pbs.twimg.com/profile_banners/2094681376771756032/1797842526/600x200",
    cover: 1,
  },
  {
    id: "conta",
    name: "Conta",
    handle: "contavcbr",
    followers: 1626,
    category: "Finance",
    roundType: "Accelerator",
    roundLabel: "$250K Colosseum Accelerator Cohort 6",
    shortRound: "$250K · Accelerator",
    date: "21 Dec 2026",
    sourceUrl: COLOSSEUM,
    email: "contato@conta.vc",
    telegram: "https://t.me/contavc",
    website: "",
    caution: "",
    amount: "$250K",
    summary: "Simple on-chain money app to send, receive & save seamlessly.",
    logo: "https://pbs.twimg.com/profile_images/2063372548868378626/Kozm45pK_400x400.jpg",
    banner: "https://pbs.twimg.com/profile_banners/2063368811718291456/1795472116/600x200",
    cover: 2,
  },
  {
    id: "freedom",
    name: "Freedom browser",
    handle: "freedom_browser",
    followers: 199,
    category: "Browser",
    roundType: "Pre-Seed",
    roundLabel: "€410K Pre-Seed, lead FPTV",
    shortRound: "€410K · Pre-Seed",
    date: "18 Dec 2026",
    sourceUrl: "https://freedom.baby/freedom-browser-raises-410k.html",
    email: "info@freedom.baby",
    telegram: "",
    website: "https://freedom.baby",
    caution: "",
    amount: "€410K",
    summary: "Open the decentralized web directly — no extensions, no gatekeepers.",
    logo: "https://pbs.twimg.com/profile_images/2123040629458337792/1kMbIml1_400x400.jpg",
    banner: "https://pbs.twimg.com/profile_banners/2123039955114926080/1795035390/600x200",
    cover: 3,
  },
  {
    id: "runner",
    name: "Runner",
    handle: "RunnerDEX",
    followers: 179,
    category: "DeFi",
    roundType: "Accelerator",
    roundLabel: "$250K Colosseum Accelerator Cohort 6",
    shortRound: "$250K · Accelerator",
    date: "21 Dec 2026",
    sourceUrl: COLOSSEUM,
    email: "",
    telegram: "",
    website: "https://runner.market",
    caution: "Official site is runner.market. Confirm it before you message.",
    amount: "$250K",
    summary: "Fully on-chain options DEX on Solana — long or short any tokenized asset.",
    logo: "https://pbs.twimg.com/profile_images/2132935880058753024/zlTfw5IL_400x400.png",
    banner: "https://pbs.twimg.com/profile_banners/2046512082082783232/1797366340/600x200",
    cover: 4,
  },
  {
    id: "signo",
    name: "Signo",
    handle: "signodefi",
    followers: 59,
    category: "DeFi",
    roundType: "Accelerator",
    roundLabel: "$250K Colosseum Accelerator Cohort 6",
    shortRound: "$250K · Accelerator",
    date: "21 Dec 2026",
    sourceUrl: COLOSSEUM,
    email: "contact@signo.fi",
    telegram: "",
    website: "",
    caution: "",
    amount: "$250K",
    summary: "On-chain crypto AI agents backed by Colosseum Accelerator.",
    logo: "https://pbs.twimg.com/profile_images/2133232654216753154/GmNp6JPq_400x400.jpg",
    banner: "https://pbs.twimg.com/profile_banners/2104994436111646720/1797437284/600x200",
    cover: 5,
  },
  {
    id: "circular",
    name: "Circular",
    handle: "Circular_fi",
    followers: 1872,
    category: "DeFi",
    roundType: "Accelerator",
    roundLabel: "$250K Colosseum Accelerator Cohort 6",
    shortRound: "$250K · Accelerator",
    date: "21 Dec 2026",
    sourceUrl: COLOSSEUM,
    email: "",
    telegram: "",
    website: "",
    caution: "X only. Confirm the handle on the source before you DM.",
    amount: "$250K",
    summary: "Solana trading infrastructure that pays traders back — zero value leaked.",
    logo: "https://pbs.twimg.com/profile_images/1945688126221176832/4V2QSr8W_400x400.jpg",
    banner: "https://pbs.twimg.com/profile_banners/1496480803366256640/1797595434/600x200",
    cover: 6,
  },
  {
    id: "bido",
    name: "Bido",
    handle: "usebido",
    followers: 736,
    category: "Product",
    roundType: "Accelerator",
    roundLabel: "$250K Colosseum Accelerator Cohort 6",
    shortRound: "$250K · Accelerator",
    date: "21 Dec 2026",
    sourceUrl: COLOSSEUM,
    email: "hello@usebido.com",
    telegram: "",
    website: "",
    caution: "Light crypto angle. Read the product before you pitch a token story.",
    amount: "$250K",
    summary: "San Francisco product team backed by Colosseum Accelerator Cohort 6.",
    logo: "https://pbs.twimg.com/profile_images/2105778119541936128/Xqdv5GnQ_400x400.jpg",
    banner: "https://pbs.twimg.com/profile_banners/1855768180561432576/1790892852/600x200",
    cover: 7,
  },
  {
    id: "folio",
    name: "Folio",
    handle: "try_folio",
    followers: 626,
    category: "Markets",
    roundType: "Public Sale",
    roundLabel: "$250K MetaDAO public sale",
    shortRound: "$250K · Public sale",
    date: "Dec 2026",
    sourceUrl: "",
    email: "",
    telegram: "",
    website: "",
    caution: "Public sale, not a VC round.",
    amount: "$250K",
    summary: "Global on-chain brokerage app currently in private beta.",
    logo: "https://pbs.twimg.com/profile_images/2131198104632516608/FR19k6Yl_400x400.jpg",
    banner: "https://pbs.twimg.com/profile_banners/2105421405982470144/1796952236/600x200",
    cover: 1,
  },
  {
    id: "tradom",
    name: "TRADOM",
    handle: "TRADOM_official",
    followers: 486,
    category: "Markets",
    roundType: "Series A+",
    roundLabel: "¥507M (~$3.3M) Series A+, lead Headline Asia",
    shortRound: "¥507M (~$3.3M) · Series A+",
    date: "10 Dec 2026",
    sourceUrl: "",
    email: "info@tradom.jp",
    telegram: "",
    website: "",
    caution: "Series A+, not an early micro-round.",
    amount: "¥507M (~$3.3M)",
    summary: "Tokyo AI FX & stablecoin settlement infrastructure for enterprises.",
    logo: "https://pbs.twimg.com/profile_images/2065184486166294528/a49ioojX_400x400.jpg",
    banner: "https://pbs.twimg.com/profile_banners/1589212078849798145/1781213326/600x200",
    cover: 2,
  },
  ...(extraDeals as Deal[]),
];

export function safeHttp(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.href;
  } catch {
    return "";
  }
  return "";
}

export function xUrl(handle: string) {
  return `https://x.com/${handle.replace(/^@/, "")}`;
}

const LEGACY: Record<string, Status> = {
  Drafted: "Saved",
  Shortlisted: "Saved",
  New: "Saved",
  Saved: "Saved",
  Contacted: "Pitched",
  Sent: "Pitched",
  Pitched: "Pitched",
  Replied: "Replied",
  Negotiating: "Replied",
  Closed: "Won",
  Won: "Won",
  Skipped: "Pass",
  Pass: "Pass",
};

export function asStatus(value: unknown): Status {
  return typeof value === "string" && value in LEGACY ? LEGACY[value] : "Saved";
}
