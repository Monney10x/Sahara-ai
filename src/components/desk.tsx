import { memo, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { FirebaseError } from "firebase/app";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Bookmark,
  Check,
  ChevronLeft,
  Copy,
  Eye,
  EyeOff,
  Home,
  Moon,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Sun,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  DEALS,
  ROUNDS,
  STATUSES,
  safeHttp,
  xUrl,
  type Deal,
  type RoundType,
  type Status,
} from "@/data/deals";
import { MeniscusTabBar } from "@/components/meniscus-tab-bar";
import { VariableFontCursorProximity } from "@/components/ui/variable-font-cursor-proximity";
import { draftPitch, emptyKit, kitSummary, type Kit } from "@/lib/pitch";
import { onAuthStateChanged } from "firebase/auth";
import {
  accountFrom,
  authErrorMessage,
  browserAuth,
  cloudErrorMessage,
  createEmailAccount,
  DEFAULT_SITE,
  isCloudAdmin,
  removeCloudDeal,
  saveProfile,
  saveSiteConfig,
  seedVerifiedDeals,
  sendResetEmail,
  setOrChangePassword,
  signInWithEmail,
  signInWithGoogle,
  signOutGoogle,
  startAnalytics,
  tombstoneDeal,
  userHasPassword,
  watchDeals,
  watchProfile,
  writeDeal,
  type CloudProfile,
  type SiteConfig,
} from "@/lib/firebase";

const ADMIN_CATEGORIES = ["Finance", "DeFi", "Infra", "AI", "Gaming", "Consumer"] as const;
const ADMIN_ROUNDS = ["Seed", "Pre-Seed", "Accelerator", "Series A"] as const;

const NEXT: Record<Status, Status> = {
  Saved: "Pitched",
  Pitched: "Replied",
  Replied: "Won",
  Won: "Won",
  Pass: "Saved",
};

const PILL: Record<Status, string> = {
  Saved: "bg-sky/20 text-sky",
  Pitched: "bg-sky text-white",
  Replied: "bg-violet/20 text-violet",
  Won: "bg-emerald text-white",
  Pass: "bg-deep text-foam/70",
};

const STATUS_LABEL: Record<Status, string> = {
  Saved: "Saved",
  Pitched: "Pitched",
  Replied: "Replied",
  Won: "Won",
  Pass: "Pass",
};

const WASH = ["#f97316", "#22d3ee", "#fb923c", "#34d399", "#a78bfa"];
type View = "dash" | "all" | "foryou" | "pipeline" | "calendar" | "admin" | "search" | "profile" | "settings";
type Band = "all" | "0-1" | "1-3" | "3-6";
type Flags = Record<string, boolean>;
type Counts = Record<string, number>;

type Activity = { id: string; text: string; at: number };

type Store = {
  status: Record<string, Status>;
  notes: Record<string, string>;
  saved: Flags;
  views: Counts;
  copies: Counts;
  checks: Record<string, Record<string, boolean>>;
  extra: Deal[];
  activity: Activity[];
  hidden: string[];
  edits: Record<string, Deal>;
};

type HomeFeed = "all" | "big" | "direct" | "small" | "saved";
type Filters = { q: string; band: Band; category: string; round: string; approachable: boolean };

const EMPTY_FILTERS: Filters = { q: "", band: "all", category: "All", round: "All", approachable: false };

function emptyStore(): Store {
  return { status: {}, notes: {}, saved: {}, views: {}, copies: {}, checks: {}, extra: [], activity: [], hidden: [], edits: {} };
}

function profileFrom(kit: Kit, store: Pick<Store, "saved" | "status" | "notes" | "checks">): CloudProfile {
  return { kit, saved: store.saved, status: store.status, notes: store.notes, checks: store.checks };
}

function scaleAmount(size: number, unit?: string) {
  if (!Number.isFinite(size)) return 0;
  const mark = (unit || "").toUpperCase();
  if (mark === "B") return size * 1_000_000_000;
  if (mark === "M") return size * 1_000_000;
  if (mark === "K") return size * 1_000;
  return size;
}

function parseUsdAmount(amount: string) {
  const text = amount.trim();
  const hinted = text.match(/~\s*\$\s*([\d.]+)\s*([KMB])?/i);
  if (hinted) return scaleAmount(Number(hinted[1]), hinted[2]);
  const euro = text.match(/€\s*([\d.]+)\s*([KMB])?/i);
  if (euro) return scaleAmount(Number(euro[1]), euro[2]) * 1.08;
  const dollar = text.match(/(?:US|R)?\$\s*([\d.]+)\s*([KMB])?/i);
  if (dollar) return scaleAmount(Number(dollar[1]), dollar[2]);
  const generic = text.match(/([\d.]+)\s*([KMB])/i);
  if (generic) return scaleAmount(Number(generic[1]), generic[2]);
  return 0;
}

function parseDealDate(date: string) {
  const dated = date.match(/(\d+)\s+([A-Za-z]+)\s+(\d{4})/);
  if (dated) {
    const parsed = new Date(`${dated[2]} ${dated[1]}, ${dated[3]}`).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
  }
  const month = date.match(/([A-Za-z]+)\s+(\d{4})/);
  if (!month) return 0;
  const parsed = new Date(`${month[1]} 1, ${month[2]}`).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

function isSmallCreator(deal: Deal) {
  const stage = deal.roundType.trim().toLowerCase();
  const early = stage === "accelerator" || stage === "pre-seed" || stage === "seed";
  return deal.followers < 5000 && early;
}

function pinFirst(rows: Deal[]) {
  const pinned = rows.filter((deal) => deal.pinned);
  if (!pinned.length) return rows;
  return [...pinned, ...rows.filter((deal) => !deal.pinned)];
}

function hasDirectContact(deal: Deal) {
  return Boolean(deal.email.trim() || deal.telegram.trim());
}

type SortMode = "foryou" | "newest" | "funding";

function mixSeed(seed: number) {
  let state = Math.floor(seed * 1_000_000_003) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function rankDiscovery(deals: Deal[], seed: number) {
  const rand = mixSeed(seed);
  const now = Math.floor(Date.now() / 3_600_000) * 3_600_000;
  const scored = deals.map((deal) => {
    const dated = parseDealDate(deal.date);
    const ageDays = dated ? Math.max(0, (now - dated) / 86_400_000) : 180;
    const recency = Math.exp(-ageDays / 40);
    const funding = Math.min(Math.log10(1 + parseUsdAmount(deal.amount)) / 8, 1);
    const direct = hasDirectContact(deal) ? 1 : 0;
    const noise = rand();
    return { deal, score: recency * 0.34 + funding * 0.24 + direct * 0.1 + noise * 0.52 };
  });
  scored.sort((a, b) => b.score - a.score);
  const pool = scored.map((item) => item.deal);
  const ordered: Deal[] = [];
  while (pool.length) {
    const last = ordered[ordered.length - 1];
    let pick = 0;
    if (last) {
      const alt = pool.findIndex((deal, index) => index < 5 && deal.category !== last.category);
      if (alt > 0) pick = alt;
    }
    ordered.push(pool.splice(pick, 1)[0]);
  }
  return ordered;
}

function freshnessLabel(date: string) {
  const text = date.trim();
  const match = text.match(/(\d+)\s+([A-Za-z]+)\s+(\d{4})/);
  if (!match) return text;
  const months: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  const month = months[match[2].slice(0, 3).toLowerCase()];
  if (month === undefined) return text;
  const funded = new Date(Number(match[3]), month, Number(match[1]));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((today.getTime() - funded.getTime()) / 86_400_000);
  if (!Number.isFinite(days) || days < 0) return text;
  if (days === 0) return "Funded today";
  if (days === 1) return "Funded 1d ago";
  return `Funded ${days}d ago`;
}

function isApproachable(deal: Deal) {
  return isSmallCreator(deal);
}

function roundMatches(deal: Deal, round: string) {
  if (!round || round === "All") return true;
  const wanted = round.trim().toLowerCase();
  if (deal.roundType.trim().toLowerCase() === wanted) return true;
  const label = deal.roundLabel.toLowerCase();
  const at = label.indexOf(wanted);
  if (at < 0) return false;
  const after = label[at + wanted.length] ?? "";
  return !/[a-z0-9+]/.test(after);
}

function linkHref(value: string) {
  const text = value.trim();
  if (/^https?:\/\//i.test(text)) return text;
  if (/^(?:t\.me|telegram\.me)\//i.test(text)) return `https://${text}`;
  return "";
}

function inBand(followers: number, band: Band) {
  if (band === "0-1") return followers < 1000;
  if (band === "1-3") return followers >= 1000 && followers < 3000;
  if (band === "3-6") return followers >= 3000 && followers <= 6000;
  return true;
}

function readContact(value: string) {
  const text = value.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return { email: text, telegram: "" };
  return { email: "", telegram: text };
}

function cleanImage(value: string) {
  const trimmed = value.trim();
  if (trimmed.startsWith("data:image/")) return trimmed;
  return safeHttp(trimmed);
}

function dealDate(date = new Date()) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).replace(/,/g, "");
}

function primaryContact(deal: Deal) {
  if (deal.email) return deal.email;
  const telegram = linkHref(deal.telegram) || deal.telegram.trim();
  if (telegram) return telegram;
  if (deal.website) return deal.website;
  return `@${deal.handle}`;
}

function followersLabel(count: number) {
  if (count >= 1000) {
    const value = count / 1000;
    return `${value >= 10 ? value.toFixed(0) : value.toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(count);
}

function monogram(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "") || name.slice(0, 2)).toUpperCase();
}

function Avatar({ className, src, label }: { className: string; src?: string; label: string }) {
  const [failed, setFailed] = useState(false);
  const letter = (label.trim()[0] || "C").toUpperCase();
  const safe = src?.startsWith("data:image/") ? src : safeHttp(src || "");
  if (!safe || failed) {
    return <span className={`${className} flex items-center justify-center bg-orange font-bold text-[#06181e]`}>{letter}</span>;
  }
  return (
    <img
      src={safe}
      alt=""
      width={64}
      height={64}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover`}
    />
  );
}

function Logo({ deal, className, eager = false }: { deal: Deal; className: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!deal.logo || failed) {
    return (
      <span className={`${className} flex items-center justify-center bg-deep font-bold cover-${deal.cover % 8}`}>
        {monogram(deal.name)}
      </span>
    );
  }
  return (
    <img
      src={deal.logo}
      alt=""
      width={44}
      height={44}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} bg-deep object-cover`}
    />
  );
}

function Banner({ deal, eager = false, fill = false }: { deal: Deal; eager?: boolean; fill?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={fill ? "relative h-full w-full overflow-hidden" : "relative aspect-[3/1] w-full overflow-hidden"}>
      {deal.banner && !failed ? (
        <img
          src={deal.banner}
          alt=""
          width={600}
          height={200}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <div className={`absolute inset-0 cover-${deal.cover % 8}`} />
      )}
    </div>
  );
}

const EMPTY_SAVED: Record<string, boolean> = {};

export function Desk() {
  const [ready, setReady] = useState(false);
  const [store, setStore] = useState<Store>(emptyStore);
  const [kit, setKit] = useState<Kit>(emptyKit);
  const [view, setView] = useState<View>("dash");
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS);
  const [filtering, setFiltering] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [homeFeed, setHomeFeed] = useState<HomeFeed>("all");
  const [sortBy, setSortBy] = useState<SortMode>("foryou");
  const [feedSeed, setFeedSeed] = useState(0.5);
  const [spinning, setSpinning] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [dark, setDark] = useState(true);
  const [dock, setDock] = useState(0);
  const [account, setAccount] = useState<{ uid: string; name: string; email: string; photo: string } | null>(null);
  const [synced, setSynced] = useState(false);
  const [syncNote, setSyncNote] = useState("");
  const [cloudDeals, setCloudDeals] = useState<Deal[] | null>(null);
  const [storedDeals, setStoredDeals] = useState(0);
  const [site, setSite] = useState<SiteConfig>(DEFAULT_SITE);
  const [adminEdit, setAdminEdit] = useState(true);
  const [siteOpen, setSiteOpen] = useState(false);
  const pageRef = useRef<HTMLDivElement>(null);
  const [bannerClosed, setBannerClosed] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, Deal>>({});
  const [signOpen, setSignOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);
  const [removed, setRemoved] = useState<string[]>([]);
  const applyingRemote = useRef(false);
  const writeGen = useRef(0);
  const ackedGen = useRef(0);
  const markLocal = useCallback(() => {
    writeGen.current += 1;
  }, []);

  useEffect(() => {
    const drop: string[] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key && key.startsWith("dealradar-") && key !== "dealradar-theme") drop.push(key);
    }
    drop.forEach((key) => localStorage.removeItem(key));
    const theme = localStorage.getItem("dealradar-theme");
    setDark(theme !== "light");
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem("dealradar-theme", dark ? "dark" : "light");
    document.documentElement.classList.toggle("fy-dark", dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#081c22" : "#e9ebe9");
  }, [ready, dark]);

  useEffect(() => {
    startAnalytics();
    const stopDeals = watchDeals(
      (cloud) => {
        setCloudDeals(cloud.deals);
        setStoredDeals(cloud.stored);
        setSite(cloud.site);
        setOverrides((current) => {
          if (!Object.keys(current).length) return current;
          const next = { ...current };
          for (const row of cloud.deals) delete next[row.id];
          return next;
        });
      },
      () => setCloudDeals(null),
    );
    const auth = browserAuth();
    const stopAuth = auth
      ? onAuthStateChanged(auth, (user) => {
          setAccount(user ? accountFrom(user) : null);
        })
      : () => {};
    return () => {
      stopDeals();
      stopAuth();
    };
  }, []);

  useEffect(() => {
    if (!account) {
      applyingRemote.current = true;
      setKit(emptyKit());
      setStore((current) => ({ ...current, status: {}, notes: {}, saved: {}, checks: {} }));
      setSynced(false);
      setSyncNote("");
      return;
    }
    setSynced(false);
    setSyncNote("");
    return watchProfile(
      account.uid,
      (profile) => {
        if (writeGen.current !== ackedGen.current) return;
        applyingRemote.current = true;
        setKit(profile.kit);
        setStore((current) => ({
          ...current,
          status: profile.status,
          notes: profile.notes,
          checks: profile.checks,
          saved: profile.saved,
        }));
        setSynced(true);
        setSyncNote("");
      },
      () => {
        setSynced(false);
        setSyncNote("Couldn't reach your cloud account.");
      },
    );
  }, [account]);

  useEffect(() => {
    if (!ready || !account) return;
    if (applyingRemote.current) {
      applyingRemote.current = false;
      return;
    }
    const gen = writeGen.current;
    const handle = window.setTimeout(() => {
      saveProfile(account.uid, profileFrom(kit, store))
        .then(() => {
          if (writeGen.current === gen) ackedGen.current = gen;
          setSynced(true);
          setSyncNote("");
        })
        .catch(() => {
          setSynced(false);
          setSyncNote("Couldn't sync just now.");
        });
    }, 700);
    return () => window.clearTimeout(handle);
  }, [ready, account, kit, store.status, store.notes, store.saved, store.checks]);

  useEffect(() => {
    if (adding) return;
    const next = view === "search" || view === "all" || view === "admin" ? 1 : view === "pipeline" ? 2 : view === "profile" || view === "settings" || view === "calendar" ? 3 : 0;
    setDock(next);
  }, [view, adding]);

  const deals = useMemo(() => {
    const hidden = new Set(removed);
    const byId = new Map<string, Deal>();
    for (const deal of cloudDeals ?? DEALS) {
      if (hidden.has(deal.id) || deal.id === "__site_config__") continue;
      const optimistic = overrides[deal.id];
      byId.set(deal.id, optimistic ? { ...deal, ...optimistic, id: deal.id } : deal);
    }
    for (const deal of Object.values(overrides)) {
      if (hidden.has(deal.id) || byId.has(deal.id) || deal.id === "__site_config__") continue;
      byId.set(deal.id, deal);
    }
    return [...byId.values()];
  }, [cloudDeals, overrides, removed]);
  const categories = useMemo(() => [...new Set(deals.map((deal) => deal.category))], [deals]);
  const open = deals.find((deal) => deal.id === openId) ?? null;

  const listed = useMemo(() => {
    const needle = filters.q.trim().toLowerCase();
    let rows = deals.filter((deal) => {
      if (view !== "search" && view !== "dash") return true;
      if (view === "dash" && !needle && filters.band === "all" && filters.category === "All" && filters.round === "All") return true;
      if (!inBand(deal.followers, filters.band)) return false;
      if (filters.category !== "All" && deal.category !== filters.category) return false;
      if (!roundMatches(deal, filters.round)) return false;
      if (!needle) return true;
      return [deal.name, deal.handle, deal.category, deal.summary, deal.email, deal.telegram]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
    if (view === "dash") {
      if (homeFeed === "big") rows = rows.filter((deal) => parseUsdAmount(deal.amount) >= 10_000_000);
      else if (homeFeed === "direct") rows = rows.filter(hasDirectContact);
      else if (homeFeed === "small") rows = rows.filter(isSmallCreator);
      else if (homeFeed === "saved") rows = rows.filter((deal) => Boolean(store.saved[deal.id]));
    } else if (view === "search" && filters.approachable) {
      rows = rows.filter(isSmallCreator);
    }
    if (view === "dash" && sortBy === "foryou") return pinFirst(rankDiscovery(rows, feedSeed));
    if (sortBy === "funding") {
      return pinFirst([...rows].sort((a, b) => parseUsdAmount(b.amount) - parseUsdAmount(a.amount) || parseDealDate(b.date) - parseDealDate(a.date)));
    }
    return pinFirst([...rows].sort((a, b) => parseDealDate(b.date) - parseDealDate(a.date)));
  }, [deals, filters, view, homeFeed, store.saved, sortBy, feedSeed]);

  useEffect(() => {
    setFeedSeed(Math.random());
  }, []);

  useEffect(() => {
    if (isCloudAdmin(account?.email)) setAdminEdit(true);
  }, [account?.email]);

  useEffect(() => {
    setVisibleCount(20);
  }, [filters, sortBy, homeFeed, view, feedSeed]);

  const noticeTimer = useRef<number | null>(null);

  const flash = useCallback((message: string, ms = 1500) => {
    setNotice(message);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), ms);
  }, []);

  const log = useCallback((text: string) => {
    setStore((current) => ({
      ...current,
      activity: [{ id: crypto.randomUUID(), text, at: Date.now() }, ...current.activity].slice(0, 12),
    }));
  }, []);

  const copy = useCallback(async (text: string, message: string, deal?: Deal) => {
    try {
      await navigator.clipboard.writeText(text);
      if (deal) {
        setStore((current) => ({
          ...current,
          copies: { ...current.copies, [deal.id]: (current.copies[deal.id] ?? 0) + 1 },
        }));
        log(`Contact copied for ${deal.name}.`);
      }
      flash(message);
    } catch {
      flash("Copy blocked");
    }
  }, [flash, log]);

  const copyContact = useCallback((deal: Deal) => {
    void copy(primaryContact(deal), "Copied!", deal);
  }, [copy]);

  const choose = useCallback((id: string) => {
    setOpenId(id);
    setStore((current) => ({ ...current, views: { ...current.views, [id]: (current.views[id] ?? 0) + 1 } }));
  }, []);

  const setStatus = useCallback((deal: Deal, status: Status) => {
    if (!account) {
      setSignOpen(true);
      return;
    }
    markLocal();
    setStore((current) => ({ ...current, status: { ...current.status, [deal.id]: status } }));
    log(`${deal.name} marked ${status}.`);
  }, [account, log, markLocal]);

  const toggleSaved = useCallback((deal: Deal) => {
    if (!account) {
      setSignOpen(true);
      return;
    }
    markLocal();
    setStore((current) => ({ ...current, saved: { ...current.saved, [deal.id]: !current.saved[deal.id] } }));
  }, [account, markLocal]);

  const saveKit = useCallback((next: Kit) => {
    markLocal();
    setKit(next);
  }, [markLocal]);

  const noteDeal = useCallback((id: string, note: string) => {
    if (!account) {
      setSignOpen(true);
      return;
    }
    markLocal();
    setStore((current) => ({ ...current, notes: { ...current.notes, [id]: note } }));
  }, [account, markLocal]);

  function openAdd() {
    if (!account || account.email.toLowerCase() !== "monney10x@gmail.com") return;
    setEditing(null);
    setAdding(true);
  }

  function saveDeal(deal: Deal) {
    if (!account || account.email.toLowerCase() !== "monney10x@gmail.com") return;
    setRemoved((current) => current.filter((id) => id !== deal.id));
    setOverrides((current) => ({ ...current, [deal.id]: deal }));
    log(`${deal.name} saved.`);
    writeDeal(deal)
      .then(() => flash("Saved to Cloud. Every visitor can see this deal.", 4000))
      .catch((error) => {
        setOverrides((current) => {
          const next = { ...current };
          delete next[deal.id];
          return next;
        });
        flash(cloudErrorMessage(error), 6000);
      });
  }

  function removeDeal(id: string) {
    const deal = deals.find((row) => row.id === id);
    if (!deal || !isCloudAdmin(account?.email)) return;
    const builtin = DEALS.some((row) => row.id === id);
    setRemoved((current) => (current.includes(id) ? current : [...current, id]));
    setConfirmDeleteId(null);
    setOverrides((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    if (openId === id) setOpenId(null);
    log(`${deal.name} removed.`);
    const write = builtin ? tombstoneDeal(id) : removeCloudDeal(id);
    write
      .then(() => flash("Removed from Cloud", 4000))
      .catch((error) => {
        setRemoved((current) => current.filter((item) => item !== id));
        flash(cloudErrorMessage(error), 6000);
      });
  }

  function togglePin(deal: Deal) {
    if (!isCloudAdmin(account?.email)) return;
    const next = { ...deal, pinned: !deal.pinned };
    setOverrides((current) => ({ ...current, [deal.id]: next }));
    writeDeal(next)
      .then(() => flash(next.pinned ? "Pinned to the top" : "Unpinned", 2500))
      .catch((error) => {
        setOverrides((current) => {
          const copy = { ...current };
          delete copy[deal.id];
          return copy;
        });
        flash(cloudErrorMessage(error), 6000);
      });
  }

  function finishSignIn() {
    setSignOpen(false);
    flash("Signed in");
  }

  function publishSeed() {
    seedVerifiedDeals()
      .then(() => flash("85 verified deals synced to Cloud", 4000))
      .catch((error) => flash(cloudErrorMessage(error), 6000));
  }

  const savedDeals = useMemo(() => (account ? deals.filter((deal) => store.saved[deal.id]).sort((a, b) => parseDealDate(b.date) - parseDealDate(a.date)) : []), [account, deals, store.saved]);
  const feedCounts = useMemo(() => ({
    all: deals.length,
    big: deals.filter((deal) => parseUsdAmount(deal.amount) >= 10_000_000).length,
    direct: deals.filter(hasDirectContact).length,
    small: deals.filter(isSmallCreator).length,
    saved: account ? savedDeals.length : 0,
  }), [account, deals, savedDeals.length]);
  const isAdmin = Boolean(account && account.email.toLowerCase() === "monney10x@gmail.com");
  const homeRows = listed;
  const feedRows = view === "search" ? listed : homeRows;
  const visibleDeals = feedRows.slice(0, visibleCount);
  const remainingDeals = Math.max(feedRows.length - visibleDeals.length, 0);
  const wash = view === "search" ? WASH[1] : view === "pipeline" ? WASH[3] : view === "profile" || view === "settings" || view === "calendar" ? WASH[4] : WASH[0];

  function refreshFeed() {
    setSortBy("foryou");
    setFeedSeed(Math.random());
    setSpinning(true);
    window.setTimeout(() => setSpinning(false), 700);
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div ref={pageRef} className={`fy-app mn-room flex h-dvh min-h-dvh w-full max-w-none flex-col overflow-hidden px-4 text-foam sm:px-6 lg:pr-8 lg:pl-[112px] ${dark ? "fy-dark" : "bg-lagoon"}`} style={{ ["--mn-wash" as string]: wash }}>
      <div className="mn-wash" aria-hidden="true" />
      <p className="sr-only" aria-live="polite">{notice}</p>
      <div className="relative z-10 flex h-full min-h-0 w-full max-w-none flex-1 flex-col gap-3 pt-2.5 pb-[calc(16px+env(safe-area-inset-bottom,0px))] sm:pt-3.5 lg:pt-3 lg:pb-3">
          <header className="mn-plate grid shrink-0 grid-cols-[auto_1fr] items-center gap-1.5 rounded-[20px] p-1.5 sm:grid-cols-[auto_minmax(0,28rem)_auto] sm:gap-2 sm:rounded-[26px] sm:px-3 sm:py-2.5">
            <Brand name={site.brandName} containerRef={pageRef} />
            <label className="relative col-span-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:justify-self-center">
              <span className="sr-only">Search deals</span>
              <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2" />
              <input
                value={filters.q}
                onChange={(event) => {
                  const q = event.target.value;
                  setFilters((current) => ({ ...current, q }));
                  if (q) {
                    setOpenId(null);
                    setView("search");
                  }
                }}
                placeholder="Search deals, handles, rounds"
                className="h-9 w-full rounded-full bg-deep pr-16 pl-10 text-sm outline-none sm:h-11 sm:pl-11"
              />
              <button type="button" onClick={() => { setDraft(filters); setFiltering(true); setView("search"); }} className="absolute top-1/2 right-1.5 h-8 -translate-y-1/2 rounded-full bg-panel px-2 text-xs font-semibold text-emerald">
                Filter
              </button>
            </label>
            <div className="col-start-2 row-start-1 flex items-center justify-end gap-1 sm:col-start-3">
              <button type="button" aria-label={dark ? "Switch to light" : "Switch to dark"} onClick={() => setDark((value) => !value)} className="grid size-11 place-items-center rounded-full bg-deep">
                {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
              </button>
              <button type="button" onClick={() => { if (!account) { setSignOpen(true); return; } setOpenId(null); setView("profile"); }} className="flex items-center gap-2 rounded-full py-1 pr-1 sm:pr-2" aria-label={account ? "Open profile" : "Sign in"}>
                <Avatar className="size-10 rounded-full" src={account?.photo || kit.avatar} label={account?.name || kit.name || "Sign in"} />
                <span className="hidden text-left md:block">
                  <span className="block text-sm font-semibold leading-tight">{account ? account.name || "Signed in" : "Sign in"}</span>
                  <span className="block text-xs text-foam/50">{account ? account.email : "Google"}</span>
                </span>
              </button>
            </div>
          </header>
          {isAdmin ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-orange/15 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-orange">Admin</span>
              <button type="button" onClick={() => setAdminEdit((on) => !on)} className={`h-8 rounded-full px-3 text-xs font-bold ${adminEdit ? "bg-orange text-[#06181e]" : "bg-deep text-foam/80"}`} aria-pressed={adminEdit}>
                Admin Edit {adminEdit ? "ON" : "OFF"}
              </button>
              <button type="button" onClick={openAdd} className="h-8 rounded-full bg-deep px-3 text-xs font-bold">+ Add Deal</button>
              <button type="button" onClick={() => setSiteOpen(true)} className="h-8 rounded-full bg-deep px-3 text-xs font-bold">Site Settings</button>
            </div>
          ) : null}

          <main className={`${view === "dash" || (!account && (view === "profile" || view === "pipeline")) ? "" : "mn-plate rounded-[22px] sm:rounded-[26px]"} scroll-pane min-h-0 min-w-0 flex-1 overflow-y-auto ${view === "dash" ? "px-0 pt-2" : "px-3 pt-5 sm:px-5"} pb-[calc(108px+env(safe-area-inset-bottom,0px))] lg:pb-6`}>
          <div>
          {site.bannerOn && site.bannerText.trim() && !bannerClosed ? (
            <div className="mb-3 flex items-center gap-3 rounded-2xl border border-emerald/20 bg-deep px-3 py-2">
              <p className="min-w-0 flex-1 text-sm">
                {safeHttp(site.bannerUrl) ? (
                  <a className="font-semibold text-mint" href={safeHttp(site.bannerUrl)} target="_blank" rel="noreferrer">{site.bannerText}</a>
                ) : (
                  site.bannerText
                )}
              </p>
              <button type="button" onClick={() => setBannerClosed(true)} className="shrink-0 text-xs font-semibold text-foam/60">Dismiss</button>
            </div>
          ) : null}
          {view === "dash" ? (
            <>
              <FeedBar
                mode={homeFeed}
                counts={feedCounts}
                shown={listed.length}
                sortBy={sortBy}
                spinning={spinning}
                containerRef={pageRef}
                onRefresh={refreshFeed}
                onSort={(mode) => {
                  if (mode === "foryou" && sortBy === "foryou") refreshFeed();
                  else setSortBy(mode);
                }}
                onMode={(mode) => {
                  if (mode === "saved" && !account) {
                    setSignOpen(true);
                    return;
                  }
                  setHomeFeed(mode);
                }}
              />
              {listed.length === 0 ? (
                <p className="mn-plate mt-3 rounded-2xl px-4 py-8 text-center text-sm text-foam/70">
                  {homeFeed === "saved" ? "No saved deals yet. Bookmark a deal and it shows up here." : "No deals match this filter."}
                </p>
              ) : (
              <DealGrid
                deals={visibleDeals}
                saved={account ? store.saved : EMPTY_SAVED}
                editing={isAdmin && adminEdit}
                confirmId={confirmDeleteId}
                onOpen={choose}
                onSave={toggleSaved}
                onCopy={copyContact}
                onPin={togglePin}
                onEditDeal={(deal) => { setEditing(deal); setAdding(true); }}
                onAskDelete={setConfirmDeleteId}
                onDelete={removeDeal}
              />
              )}
              {remainingDeals > 0 ? (
                <button type="button" onClick={() => setVisibleCount((count) => count + 20)} className="mt-4 h-11 w-full rounded-full border border-emerald/25 text-sm font-bold">
                  Load more deals ({remainingDeals} remaining)
                </button>
              ) : null}
              <AboutFooter
                site={site}
                containerRef={pageRef}
                onNavigate={(next) => {
                  setView(next);
                  document.querySelector("main")?.scrollTo({ top: 0 });
                }}
              />
            </>
          ) : null}

          {view === "search" ? (
            <>
              <h1 className="text-3xl font-bold tracking-tight">Deals</h1>
              <p className="swiss-body text-sm">Full December directory. Search up top, or narrow by stage.</p>
              <div className="chip-row mt-3 flex gap-2 overflow-x-auto">
                {["All", ...ROUNDS].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setFilters((current) => ({ ...current, round: item }))}
                    className={`h-9 shrink-0 rounded-full px-3 text-xs font-bold ${filters.round === item ? "bg-orange text-[#06181e]" : "bg-deep text-foam/80"}`}
                  >
                    {item === "All" ? "Any stage" : item}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setFilters((current) => ({ ...current, approachable: !current.approachable }))}
                  className={`h-9 shrink-0 rounded-full px-3 text-xs font-bold ${filters.approachable ? "bg-orange text-[#06181e]" : "bg-deep text-foam/80"}`}
                >
                  Small Creator Friendly
                </button>
              </div>
              <SortPills value={sortBy} onChange={setSortBy} />
              <p className="mt-3 text-sm text-foam/70">
                {listed.length} {listed.length === 1 ? "project" : "projects"}
                {filters.approachable ? " · Small Creator Friendly" : ""}
                {filters.round !== "All" ? ` · ${filters.round}` : ""}
                {filters.category !== "All" ? ` · ${filters.category}` : ""}
              </p>
              {listed.length === 0 ? (
                <p className="py-16 text-center text-sm text-foam/50">No project matches.</p>
              ) : (
                <>
                <DealGrid
                deals={visibleDeals}
                saved={account ? store.saved : EMPTY_SAVED}
                editing={isAdmin && adminEdit}
                confirmId={confirmDeleteId}
                onOpen={choose}
                onSave={toggleSaved}
                onCopy={copyContact}
                onPin={togglePin}
                onEditDeal={(deal) => { setEditing(deal); setAdding(true); }}
                onAskDelete={setConfirmDeleteId}
                onDelete={removeDeal}
              />
                  {remainingDeals > 0 ? (
                    <button type="button" onClick={() => setVisibleCount((count) => count + 20)} className="mt-4 h-11 w-full rounded-full border border-emerald/25 text-sm font-bold">
                      Load more deals ({remainingDeals} remaining)
                    </button>
                  ) : null}
                </>
              )}
            </>
          ) : null}

          {view === "pipeline" ? (
            account ? (
              <SavedDesk
                deals={savedDeals}
                status={store.status}
                onBrowse={() => {
                  setView("dash");
                  document.querySelector("main")?.scrollTo({ top: 0 });
                }}
                onOpen={choose}
                onStatus={setStatus}
                onCopy={copyContact}
                onPitch={(deal) => copy(draftPitch(deal, kit).full, "Copied!")}
                onUnsave={toggleSaved}
              />
            ) : (
              <div className="mx-auto w-full max-w-sm">
                <p className="mb-3 text-center text-sm text-foam/70">Sign in to save deals and track your outreach.</p>
                <SignGate onSignedIn={finishSignIn} />
              </div>
            )
          ) : null}

          {view === "profile" ? (
            account ? (
              <Profile
                kit={kit}
                account={account}
                synced={synced}
                dark={dark}
                savedDeals={savedDeals}
                onSignOut={() => {
                  signOutGoogle().catch(() => flash("Couldn't sign out. Try again.", 4000));
                }}
                onSave={saveKit}
                onCopy={(text) => copy(text, "Copied!")}
                onNotice={flash}
                onAdd={undefined}
                onOpen={choose}
                onExport={() => {
                  const file = {
                    kind: "dealradar-backup",
                    version: 1,
                    exportedAt: new Date().toISOString(),
                    kit,
                    bookmarks: Object.entries(store.saved).filter(([, on]) => on).map(([id]) => id),
                    pipeline: { status: store.status, notes: store.notes, checks: store.checks },
                  };
                  const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.download = "dealradar-data.json";
                  link.click();
                  URL.revokeObjectURL(url);
                  flash("Exported");
                }}
                onReset={() => {
                  if (!window.confirm("Reset your pipeline? Statuses and notes will clear from your cloud account.")) return;
                  markLocal();
                  setStore((current) => ({ ...current, status: {}, notes: {}, checks: {}, activity: [] }));
                  flash("Pipeline cleared");
                }}
              />
            ) : (
              <SignGate onSignedIn={finishSignIn} />
            )
          ) : null}
          </div>
          </main>
      </div>

      {notice ? <p className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-deep px-4 py-2 text-xs ring-1 ring-orange/40">{notice}</p> : null}

      {signOpen && !account ? (
        <Dialog.Root open onOpenChange={(next) => { if (!next) setSignOpen(false); }}>
          <Dialog.Portal>
            <div className={dark ? "fy-dark" : undefined}>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/75" />
              <Dialog.Content className="glass-modal fixed inset-x-3 top-8 z-50 max-h-[calc(100dvh-8.5rem)] overflow-y-auto rounded-[28px] outline-none sm:top-1/2 sm:w-[min(100%-2rem,24rem)] sm:-translate-y-1/2 sm:inset-x-auto sm:left-1/2">
                <Dialog.Title className="sr-only">Sign in</Dialog.Title>
                <Dialog.Description className="sr-only">Sign in with Google or email to save deals and sync your DealRadar account.</Dialog.Description>
                <AccountCard
                  account={null}
                  synced={false}
                  syncNote=""
                  onSignedIn={finishSignIn}
                  onSignOut={() => setSignOpen(false)}
                  close
                />
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        </Dialog.Root>
      ) : null}

      {open ? (
        <Dialog.Root open onOpenChange={(next) => { if (!next) setOpenId(null); }}>
          <Dialog.Portal>
            <div className={dark ? "fy-dark" : undefined}>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/75" />
              <Dialog.Content className={`glass-modal mn-plate text-foam fixed inset-x-3 top-1/2 z-50 max-h-[88dvh] -translate-y-1/2 overflow-y-auto rounded-3xl p-4 sm:inset-x-auto sm:left-1/2 sm:w-[min(100%-2rem,42rem)] sm:-translate-x-1/2 sm:p-5 ${dark ? "fy-dark" : ""}`}>
                <Dialog.Title className="sr-only">{open.name}</Dialog.Title>
                <Dialog.Description className="sr-only">Funding, contacts, and pitch for {open.name}.</Dialog.Description>
                <Detail
                  deal={open}
                  kit={account ? kit : emptyKit()}
                  status={account ? (store.status[open.id] ?? "Saved") : "Saved"}
                  note={account ? (store.notes[open.id] ?? "") : ""}
                  saved={Boolean(account && store.saved[open.id])}
                  onBack={() => setOpenId(null)}
                  onSave={() => toggleSaved(open)}
                  onStatus={(status) => setStatus(open, status)}
                  onNote={(note) => noteDeal(open.id, note)}
                  onCopy={() => copy(primaryContact(open), "Copied!", open)}
                  onCopyPitch={() => copy(draftPitch(open, account ? kit : emptyKit()).full, "Copied!")}
                  notePlaceholder={account ? "Saved to your cloud account" : "Sign in to save private notes"}
                  admin={Boolean(isAdmin && adminEdit)}
                  onEdit={() => {
                    setEditing(open);
                    setAdding(true);
                  }}
                  onDelete={() => removeDeal(open.id)}
                />
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        </Dialog.Root>
      ) : null}

      <MeniscusTabBar
        theme={dark ? "dark" : "light"}
        containerRef={pageRef}
        value={dock}
        onChange={(index) => {
          setDock(index);
          setOpenId(null);
          if (index === 0) {
            if (view === "dash") refreshFeed();
            else setView("dash");
          } else if (index === 1) setView("search");
          else if (index === 2) setView("pipeline");
          else setView("profile");
        }}
        items={[
          { id: "home", label: "Home", accent: "#f97316", icon: <Home className="size-5" /> },
          { id: "search", label: "Search", accent: "#22d3ee", icon: <Search className="size-5" /> },
          { id: "saved", label: "Saved", accent: "#34d399", icon: <Bookmark className="size-5" /> },
          { id: "profile", label: "Profile", accent: "#a78bfa", icon: <User className="size-5" /> },
        ]}
      />

      <FilterSheet
        open={filtering}
        draft={draft}
        categories={categories}
        onChange={setDraft}
        onClose={() => setFiltering(false)}
        onApply={() => {
          setFilters(draft);
          setFiltering(false);
        }}
        onReset={() => {
          setDraft(EMPTY_FILTERS);
          setFilters(EMPTY_FILTERS);
          setFiltering(false);
        }}
      />
      <AddDeal
        dark={dark}
        open={adding && isAdmin}
        initial={editing}
        deals={deals}
        showSeed={cloudDeals == null || storedDeals === 0}
        onOpenChange={(next) => {
          setAdding(next);
          if (!next) setEditing(null);
        }}
        onSave={(deal) => {
          saveDeal(deal);
          setEditing(null);
        }}
        onEdit={setEditing}
        onDelete={removeDeal}
        onSeed={publishSeed}
      />
      <SiteSettings
        dark={dark}
        open={siteOpen && isAdmin}
        site={site}
        onOpenChange={setSiteOpen}
        onNotice={flash}
        onSave={(next) => {
          const previous = site;
          setSite(next);
          setBannerClosed(false);
          saveSiteConfig(next)
            .then(() => flash("Site settings saved", 3000))
            .catch((error) => {
              setSite(previous);
              flash(cloudErrorMessage(error), 6000);
            });
        }}
      />
    </div>
  );
}

function AdminPasswordForm({ onNotice }: { onNotice: (message: string, ms?: number) => void }) {
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [current, setCurrent] = useState("");
  const [shown, setShown] = useState(false);
  const [hasPassword, setHasPassword] = useState(false);
  const [needRecent, setNeedRecent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    const auth = browserAuth();
    if (!auth) return;
    return onAuthStateChanged(auth, (user) => setHasPassword(userHasPassword(user)));
  }, []);

  async function submit(useGoogle = false) {
    setError("");
    setInfo("");
    if (next.length < 6) {
      setError("Use a password of at least 6 characters.");
      return;
    }
    if (next !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await setOrChangePassword({ newPassword: next, currentPassword: current, useGoogle });
      const message = result === "set" ? "Password set. You can sign in with email next time." : "Password updated.";
      setInfo(message);
      onNotice(message, 4000);
      setNext("");
      setConfirm("");
      setCurrent("");
      setNeedRecent(false);
      setHasPassword(true);
    } catch (err) {
      const code = err instanceof FirebaseError ? err.code : "";
      if (code === "auth/requires-recent-login") {
        setNeedRecent(true);
        setError("Enter your current password, or re-sign in with Google, then try again.");
      } else if (err instanceof Error && err.message === "not-admin") {
        setError("Only the admin account can set this password.");
      } else {
        setError(authErrorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  }

  const showCurrent = hasPassword || needRecent;
  return (
    <div>
      <h3 className="text-sm font-bold">Admin password</h3>
      <p className="mt-1 text-xs text-foam/55">{hasPassword ? "Change the password for this admin email." : "No password yet. Set one so this account can also sign in with email."}</p>
      <SecretField label="New password" value={next} shown={shown} autoComplete="new-password" onChange={setNext} onToggle={() => setShown((value) => !value)} />
      <SecretField label="Confirm new password" value={confirm} shown={shown} autoComplete="new-password" onChange={setConfirm} onToggle={() => setShown((value) => !value)} />
      {showCurrent ? <SecretField label="Current password" value={current} shown={shown} autoComplete="current-password" onChange={setCurrent} onToggle={() => setShown((value) => !value)} /> : null}
      {error ? <p className="mt-2 text-sm text-amber">{error}</p> : null}
      {info ? <p className="mt-2 text-sm text-mint">{info}</p> : null}
      <button type="button" disabled={busy} onClick={() => void submit(false)} className="mn-cta mt-3 h-10 w-full rounded-full text-sm font-semibold normal-case tracking-normal disabled:opacity-60">
        {hasPassword ? "Change password" : "Set password"}
      </button>
      {needRecent ? (
        <button type="button" disabled={busy} onClick={() => void submit(true)} className="mt-2 h-10 w-full rounded-full border border-emerald/25 text-sm font-semibold disabled:opacity-60">
          Re-sign in with Google
        </button>
      ) : null}
    </div>
  );
}

function SecretField({
  label,
  value,
  onChange,
  shown,
  onToggle,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  shown: boolean;
  onToggle: () => void;
  autoComplete: string;
}) {
  return (
    <label className="mt-3 block text-xs font-semibold tracking-wide text-foam/50 uppercase">
      {label}
      <span className="relative mt-1 block">
        <input
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full rounded-xl border border-emerald/15 bg-deep px-3 pr-11 text-sm font-medium text-foam normal-case"
        />
        <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={onToggle} className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center text-foam/60">
          {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </span>
    </label>
  );
}

function SiteSettings({
  dark,
  open,
  site,
  onOpenChange,
  onSave,
  onNotice,
}: {
  dark: boolean;
  open: boolean;
  site: SiteConfig;
  onOpenChange: (next: boolean) => void;
  onSave: (site: SiteConfig) => void;
  onNotice: (message: string, ms?: number) => void;
}) {
  const [draft, setDraft] = useState(site);
  useEffect(() => {
    if (open) setDraft(site);
  }, [open, site]);
  function set<K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <div className={dark ? "fy-dark" : undefined}>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/75" />
          <Dialog.Content className={`glass-modal mn-plate text-foam fixed inset-x-3 top-1/2 z-50 max-h-[88dvh] -translate-y-1/2 overflow-y-auto rounded-3xl p-5 sm:inset-x-auto sm:left-1/2 sm:w-[min(100%-2rem,32rem)] sm:-translate-x-1/2 ${dark ? "fy-dark" : ""}`}>
            <div className="flex items-start justify-between">
              <Dialog.Title className="text-2xl font-bold">Site settings</Dialog.Title>
              <Dialog.Close className="flex size-11 items-center justify-center" aria-label="Close"><X className="size-5" /></Dialog.Close>
            </div>
            <Dialog.Description className="mt-1 text-sm text-foam/55">These changes go live for every visitor.</Dialog.Description>
            <Field label="Brand name" value={draft.brandName} onChange={(value) => set("brandName", value)} />
            <label className="mt-3 flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={draft.bannerOn} onChange={(event) => set("bannerOn", event.target.checked)} />
              Show announcement banner
            </label>
            <Field label="Banner text" value={draft.bannerText} onChange={(value) => set("bannerText", value)} placeholder="Short announcement" />
            <Field label="Banner link" value={draft.bannerUrl} onChange={(value) => set("bannerUrl", value)} placeholder="https://" />
            <label className="mt-3 block text-xs font-semibold tracking-wide text-foam/50 uppercase">
              Footer about text
              <textarea value={draft.aboutText} onChange={(event) => set("aboutText", event.target.value)} rows={4} className="mt-1 w-full resize-none rounded-xl border border-emerald/15 bg-deep px-3 py-2 text-sm font-medium text-foam normal-case" />
            </label>
            <Field label="X link" value={draft.xUrl} onChange={(value) => set("xUrl", value)} />
            <Field label="Portfolio link" value={draft.portfolioUrl} onChange={(value) => set("portfolioUrl", value)} />
            <Field label="Telegram link" value={draft.telegramUrl} onChange={(value) => set("telegramUrl", value)} />
            <button
              type="button"
              onClick={() => {
                if (!draft.brandName.trim()) return;
                onSave({ ...draft, brandName: draft.brandName.trim() });
                onOpenChange(false);
              }}
              className="mn-cta mt-4 h-11 w-full rounded-full text-sm font-bold"
            >
              Save site settings
            </button>
            <AdminPasswordForm onNotice={onNotice} />
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Brand({ name, containerRef }: { name: string; containerRef: RefObject<HTMLDivElement | null> }) {
  const split = name.trim().toLowerCase() === "dealradar";
  const prox = {
    containerRef,
    fromFontVariationSettings: "'wght' 500",
    toFontVariationSettings: "'wght' 850",
    radius: 80,
    falloff: "exponential" as const,
  };
  return (
    <div className="flex items-center gap-1.5 px-0.5 sm:gap-2 sm:px-1">
      <span className="flex size-8 items-center justify-center rounded-full border border-emerald/50 sm:size-9">
        <svg viewBox="0 0 32 32" className="size-4 sm:size-5" aria-hidden="true">
          <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald" />
          <circle cx="16" cy="16" r="2" fill="currentColor" className="text-emerald" />
        </svg>
      </span>
      <p className="swiss-title font-display text-base font-bold tracking-[-0.025em] sm:text-lg">
        {split ? (
          <>
            <VariableFontCursorProximity {...prox}>Deal</VariableFontCursorProximity>
            <VariableFontCursorProximity {...prox} className="text-emerald">Radar</VariableFontCursorProximity>
          </>
        ) : (
          <VariableFontCursorProximity {...prox}>{name}</VariableFontCursorProximity>
        )}
      </p>
    </div>
  );
}

function FeedBar({
  mode,
  counts,
  shown,
  sortBy,
  spinning,
  containerRef,
  onMode,
  onSort,
  onRefresh,
}: {
  mode: HomeFeed;
  counts: Record<HomeFeed, number>;
  shown: number;
  sortBy: SortMode;
  spinning: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onMode: (mode: HomeFeed) => void;
  onSort: (value: SortMode) => void;
  onRefresh: () => void;
}) {
  const tabs: { id: HomeFeed; label: string }[] = [
    { id: "all", label: `All (${counts.all})` },
    { id: "big", label: `Big Rounds (${counts.big})` },
    { id: "direct", label: `Direct Contact (${counts.direct})` },
    { id: "small", label: `Small Creator (${counts.small})` },
    { id: "saved", label: `Saved (${counts.saved})` },
  ];
  return (
    <div>
      <div className="chip-row flex gap-1.5 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onMode(tab.id)}
            className={`h-8 shrink-0 rounded-full px-3 text-xs font-bold whitespace-nowrap ${mode === tab.id ? "bg-orange text-[#06181e]" : "bg-deep text-foam/80"}`}
          >
            <VariableFontCursorProximity
              containerRef={containerRef}
              fromFontVariationSettings="'wght' 450"
              toFontVariationSettings="'wght' 750"
              radius={65}
              falloff="exponential"
            >
              {tab.label}
            </VariableFontCursorProximity>
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs font-semibold text-foam/70">Showing {shown} {shown === 1 ? "deal" : "deals"}</p>
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="flex h-7 overflow-hidden rounded-full bg-deep">
            {([
              ["foryou", "For You"],
              ["newest", "Newest"],
              ["funding", "Highest $"],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onSort(id)}
                className={`px-2 text-[11px] font-bold whitespace-nowrap ${sortBy === id ? "bg-orange text-[#06181e]" : "text-foam/75"}`}
              >
                <VariableFontCursorProximity
                  containerRef={containerRef}
                  fromFontVariationSettings="'wght' 450"
                  toFontVariationSettings="'wght' 750"
                  radius={65}
                  falloff="exponential"
                >
                  {label}
                </VariableFontCursorProximity>
              </button>
            ))}
          </div>
          <button type="button" aria-label="Refresh feed" onClick={onRefresh} className="grid size-7 place-items-center rounded-full bg-deep text-foam/80">
            <RefreshCw className={`size-3.5 ${spinning ? "motion-safe:animate-spin" : ""}`} />
          </button>
        </div>
      </div>
    </div>
  );
}

function SortPills({ value, onChange }: { value: SortMode; onChange: (value: "newest" | "funding") => void }) {
  const options = [
    ["newest", "Newest"],
    ["funding", "Highest funding"],
  ] as const;
  return (
    <div className="mt-3 flex gap-2">
      {options.map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={`h-8 rounded-full px-3 text-xs font-bold ${value === id ? "bg-orange text-[#06181e]" : "bg-deep text-foam/75"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Freshness({ deal }: { deal: Deal }) {
  const funded = freshnessLabel(deal.date);
  const due = deal.deadline?.trim();
  if (!funded && !due) return null;
  return (
    <>
      {funded ? <span className="rounded-full bg-deep px-2 py-0.5 text-[11px] font-semibold">{funded}</span> : null}
      {due ? <span className="rounded-full bg-amber/15 px-2 py-0.5 text-[11px] font-semibold text-amber">Deadline {due}</span> : null}
    </>
  );
}

const DealGrid = memo(function DealGrid({
  deals,
  saved,
  editing,
  confirmId,
  onOpen,
  onSave,
  onCopy,
  onPin,
  onEditDeal,
  onAskDelete,
  onDelete,
}: {
  deals: Deal[];
  saved: Record<string, boolean>;
  editing?: boolean;
  confirmId?: string | null;
  onOpen: (id: string) => void;
  onSave: (deal: Deal) => void;
  onCopy: (deal: Deal) => void;
  onPin?: (deal: Deal) => void;
  onEditDeal?: (deal: Deal) => void;
  onAskDelete?: (id: string | null) => void;
  onDelete?: (id: string) => void;
}) {
  if (deals.length === 0) return <p className="py-16 text-center text-sm text-foam/50">No project matches.</p>;
  return (
    <ul className="mt-3 grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
      {deals.map((deal, index) => (
        <li key={deal.id} className="min-w-0">
          <DealCard
            deal={deal}
            saved={Boolean(saved[deal.id])}
            eager={index < 2}
            editing={editing}
            confirming={confirmId === deal.id}
            onOpen={onOpen}
            onSave={onSave}
            onCopy={onCopy}
            onPin={onPin}
            onEditDeal={onEditDeal}
            onAskDelete={onAskDelete}
            onDelete={onDelete}
          />
        </li>
      ))}
    </ul>
  );
});

const DealCard = memo(function DealCard({
  deal,
  saved,
  eager,
  editing,
  confirming,
  onOpen,
  onSave,
  onCopy,
  onPin,
  onEditDeal,
  onAskDelete,
  onDelete,
}: {
  deal: Deal;
  saved: boolean;
  eager?: boolean;
  editing?: boolean;
  confirming?: boolean;
  onOpen: (id: string) => void;
  onSave: (deal: Deal) => void;
  onCopy: (deal: Deal) => void;
  onPin?: (deal: Deal) => void;
  onEditDeal?: (deal: Deal) => void;
  onAskDelete?: (id: string | null) => void;
  onDelete?: (id: string) => void;
}) {
  const funded = freshnessLabel(deal.date);
  return (
    <article className="deal-card mn-plate mn-lift min-w-0 cursor-pointer overflow-hidden rounded-2xl p-3" onClick={() => onOpen(deal.id)}>
      {editing ? (
        <div className="mb-2 flex items-center justify-end gap-1">
          <button type="button" aria-label={deal.pinned ? "Unpin deal" : "Pin deal"} onClick={(event) => { event.stopPropagation(); onPin?.(deal); }} className={`grid size-8 place-items-center rounded-full ${deal.pinned ? "bg-orange text-[#06181e]" : "bg-deep text-foam"}`}>
            <Pin className="size-3.5" fill={deal.pinned ? "currentColor" : "none"} />
          </button>
          <button type="button" aria-label="Edit deal" onClick={(event) => { event.stopPropagation(); onEditDeal?.(deal); }} className="grid size-8 place-items-center rounded-full bg-deep text-foam">
            <Pencil className="size-3.5" />
          </button>
          {confirming ? (
            <>
              <button type="button" onClick={(event) => { event.stopPropagation(); onDelete?.(deal.id); }} className="h-8 rounded-full bg-amber px-2 text-[11px] font-bold text-[#06181e]">Confirm</button>
              <button type="button" onClick={(event) => { event.stopPropagation(); onAskDelete?.(null); }} className="h-8 rounded-full bg-deep px-2 text-[11px] font-bold">Cancel</button>
            </>
          ) : (
            <button type="button" aria-label="Delete deal" onClick={(event) => { event.stopPropagation(); onAskDelete?.(deal.id); }} className="grid size-8 place-items-center rounded-full bg-deep text-foam">
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
      ) : null}
      <div className="flex items-center gap-2">
        <Logo deal={deal} eager={eager} className="size-10 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="swiss-title truncate font-display text-[15px] font-bold tracking-[-0.025em]">{deal.name}</p>
          <p className="truncate text-xs text-foam/70">@{deal.handle}</p>
        </div>
        <span className="shrink-0 rounded-full bg-emerald/15 px-2 py-1 text-xs font-bold tabular-nums text-mint">{deal.amount}</span>
        <button
          type="button"
          aria-label={saved ? "Remove bookmark" : "Bookmark"}
          aria-pressed={saved}
          onClick={(event) => {
            event.stopPropagation();
            onSave(deal);
          }}
          className={`grid size-8 shrink-0 place-items-center rounded-full ${saved ? "bg-orange text-[#06181e]" : "bg-deep text-foam"}`}
        >
          <Bookmark className="size-4" fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="mt-2 flex items-center gap-2 overflow-hidden text-[11px] whitespace-nowrap text-foam/70">
        <span className="font-bold tracking-[0.12em] text-foam/85 uppercase">{deal.category}</span>
        {funded ? <span>{funded}</span> : null}
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Eye className="size-3" />
          {followersLabel(deal.followers)}
        </span>
        {isApproachable(deal) ? <span className="rounded-full bg-orange/15 px-1.5 py-0.5 font-bold text-orange">Small Creator</span> : null}
        {deal.pinned ? <span className="rounded-full bg-orange/15 px-1.5 py-0.5 font-bold text-orange">Pinned</span> : null}
      </div>
      <div className="mt-2 h-[116px] overflow-hidden rounded-xl md:h-[140px]">
        <Banner deal={deal} eager={eager} fill />
      </div>
      <p className="deal-summary mt-2 text-sm">{deal.summary}</p>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-xs font-semibold text-foam/75">{deal.roundType}</span>
        <button type="button" onClick={(event) => { event.stopPropagation(); onCopy(deal); }} className="swiss-kicker mn-cta h-8 shrink-0 rounded-full px-3 text-[11px] font-bold uppercase tracking-[0.12em]">
          Copy Contact
        </button>
      </div>
    </article>
  );
});

function Detail({
  deal,
  kit,
  status,
  note,
  saved,
  onBack,
  onSave,
  onStatus,
  onNote,
  onCopy,
  onCopyPitch,
  notePlaceholder,
  admin,
  onEdit,
  onDelete,
}: {
  deal: Deal;
  kit: Kit;
  status: Status;
  note: string;
  saved: boolean;
  onBack: () => void;
  onSave: () => void;
  onStatus: (status: Status) => void;
  onNote: (note: string) => void;
  onCopy: () => void;
  onCopyPitch: () => void;
  notePlaceholder: string;
  admin?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const pitch = draftPitch(deal, kit);
  const site = safeHttp(deal.website);
  const source = safeHttp(deal.sourceUrl);
  const telegramHref = linkHref(deal.telegram);
  const rows = [
    deal.website ? ["Website", site || deal.website] : null,
    ["X profile", `@${deal.handle}`],
    deal.email ? ["Email", deal.email] : null,
    deal.telegram ? ["Telegram", telegramHref || deal.telegram] : null,
    source ? ["Source", "Announcement"] : ["Source", "Official X"],
  ].filter((row): row is [string, string] => Boolean(row));
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={onBack} className="inline-flex h-11 items-center gap-1 text-sm font-semibold">
          <ChevronLeft className="size-4" /> Back
        </button>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Save" aria-pressed={saved} onClick={onSave} className="flex size-11 items-center justify-center">
            <Bookmark className="size-4" fill={saved ? "currentColor" : "none"} />
          </button>
          <button type="button" onClick={onCopy} className="swiss-kicker mn-cta h-10 rounded-full px-3 text-[11px] font-bold uppercase tracking-[0.12em]">
            Copy Contact
          </button>
          {admin ? (
            <>
              <button type="button" onClick={onEdit} className="h-10 rounded-full px-3 text-xs font-semibold text-foam/80">Edit</button>
              <button type="button" onClick={onDelete} className="h-10 rounded-full px-3 text-xs font-semibold text-amber">Delete</button>
            </>
          ) : null}
        </div>
      </div>
      <div className="relative mt-3 overflow-hidden rounded-2xl">
        <Banner deal={deal} eager />
      </div>
      <div className="mt-4 flex items-start gap-3">
        <Logo deal={deal} eager className="size-16 shrink-0 rounded-2xl border border-foam/25" />
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-bold tracking-[-0.025em] text-foam">{deal.name}</h1>
          <p className="truncate text-sm text-foam/70">@{deal.handle}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1">
            <span className="rounded-full bg-deep px-2 py-0.5 text-[11px]">{deal.category}</span>
            <span className="rounded-full bg-emerald/15 px-2 py-0.5 text-[11px] font-medium tabular-nums text-mint">{deal.amount}</span>
            <Freshness deal={deal} />
          </div>
        </div>
      </div>
      <p className="deal-summary mt-3 text-sm">{deal.summary}</p>
      <div className="mt-4 grid grid-cols-1 gap-2 text-center text-xs min-[420px]:grid-cols-3">
        <Stat label="Funding stage" value={deal.roundType} />
        <Stat label="Funded" value={deal.date || "Not listed"} />
        <Stat label="X followers" value={followersLabel(deal.followers)} />
      </div>
      <p className="mt-3 text-sm font-semibold">{deal.roundLabel}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a className="inline-flex h-10 items-center rounded-full bg-deep px-3 text-xs font-semibold text-mint" href={xUrl(deal.handle)} target="_blank" rel="noreferrer">X profile</a>
        {deal.email ? <a className="inline-flex h-10 items-center rounded-full bg-deep px-3 text-xs font-semibold text-mint" href={`mailto:${deal.email}`}>{deal.email}</a> : null}
        {telegramHref ? <a className="inline-flex h-10 items-center rounded-full bg-deep px-3 text-xs font-semibold text-mint" href={telegramHref} target="_blank" rel="noreferrer">Telegram</a> : null}
        {site ? <a className="inline-flex h-10 items-center rounded-full bg-deep px-3 text-xs font-semibold text-mint" href={site} target="_blank" rel="noreferrer">Website</a> : null}
        {source ? <a className="inline-flex h-10 items-center rounded-full bg-deep px-3 text-xs font-semibold text-mint" href={source} target="_blank" rel="noreferrer">Announcement</a> : <a className="inline-flex h-10 items-center rounded-full bg-deep px-3 text-xs font-semibold text-mint" href={xUrl(deal.handle)} target="_blank" rel="noreferrer">Official X</a>}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section>
          <h2 className="text-sm font-bold">Deal details</h2>
          <ul className="mt-2 space-y-2 text-sm">
            {rows.map(([label, value]) => (
              <li key={label} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-emerald" />
                <span>
                  <span className="text-foam/50">{label}: </span>
                  {label === "X profile" || (label === "Source" && value === "Official X") ? (
                    <a className="text-mint" href={xUrl(deal.handle)} target="_blank" rel="noreferrer">{value}</a>
                  ) : label === "Website" && site ? (
                    <a className="text-mint" href={site} target="_blank" rel="noreferrer">{site.replace(/^https?:\/\//, "")}</a>
                  ) : label === "Source" && source ? (
                    <a className="text-mint" href={source} target="_blank" rel="noreferrer">Open announcement</a>
                  ) : label === "Telegram" && telegramHref ? (
                    <a className="text-mint" href={telegramHref} target="_blank" rel="noreferrer">{telegramHref.replace(/^https?:\/\//, "")}</a>
                  ) : (
                    value
                  )}
                </span>
              </li>
            ))}
          </ul>
          {deal.caution ? <p className="mt-2 text-sm text-amber">{deal.caution}</p> : null}
        </section>
        <section>
          <h2 className="text-sm font-bold">Timeline</h2>
          <p className="mt-2 flex items-center gap-2 text-sm">
            <span className="size-2 rounded-full bg-orange" />
            {deal.date ? `Announced ${deal.date}` : "Announce date not on this card"}
          </p>
        </section>
      </div>
      <p className="mt-4 rounded-xl bg-deep px-3 py-2 text-xs text-foam/70">Be genuine. Keep it short and professional.</p>
      <div className="mn-plate mt-3 rounded-2xl p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-bold tracking-wide text-foam/50 uppercase">Pitch</p>
          <button type="button" onClick={onCopyPitch} className="swiss-kicker mn-cta inline-flex h-9 items-center gap-1 rounded-full px-3 text-[11px] font-bold uppercase tracking-[0.12em]">
            <Copy className="size-3.5" /> Copy Pitch
          </button>
        </div>
        <p className="text-sm whitespace-pre-wrap">{pitch.body}</p>
      </div>
      <div className="mt-3">
        <p className="swiss-kicker text-[11px] font-bold uppercase tracking-[0.12em]">Pipeline</p>
        <div className="mt-2 flex flex-wrap gap-2">
        {STATUSES.map((step) => (
          <button key={step} type="button" onClick={() => onStatus(step)} className={`h-9 rounded-full px-3 text-xs font-bold ${status === step ? "bg-orange text-[#06181e]" : "bg-deep text-foam/75"}`}>
            {STATUS_LABEL[step]}
          </button>
        ))}
        </div>
      </div>
      <button
        type="button"
        disabled={status === "Won"}
        onClick={() => onStatus(NEXT[status])}
        className="mn-cta mt-3 h-11 rounded-full px-4 text-sm font-bold disabled:opacity-50"
      >
        {status === "Won" ? "Won" : `Mark ${STATUS_LABEL[NEXT[status]]}`}
      </button>
      <label className="mt-3 block text-sm">
        Notes
        <textarea value={note} onChange={(event) => onNote(event.target.value)} rows={2} placeholder={notePlaceholder} className="mt-1 w-full resize-none rounded-xl border border-emerald/15 bg-lagoon px-3 py-2" />
      </label>
      <p className="mt-4 text-xs text-foam/55">Verify official handles before pitching — never pay upfront or connect a wallet.</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="mn-plate rounded-xl px-2 py-2">
      <p className="text-foam/45">{label}</p>
      <p className="mt-1 text-sm font-medium tabular-nums text-foam">{value}</p>
    </div>
  );
}

function SavedDesk({
  deals,
  status,
  onBrowse,
  onOpen,
  onStatus,
  onCopy,
  onPitch,
  onUnsave,
}: {
  deals: Deal[];
  status: Record<string, Status>;
  onBrowse: () => void;
  onOpen: (id: string) => void;
  onStatus: (deal: Deal, status: Status) => void;
  onCopy: (deal: Deal) => void;
  onPitch: (deal: Deal) => void;
  onUnsave: (deal: Deal) => void;
}) {
  const [stage, setStage] = useState<"All" | "Saved" | "Pitched" | "Replied" | "Won">("All");
  if (deals.length === 0) {
    return (
      <div className="mx-auto mt-8 w-full max-w-md">
        <div className="mn-plate rounded-[22px] px-5 py-8 text-center">
          <p className="text-lg font-bold tracking-[-0.025em]">No saved deals yet</p>
          <p className="swiss-body mt-2 text-sm">Tap the bookmark icon on any deal in the feed to save it here and track your outreach.</p>
          <button type="button" onClick={onBrowse} className="mn-cta mt-4 h-10 rounded-full px-4 text-sm font-bold">
            Browse Feed
          </button>
        </div>
      </div>
    );
  }
  const filters = ["All", "Saved", "Pitched", "Replied", "Won"] as const;
  const rows = stage === "All" ? deals : deals.filter((deal) => (status[deal.id] ?? "Saved") === stage);
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Saved</h1>
      <p className="swiss-body text-sm">Only the deals you bookmarked. Stage updates sync to your account.</p>
      <div className="chip-row mt-4 flex gap-1.5 overflow-x-auto">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setStage(item)}
            className={`h-8 shrink-0 rounded-full px-3 text-xs font-bold ${stage === item ? "bg-orange text-[#06181e]" : "bg-deep text-foam/80"}`}
          >
            {item}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="mt-6 text-center text-sm text-foam/60">No saved deals in {stage}.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((deal) => {
            const current = status[deal.id] ?? "Saved";
            return (
              <li key={deal.id} className="mn-plate rounded-2xl p-3">
                <button type="button" onClick={() => onOpen(deal.id)} className="flex w-full items-center gap-2 text-left">
                  <Logo deal={deal} className="size-10 shrink-0 rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{deal.name}</span>
                    <span className="block truncate text-xs text-foam/60">@{deal.handle}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold tabular-nums text-mint">{deal.amount}</span>
                </button>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Outreach status for ${deal.name}`}
                    value={current}
                    onChange={(event) => onStatus(deal, event.target.value as Status)}
                    className={`h-8 rounded-full px-2 text-xs font-bold ${PILL[current]}`}
                  >
                    {STATUSES.map((step) => (
                      <option key={step} value={step}>{STATUS_LABEL[step]}</option>
                    ))}
                  </select>
                  <button type="button" onClick={() => onCopy(deal)} className="h-8 rounded-full bg-deep px-3 text-[11px] font-bold uppercase tracking-[0.08em]">
                    Copy Contact
                  </button>
                  <button type="button" onClick={() => onPitch(deal)} className="h-8 rounded-full bg-deep px-3 text-[11px] font-bold uppercase tracking-[0.08em]">
                    Copy Pitch
                  </button>
                  <button type="button" onClick={() => onUnsave(deal)} className="ml-auto grid size-8 place-items-center rounded-full bg-orange text-[#06181e]" aria-label={`Remove ${deal.name} bookmark`}>
                    <Bookmark className="size-4" fill="currentColor" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function AboutFooter({ site, containerRef, onNavigate }: { site: SiteConfig; containerRef: RefObject<HTMLDivElement | null>; onNavigate: (view: View) => void }) {
  const highlights = [
    { title: "Verified Sources", body: "Every deal links back to its official announcement and X profile." },
    { title: "Creator-First Filters", body: "Filter by funding size, niche, and small-creator friendliness." },
    { title: "Live Pipeline", body: "Save deals, copy tailored pitches, and track outreach in real time." },
  ];
  const links = [
    ["Home", "dash"],
    ["Search", "search"],
    ["Saved", "pipeline"],
    ["Profile", "profile"],
  ] as const;
  return (
    <div className="mt-10">
      <section className="mn-plate rounded-[22px] p-4 sm:p-5">
        <p className="swiss-kicker text-[11px] font-bold uppercase tracking-[0.12em] text-mint">About DealRadar</p>
        <p className="swiss-body mt-2 max-w-2xl text-sm">{site.aboutText}</p>
        <p className="mt-3 text-sm font-semibold">
          Curated by{" "}
          <a className="text-mint underline-offset-2 hover:underline" href="https://x.com/Moneyz0x" target="_blank" rel="noreferrer">
            @Moneyz0x
          </a>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className="rounded-full bg-deep px-3 py-1.5 text-xs font-semibold text-mint" href="https://blog.colosseum.com/announcing-colosseums-accelerator-cohort-6/" target="_blank" rel="noreferrer">
            Colosseum Cohort 6
          </a>
          <a className="rounded-full bg-deep px-3 py-1.5 text-xs font-semibold text-mint" href="https://freedom.baby/freedom-browser-raises-410k.html" target="_blank" rel="noreferrer">
            Freedom Browser Pre-Seed
          </a>
        </div>
        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {highlights.map((item) => (
            <li key={item.title} className="rounded-2xl border border-emerald/15 px-3 py-3">
              <p className="text-sm font-bold">{item.title}</p>
              <p className="swiss-body mt-1 text-sm">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>
      <footer className="mt-6">
        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <p className="text-lg font-bold tracking-[-0.025em]">
              {site.brandName.trim().toLowerCase() === "dealradar" ? <>Deal<span className="text-emerald">Radar</span></> : site.brandName}
            </p>
            <p className="swiss-body mt-1 text-sm">Web3 Creator Deal Radar</p>
          </div>
          <div className="grid grid-cols-2 gap-6 md:contents">
            <nav className="flex flex-col items-start gap-2" aria-label="Footer">
              <p className="swiss-kicker text-[11px] font-bold uppercase tracking-[0.12em] text-foam/45">Explore</p>
              {links.map(([label, next]) => (
                <button key={next} type="button" onClick={() => onNavigate(next)} className="text-sm font-semibold text-foam/80">
                  <VariableFontCursorProximity containerRef={containerRef} fromFontVariationSettings="'wght' 350" toFontVariationSettings="'wght' 800" radius={70} falloff="exponential">
                    {label}
                  </VariableFontCursorProximity>
                </button>
              ))}
            </nav>
            <div className="flex flex-col items-start gap-2">
              <p className="swiss-kicker text-[11px] font-bold uppercase tracking-[0.12em] text-foam/45">Connect</p>
              <a className="text-sm font-semibold text-foam/80" href={site.xUrl} target="_blank" rel="noreferrer">
                <VariableFontCursorProximity containerRef={containerRef} fromFontVariationSettings="'wght' 350" toFontVariationSettings="'wght' 800" radius={70} falloff="exponential">X · @Moneyz0x</VariableFontCursorProximity>
              </a>
              <a className="text-sm font-semibold text-foam/80" href={site.portfolioUrl} target="_blank" rel="noreferrer">
                <VariableFontCursorProximity containerRef={containerRef} fromFontVariationSettings="'wght' 350" toFontVariationSettings="'wght' 800" radius={70} falloff="exponential">Portfolio</VariableFontCursorProximity>
              </a>
              <a className="text-sm font-semibold text-foam/80" href={site.telegramUrl} target="_blank" rel="noreferrer">
                <VariableFontCursorProximity containerRef={containerRef} fromFontVariationSettings="'wght' 350" toFontVariationSettings="'wght' 800" radius={70} falloff="exponential">Telegram</VariableFontCursorProximity>
              </a>
            </div>
          </div>
        </div>
        <p className="mt-5 border-t border-emerald/20 pt-3 text-xs text-foam/55">© 2026 {site.brandName} · Public funding data only. Always DYOR.</p>
      </footer>
    </div>
  );
}

function FilterSheet({
  open,
  draft,
  categories,
  onChange,
  onClose,
  onApply,
  onReset,
}: {
  open: boolean;
  draft: Filters;
  categories: string[];
  onChange: (filters: Filters) => void;
  onClose: () => void;
  onApply: () => void;
  onReset: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/70" onClick={onClose}>
      <div className="glass-modal mn-plate h-full w-[min(100%,20rem)] overflow-y-auto p-4" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Filter deals</h2>
          <button type="button" aria-label="Close filters" onClick={onClose} className="flex size-11 items-center justify-center"><X className="size-5" /></button>
        </div>
        <p className="mt-4 text-xs font-semibold tracking-wide text-foam/50 uppercase">Categories</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {["All", ...categories].map((item) => (
            <button key={item} type="button" onClick={() => onChange({ ...draft, category: item })} className={`h-9 rounded-full px-3 text-xs font-bold ${draft.category === item ? "bg-orange text-white" : "bg-deep text-foam"}`}>
              {item}
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs font-semibold tracking-wide text-foam/50 uppercase">Funding stage</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {["All", ...ROUNDS].map((item) => (
            <button key={item} type="button" onClick={() => onChange({ ...draft, round: item })} className={`h-9 rounded-full px-3 text-xs font-bold ${draft.round === item ? "bg-orange text-white" : "bg-deep text-foam"}`}>
              {item}
            </button>
          ))}
        </div>
        <label className="mt-4 block text-xs font-semibold tracking-wide text-foam/50 uppercase">
          Followers
          <select value={draft.band} onChange={(event) => onChange({ ...draft, band: event.target.value as Band })} className="mt-2 h-11 w-full rounded-xl border border-emerald/15 bg-deep px-3 text-sm font-medium text-foam normal-case">
            <option value="all">0 – 6K</option>
            <option value="0-1">0 – 1K</option>
            <option value="1-3">1K – 3K</option>
            <option value="3-6">3K – 6K</option>
          </select>
        </label>
        <div className="mt-6 flex gap-2">
          <button type="button" onClick={onReset} className="h-11 flex-1 rounded-xl border border-emerald/20 text-sm font-bold">Reset</button>
          <button type="button" onClick={onApply} className="mn-cta h-11 flex-1 rounded-xl text-sm font-bold">Apply</button>
        </div>
      </div>
    </div>
  );
}

function SignGate({ onSignedIn }: { onSignedIn: () => void }) {
  return (
    <div className="mx-auto w-full max-w-sm">
      <AccountCard account={null} synced={false} syncNote="" onSignedIn={onSignedIn} onSignOut={() => undefined} />
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5 shrink-0" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.3 35.1 26.8 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.4-2.4 4.4-4.5 5.8l6.3 5.3C41.4 37.2 44 31.4 44 24c0-1.3-.1-2.7-.4-3.5z" />
    </svg>
  );
}

function AccountCard({
  account,
  synced,
  syncNote,
  onSignedIn,
  onSignOut,
  close = false,
  onAdd,
}: {
  account: { name: string; email: string; photo: string } | null;
  synced: boolean;
  syncNote: string;
  onSignedIn?: () => void;
  onSignOut: () => void;
  close?: boolean;
  onAdd?: () => void;
}) {
  const [mode, setMode] = useState<"signin" | "create">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  async function google() {
    setError("");
    setInfo("");
    setBusy(true);
    try {
      await signInWithGoogle();
      onSignedIn?.();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function submitEmail() {
    setError("");
    setInfo("");
    if (!email.trim() || !password) {
      setError("Email and password are both required.");
      return;
    }
    if (password.length < 6) {
      setError("Use a password of at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "create") await createEmailAccount(email, password, name);
      else await signInWithEmail(email, password);
      onSignedIn?.();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Enter your email, then tap Forgot.");
      return;
    }
    setBusy(true);
    try {
      await sendResetEmail(email);
      setInfo("Password reset link sent to your email.");
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  if (account) {
    return (
      <section className="account-glass rounded-[22px] p-4">
        <div className="flex items-start gap-3">
          <Avatar className="size-12 rounded-full" src={account.photo} label={account.name || account.email || "A"} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold">{account.name || "Signed in"}</p>
            <p className="truncate text-sm text-foam/70">{account.email}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${synced ? "bg-emerald/15 text-mint" : "bg-deep text-foam/70"}`}>
                {synced ? "Synced live to your cloud account" : syncNote || "Syncing…"}
              </span>
              {isCloudAdmin(account.email) ? (
                <span className="rounded-full bg-orange/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-orange">Admin</span>
              ) : null}
            </div>
          </div>
          <button type="button" onClick={onSignOut} className="shrink-0 text-xs font-semibold text-foam/55 hover:text-foam">
            Sign out
          </button>
        </div>
        {onAdd ? (
          <button type="button" onClick={onAdd} className="mn-cta mt-3 inline-flex h-10 items-center gap-1 rounded-full px-3 text-[11px] font-bold uppercase tracking-[0.12em]">
            <Plus className="size-3.5" /> Add Deal
          </button>
        ) : null}
      </section>
    );
  }
  return (
    <section className={`account-glass relative w-full rounded-[22px] p-4 ${close ? "glass-modal" : ""}`}>
      {close ? (
        <Dialog.Close className="absolute top-3 right-3 grid size-8 place-items-center rounded-full text-foam/70" aria-label="Close">
          <X className="size-4" />
        </Dialog.Close>
      ) : null}
      <h2 className={`text-xl font-bold tracking-[-0.025em] ${close ? "pr-8" : ""}`}>{mode === "create" ? "Create account" : "Sign in"}</h2>
      <p className="mt-1 text-sm text-foam/55">Save deals and sync your media kit.</p>
      <button type="button" disabled={busy} onClick={() => void google()} className="google-btn mt-4 flex h-11 w-full items-center justify-center gap-2.5 rounded-full text-sm font-semibold disabled:opacity-60">
        <GoogleMark />
        Continue with Google
      </button>
      <div className="my-3 flex items-center gap-3 text-xs text-foam/40">
        <span className="h-px flex-1 bg-emerald/20" />
        or
        <span className="h-px flex-1 bg-emerald/20" />
      </div>
      {mode === "create" ? (
        <input value={name} autoComplete="name" placeholder="Name" onChange={(event) => setName(event.target.value)} className="mb-2 h-11 w-full rounded-xl border border-emerald/15 bg-deep px-3 text-sm text-foam" />
      ) : null}
      <input type="email" autoComplete="email" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-11 w-full rounded-xl border border-emerald/15 bg-deep px-3 text-sm text-foam" />
      <input type="password" autoComplete={mode === "create" ? "new-password" : "current-password"} placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-emerald/15 bg-deep px-3 text-sm text-foam" />
      {mode === "signin" ? (
        <div className="mt-1.5 flex justify-end">
          <button type="button" disabled={busy} onClick={() => void resetPassword()} className="text-xs font-semibold text-foam/55">
            Forgot password?
          </button>
        </div>
      ) : null}
      {error ? <p className="mt-2 text-sm text-amber">{error}</p> : null}
      {info ? <p className="mt-2 text-sm text-mint">{info}</p> : null}
      <button type="button" disabled={busy} onClick={() => void submitEmail()} className="mn-cta mt-3 h-11 w-full rounded-full text-sm font-semibold normal-case tracking-normal disabled:opacity-60">
        {mode === "create" ? "Create account" : "Sign in"}
      </button>
      <p className="mt-3 text-center text-xs text-foam/55">
        {mode === "signin" ? (
          <>
            No account?{" "}
            <button type="button" onClick={() => { setMode("create"); setError(""); setInfo(""); }} className="font-semibold text-foam">
              Create one
            </button>
          </>
        ) : (
          <>
            Have an account?{" "}
            <button type="button" onClick={() => { setMode("signin"); setError(""); setInfo(""); }} className="font-semibold text-foam">
              Sign in
            </button>
          </>
        )}
      </p>
    </section>
  );
}

function Profile({
  kit,
  account,
  synced,
  dark,
  savedDeals,
  onSignOut,
  onSave,
  onCopy,
  onNotice,
  onAdd,
  onOpen,
  onExport,
  onReset,
}: {
  kit: Kit;
  account: { name: string; email: string; photo: string };
  synced: boolean;
  dark: boolean;
  savedDeals: Deal[];
  onSignOut: () => void;
  onSave: (kit: Kit) => void;
  onCopy: (text: string) => void;
  onNotice: (message: string, ms?: number) => void;
  onAdd?: () => void;
  onOpen: (id: string) => void;
  onExport: () => void;
  onReset: () => void;
}) {
  const [tab, setTab] = useState<"saved" | "settings">("saved");
  const [editing, setEditing] = useState(false);
  const handle = kit.handle.trim();
  const name = kit.name.trim() || account.name || "Signed in";
  const line = handle ? (handle.startsWith("@") ? handle : `@${handle}`) : account.email;
  const admin = isCloudAdmin(account.email);
  return (
    <div className="mx-auto w-full max-w-lg">
      <section className="account-glass rounded-[22px] p-4">
        <div className="flex items-start gap-3">
          <Avatar className="size-12 rounded-full" src={account.photo || kit.avatar} label={name} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold">{name}</p>
            <p className="truncate text-sm text-foam/60">{line}</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-foam/70">
              <span className={`size-1.5 rounded-full ${synced ? "bg-mint" : "bg-foam/30"}`} />
              {synced ? "Synced" : "Syncing"}
            </p>
          </div>
          <button type="button" onClick={onSignOut} className="shrink-0 text-xs font-semibold text-foam/55">
            Sign out
          </button>
        </div>
        {admin ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-orange/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-orange">Admin</span>
            {onAdd ? (
              <button type="button" onClick={onAdd} className="inline-flex h-8 items-center gap-1 rounded-full border border-emerald/30 px-3 text-xs font-semibold">
                <Plus className="size-3.5" /> Add Deal
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => setEditing(true)} className="h-10 flex-1 rounded-full border border-emerald/25 text-sm font-semibold">
            Edit profile
          </button>
          <button
            type="button"
            onClick={() => {
              const text = kitSummary(kit);
              if (!text) return;
              onCopy(text);
            }}
            className="mn-cta h-10 flex-1 rounded-full text-sm font-semibold normal-case tracking-normal"
          >
            Copy media kit
          </button>
        </div>
      </section>
      <div className="mt-4 grid grid-cols-2 rounded-full bg-deep p-1">
        {(["saved", "settings"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`h-9 rounded-full text-sm font-semibold ${tab === item ? "bg-orange text-[#06181e]" : "text-foam/70"}`}
          >
            {item === "saved" ? "Saved" : "Settings"}
          </button>
        ))}
      </div>
      {tab === "saved" ? (
        savedDeals.length === 0 ? (
          <p className="mt-4 text-sm text-foam/55">No saved deals yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {savedDeals.map((deal) => (
              <li key={deal.id}>
                <button type="button" onClick={() => onOpen(deal.id)} className="account-glass flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left">
                  <Logo deal={deal} className="size-9 rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{deal.name}</span>
                    <span className="block truncate text-xs text-foam/55">@{deal.handle.replace(/^@/, "")}</span>
                  </span>
                  <span className="shrink-0 text-xs font-medium tabular-nums text-mint">{deal.amount}</span>
                </button>
              </li>
            ))}
          </ul>
        )
      ) : (
        <>
        <section className="account-glass mt-3 overflow-hidden rounded-[22px]">
          <button type="button" onClick={onExport} className="flex h-12 w-full items-center px-4 text-left text-sm font-semibold">
            Export data (.json)
          </button>
          <button type="button" onClick={onReset} className="flex h-12 w-full items-center border-t border-emerald/15 px-4 text-left text-sm font-semibold text-amber">
            Reset pipeline
          </button>
        </section>
        {admin ? (
          <div className="account-glass mt-3 rounded-[22px] p-4">
            <AdminPasswordForm onNotice={onNotice} />
          </div>
        ) : null}
        </>
      )}
      {editing ? (
        <EditKit
          dark={dark}
          kit={kit}
          onClose={() => setEditing(false)}
          onSave={(next) => {
            onSave(next);
            setEditing(false);
          }}
        />
      ) : null}
    </div>
  );
}

function EditKit({ dark, kit, onClose, onSave }: { dark: boolean; kit: Kit; onClose: () => void; onSave: (kit: Kit) => void }) {
  const [draft, setDraft] = useState(kit);
  const fields: { key: keyof Kit; placeholder: string; area?: boolean }[] = [
    { key: "name", placeholder: "Display name" },
    { key: "handle", placeholder: "X handle" },
    { key: "portfolio", placeholder: "Portfolio URL" },
    { key: "telegram", placeholder: "Telegram" },
    { key: "bio", placeholder: "Niche / bio", area: true },
    { key: "avatar", placeholder: "Avatar URL" },
  ];
  return (
    <Dialog.Root open onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <div className={dark ? "fy-dark" : undefined}>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/75" />
          <Dialog.Content className="account-glass glass-modal fixed inset-x-3 top-8 z-50 max-h-[calc(100dvh-8.5rem)] overflow-y-auto rounded-[28px] p-4 outline-none sm:inset-x-auto sm:top-1/2 sm:w-[min(100%-2rem,24rem)] sm:-translate-y-1/2 sm:left-1/2">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-bold">Edit profile</Dialog.Title>
              <Dialog.Close className="grid size-8 place-items-center" aria-label="Close"><X className="size-4" /></Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">Update your media kit. It saves to your cloud account.</Dialog.Description>
            {fields.map((field) =>
              field.area ? (
                <textarea key={field.key} value={draft[field.key]} rows={3} placeholder={field.placeholder} onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })} className="mt-2 w-full resize-none rounded-xl border border-emerald/15 bg-deep px-3 py-2 text-sm text-foam" />
              ) : (
                <input key={field.key} value={draft[field.key]} placeholder={field.placeholder} onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })} className="mt-2 h-11 w-full rounded-xl border border-emerald/15 bg-deep px-3 text-sm text-foam" />
              ),
            )}
            <button type="button" onClick={() => onSave(draft)} className="mn-cta mt-4 h-11 w-full rounded-full text-sm font-semibold normal-case tracking-normal">
              Save
            </button>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function AddDeal({
  dark,
  open,
  initial,
  deals,
  showSeed,
  onOpenChange,
  onSave,
  onEdit,
  onDelete,
  onSeed,
}: {
  dark: boolean;
  open: boolean;
  initial: Deal | null;
  deals: Deal[];
  showSeed: boolean;
  onOpenChange: (next: boolean) => void;
  onSave: (deal: Deal) => void;
  onEdit: (deal: Deal) => void;
  onDelete: (id: string) => void;
  onSeed: () => void;
}) {
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [category, setCategory] = useState<string>(ADMIN_CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [round, setRound] = useState<string>(ADMIN_ROUNDS[0]);
  const [banner, setBanner] = useState("");
  const [logo, setLogo] = useState("");
  const [summary, setSummary] = useState("");
  const [source, setSource] = useState("");
  const [followers, setFollowers] = useState("0");
  const [roundLabel, setRoundLabel] = useState("");
  const [shortRound, setShortRound] = useState("");
  const [date, setDate] = useState("");
  const [email, setEmail] = useState("");
  const [telegram, setTelegram] = useState("");
  const [website, setWebsite] = useState("");
  const [caution, setCaution] = useState("");
  const [pinned, setPinned] = useState(false);
  const [deadline, setDeadline] = useState("");
  const [error, setError] = useState("");

  function fill(deal: Deal | null) {
    setName(deal?.name ?? "");
    setHandle(deal?.handle ?? "");
    setCategory(deal?.category ?? ADMIN_CATEGORIES[0]);
    setAmount(deal?.amount ?? "");
    setRound(deal?.roundType ?? ADMIN_ROUNDS[0]);
    setFollowers(String(deal?.followers ?? 0));
    setRoundLabel(deal?.roundLabel ?? "");
    setShortRound(deal?.shortRound ?? "");
    setDate(deal?.date ?? "");
    setBanner(deal?.banner ?? "");
    setLogo(deal?.logo ?? "");
    setSummary(deal?.summary ?? "");
    setEmail(deal?.email ?? "");
    setTelegram(deal?.telegram ?? "");
    setWebsite(deal?.website ?? "");
    setCaution(deal?.caution ?? "");
    setPinned(Boolean(deal?.pinned));
    setSource(deal?.sourceUrl ?? "");
    setDeadline(deal?.deadline ?? "");
    setError("");
  }

  useEffect(() => {
    if (open) fill(initial);
  }, [open, initial]);

  function readFile(file: File | undefined, apply: (value: string) => void) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Upload an image file.");
      return;
    }
    if (file.size > 1_500_000) {
      setError("Image must be under 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") apply(reader.result);
    };
    reader.readAsDataURL(file);
  }

  const followerCount = Number(followers.replace(/,/g, ""));
  const preview: Deal = {
    id: initial?.id ?? "preview",
    name: name.trim() || "Project name",
    handle: handle.trim().replace(/^@/, "") || "handle",
    followers: Number.isFinite(followerCount) ? followerCount : 0,
    category: category || "Finance",
    roundType: (round || "Seed") as RoundType,
    roundLabel: roundLabel.trim() || `${amount.trim() || "Round"} ${round}`,
    shortRound: shortRound.trim() || `${amount.trim() || "Round"} · ${round}`,
    date: date.trim() || initial?.date || dealDate(),
    sourceUrl: safeHttp(source.trim()),
    email: email.trim(),
    telegram: telegram.trim(),
    website: website.trim(),
    caution: caution.trim(),
    amount: amount.trim() || "Round",
    summary: summary.trim() || "Short summary",
    logo: cleanImage(logo),
    banner: cleanImage(banner),
    cover: initial?.cover ?? name.length % 8,
    added: !initial || Boolean(initial.added),
    deadline: deadline.trim(),
    pinned,
  };
  const categoryOptions = (ADMIN_CATEGORIES as readonly string[]).includes(category) ? [...ADMIN_CATEGORIES] : [category, ...ADMIN_CATEGORIES];
  const roundOptions = (ADMIN_ROUNDS as readonly string[]).includes(round) ? [...ADMIN_ROUNDS] : [round, ...ADMIN_ROUNDS];

  function submit() {
    const clean = handle.trim().replace(/^@/, "");
    if (name.trim().length < 2 || clean.length < 2) {
      setError("Project name and X handle are required.");
      return;
    }
    if (source.trim() && !safeHttp(source.trim())) {
      setError("Source URL must start with http:// or https://");
      return;
    }
    if (banner.trim() && !cleanImage(banner)) {
      setError("Banner must be an https link or an uploaded image.");
      return;
    }
    if (logo.trim() && !cleanImage(logo)) {
      setError("Logo must be an https link or an uploaded image.");
      return;
    }
    onSave({
      ...preview,
      id: initial?.id ?? `deal-${crypto.randomUUID()}`,
      name: name.trim(),
      handle: clean,
      followers: Number.isFinite(followerCount) ? followerCount : 0,
      summary: summary.trim(),
      amount: amount.trim(),
      roundLabel: preview.roundLabel,
      shortRound: preview.shortRound,
      date: preview.date,
      sourceUrl: safeHttp(source.trim()),
      email: email.trim(),
      telegram: telegram.trim(),
      website: website.trim(),
      caution: caution.trim(),
      logo: cleanImage(logo),
      banner: cleanImage(banner),
      pinned,
      added: initial ? Boolean(initial.added) || !DEALS.some((row) => row.id === initial.id) : true,
    });
    onOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <div className={dark ? "fy-dark" : undefined}>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/75" />
        <Dialog.Content className={`glass-modal mn-plate text-foam fixed inset-x-3 top-1/2 z-50 max-h-[88dvh] -translate-y-1/2 overflow-y-auto rounded-3xl p-5 sm:inset-x-auto sm:left-1/2 sm:w-[min(100%-2rem,54rem)] sm:-translate-x-1/2 ${dark ? "fy-dark" : ""}`}>
          <div className="flex items-start justify-between">
            <Dialog.Title className="text-2xl font-bold">{initial ? "Edit deal" : "Add deal"}</Dialog.Title>
            <Dialog.Close className="flex size-11 items-center justify-center" aria-label="Close"><X className="size-5" /></Dialog.Close>
          </div>
          <Dialog.Description className="mt-1 text-sm text-foam/55">Same card the feed uses. Check the preview before you save.</Dialog.Description>
          <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div>
              <Field label="Project name" value={name} onChange={setName} />
              <Field label="X handle" value={handle} onChange={setHandle} placeholder="@handle" />
              <label className="mt-3 block text-xs font-semibold tracking-wide text-foam/50 uppercase">
                Category
                <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-emerald/15 bg-deep px-3 text-sm font-medium text-foam normal-case">
                  {categoryOptions.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <Field label="Funding amount" value={amount} onChange={setAmount} placeholder="$500K" />
              <Field label="Followers" value={followers} onChange={setFollowers} placeholder="1588" />
              <Field label="Round label" value={roundLabel} onChange={setRoundLabel} placeholder="$250K Colosseum Accelerator Cohort 6" />
              <Field label="Short round" value={shortRound} onChange={setShortRound} placeholder="$250K · Accelerator" />
              <Field label="Announced date" value={date} onChange={setDate} placeholder="21 Dec 2026" />
              <label className="mt-3 block text-xs font-semibold tracking-wide text-foam/50 uppercase">
                Round
                <select value={round} onChange={(event) => setRound(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-emerald/15 bg-deep px-3 text-sm font-medium text-foam normal-case">
                  {roundOptions.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <ImageField label="Banner image" value={banner} onChange={setBanner} onFile={(file) => readFile(file, setBanner)} />
              <ImageField label="Square project logo" value={logo} onChange={setLogo} onFile={(file) => readFile(file, setLogo)} />
              <label className="mt-3 block text-xs font-semibold tracking-wide text-foam/50 uppercase">
                Short summary
                <textarea value={summary} onChange={(event) => setSummary(event.target.value)} rows={3} className="mt-1 w-full resize-none rounded-xl border border-emerald/15 bg-deep px-3 py-2 text-sm font-medium text-foam normal-case" />
              </label>
              <Field label="Email" value={email} onChange={setEmail} placeholder="hello@project.com" />
              <Field label="Telegram" value={telegram} onChange={setTelegram} placeholder="https://t.me/project" />
              <Field label="Website" value={website} onChange={setWebsite} placeholder="https://" />
              <Field label="Caution note" value={caution} onChange={setCaution} placeholder="Optional note" />
              <label className="mt-3 flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={pinned} onChange={(event) => setPinned(event.target.checked)} />
                Pin to the top of the feed
              </label>
              <Field label="Source URL" value={source} onChange={setSource} placeholder="https://" />
              <Field label="Deadline (optional)" value={deadline} onChange={setDeadline} placeholder="15 Jan 2027" />
              {error ? <p className="mt-2 text-sm text-amber">{error}</p> : null}
              <button type="button" onClick={submit} className="mn-cta mt-4 h-11 w-full rounded-full text-[11px] font-bold uppercase tracking-[0.12em]">
                {initial ? "Save deal" : "Add deal"}
              </button>
            </div>
            <div className="min-w-0">
              <p className="swiss-kicker text-[11px] font-bold uppercase tracking-[0.12em]">Live preview</p>
              <div className="mt-2">
                <DealCard deal={preview} saved={false} onOpen={() => undefined} onSave={() => undefined} onCopy={() => undefined} />
              </div>
            </div>
          </div>
          <div className="mt-6 border-t border-emerald/15 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Existing deals</h3>
              {showSeed ? (
                <button type="button" onClick={onSeed} className="h-9 rounded-full border border-emerald/30 px-3 text-xs font-semibold">
                  Sync 85 verified deals to Cloud
                </button>
              ) : null}
            </div>
            <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto">
              {deals.map((deal) => (
                <li key={deal.id} className="flex items-center gap-2 rounded-xl border border-emerald/10 px-3 py-2">
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{deal.name}</span>
                  <button type="button" onClick={() => onEdit(deal)} className="text-xs font-semibold text-foam/70">Edit</button>
                  <button type="button" onClick={() => onDelete(deal.id)} className="text-xs font-semibold text-amber">Delete</button>
                </li>
              ))}
            </ul>
          </div>
        </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ImageField({ label, value, onChange, onFile }: { label: string; value: string; onChange: (value: string) => void; onFile: (file: File | undefined) => void }) {
  const uploaded = value.startsWith("data:image/");
  return (
    <div className="mt-3">
      <label className="block text-xs font-semibold tracking-wide text-foam/50 uppercase">
        {label}
        <input value={uploaded ? "" : value} placeholder="https://" onChange={(event) => onChange(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-emerald/15 bg-deep px-3 text-sm font-medium text-foam normal-case" />
      </label>
      <label className="mt-2 flex h-10 cursor-pointer items-center justify-center rounded-xl border border-emerald/20 text-xs font-semibold">
        {uploaded ? "Replace uploaded image" : "Or upload an image"}
        <input type="file" accept="image/*" className="sr-only" onChange={(event) => onFile(event.target.files?.[0])} />
      </label>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, inputMode }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; inputMode?: "numeric" | "text" }) {
  return (
    <label className="mt-3 block text-sm">{label}
      <input value={value} placeholder={placeholder} inputMode={inputMode} onChange={(event) => onChange(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-emerald/15 bg-lagoon px-3" />
    </label>
  );
}

