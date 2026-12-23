import { FirebaseError, getApp, getApps, initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { EmailAuthProvider, GoogleAuthProvider, createUserWithEmailAndPassword, getAuth, linkWithCredential, reauthenticateWithCredential, reauthenticateWithPopup, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updatePassword, updateProfile, type User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  setDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { DEALS, asStatus, type Deal, type Status } from "@/data/deals";
import { emptyKit, type Kit } from "@/lib/pitch";

const firebaseConfig = {
  apiKey: "AIzaSyCXgdPr-cMbuxJAS9t0JeBoquvSWvd5lLM",
  authDomain: "dealradar-web3.firebaseapp.com",
  projectId: "dealradar-web3",
  storageBucket: "dealradar-web3.firebasestorage.app",
  messagingSenderId: "494442388480",
  appId: "1:494442388480:web:e50f217e4dd89edc9a4ce5",
  measurementId: "G-KCYD6EN0BB",
};

export const ADMIN_EMAIL = "monney10x@gmail.com";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export function startAnalytics() {
  if (typeof window === "undefined") return;
  isSupported()
    .then((ok) => {
      if (ok) getAnalytics(app);
    })
    .catch(() => {});
}

export function isCloudAdmin(email?: string | null) {
  return (email || "").toLowerCase() === ADMIN_EMAIL;
}

export function authErrorMessage(error: unknown) {
  const code = error instanceof FirebaseError ? error.code : "";
  if (code === "auth/popup-blocked" || code === "auth/cancelled-popup-request") {
    return "Popup blocked. Allow popups for this site, then try Sign in with Google again.";
  }
  if (code === "auth/unauthorized-domain") {
    return "This domain isn't authorized in Firebase yet. Add it under Authentication, Settings, Authorized domains.";
  }
  if (code === "auth/popup-closed-by-user") return "Sign-in closed before it finished.";
  if (code === "auth/invalid-email") return "Enter a valid email address.";
  if (code === "auth/missing-password" || code === "auth/missing-email") return "Email and password are both required.";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found" || code === "auth/invalid-login-credentials") {
    return "Email or password is incorrect.";
  }
  if (code === "auth/email-already-in-use") return "That email already has an account. Sign in instead.";
  if (code === "auth/weak-password") return "Use a password of at least 6 characters.";
  if (code === "auth/requires-recent-login") return "Sign in again, then retry. Enter your current password or use Google.";
  if (code === "auth/provider-already-linked") return "This account already has a password. Enter the current one to change it.";
  if (code === "auth/credential-already-in-use") return "That email is already linked to another sign-in method.";
  if (code === "auth/too-many-requests") return "Too many attempts. Wait a moment, then try again.";
  if (code === "auth/operation-not-allowed" || code === "auth/unauthorized-continue-uri") {
    return "This sign-in method isn't enabled yet. Turn it on in Firebase Authentication.";
  }
  if (code === "auth/network-request-failed") return "Couldn't reach Google. Check your connection and try again.";
  return "Couldn't sign in. Check your connection, then try again.";
}

export function cloudErrorMessage(error: unknown) {
  const code = error instanceof FirebaseError ? error.code : "";
  if (error instanceof Error && error.message === "too-large") {
    return "That image is too large for Firestore. Use an https image link instead.";
  }
  if (code === "permission-denied") {
    return "Firestore blocked this write. This account isn't allowed to publish that change.";
  }
  if (code === "unavailable" || code === "deadline-exceeded") return "Couldn't reach Firebase. Try again in a moment.";
  return "Cloud save didn't go through. Try again.";
}

function browserDb(): Firestore | null {
  if (typeof window === "undefined") return null;
  if (!db) db = getFirestore(app);
  return db;
}

let db: Firestore | null = null;

export function browserAuth() {
  if (typeof window === "undefined") return null;
  return getAuth(app);
}

export async function signInWithGoogle() {
  const auth = browserAuth();
  if (!auth) throw new Error("offline");
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return signInWithPopup(auth, provider);
}

export async function signOutGoogle() {
  const auth = browserAuth();
  if (!auth) return;
  await signOut(auth);
}

export async function signInWithEmail(email: string, password: string) {
  const auth = browserAuth();
  if (!auth) throw new Error("offline");
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function createEmailAccount(email: string, password: string, name: string) {
  const auth = browserAuth();
  if (!auth) throw new Error("offline");
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() });
  return cred;
}

export async function sendResetEmail(email: string) {
  const auth = browserAuth();
  if (!auth) throw new Error("offline");
  await sendPasswordResetEmail(auth, email.trim());
}

export function userHasPassword(user: User | null | undefined) {
  return Boolean(user?.providerData.some((provider) => provider.providerId === "password"));
}

export async function setOrChangePassword(options: { newPassword: string; currentPassword?: string; useGoogle?: boolean }) {
  const auth = browserAuth();
  const user = auth?.currentUser;
  if (!user?.email) throw new Error("offline");
  if (!isCloudAdmin(user.email)) throw new Error("not-admin");
  const email = user.email;
  const current = options.currentPassword?.trim() ?? "";

  async function refreshRecent() {
    if (current) {
      await reauthenticateWithCredential(user!, EmailAuthProvider.credential(email, current));
      return;
    }
    if (options.useGoogle) {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await reauthenticateWithPopup(user!, provider);
      return;
    }
    throw new FirebaseError("auth/requires-recent-login", "Sign in again to change the password.");
  }

  const linked = userHasPassword(user);
  if (!linked) {
    try {
      await linkWithCredential(user, EmailAuthProvider.credential(email, options.newPassword));
      await user.reload();
      return "set" as const;
    } catch (error) {
      if (error instanceof FirebaseError && error.code === "auth/requires-recent-login") {
        await refreshRecent();
        await linkWithCredential(user, EmailAuthProvider.credential(email, options.newPassword));
        await user.reload();
        return "set" as const;
      }
      if (!(error instanceof FirebaseError) || error.code !== "auth/provider-already-linked") throw error;
    }
  }

  try {
    if (current || options.useGoogle) await refreshRecent();
    await updatePassword(user, options.newPassword);
    await user.reload();
    return "changed" as const;
  } catch (error) {
    if (error instanceof FirebaseError && error.code === "auth/requires-recent-login") {
      await refreshRecent();
      await updatePassword(user, options.newPassword);
      await user.reload();
      return "changed" as const;
    }
    throw error;
  }
}

export type CloudProfile = {
  kit: Kit;
  saved: Record<string, boolean>;
  status: Record<string, Status>;
  notes: Record<string, string>;
  checks: Record<string, Record<string, boolean>>;
};

function cleanKit(value: unknown): Kit {
  const kit = emptyKit();
  if (!value || typeof value !== "object") return kit;
  const row = value as Partial<Kit>;
  (Object.keys(kit) as (keyof Kit)[]).forEach((key) => {
    kit[key] = typeof row[key] === "string" ? row[key] : "";
  });
  return kit;
}

export function mergeProfiles(cloud: CloudProfile | null, local: CloudProfile): CloudProfile {
  if (!cloud) return local;
  const saved = { ...local.saved };
  for (const [id, on] of Object.entries(cloud.saved)) if (on) saved[id] = true;
  const notes = { ...local.notes };
  for (const [id, text] of Object.entries(cloud.notes)) if (text.trim()) notes[id] = text;
  const kit = { ...local.kit };
  (Object.keys(kit) as (keyof Kit)[]).forEach((key) => {
    if (cloud.kit[key].trim()) kit[key] = cloud.kit[key];
  });
  return {
    kit,
    saved,
    status: { ...local.status, ...cloud.status },
    notes,
    checks: { ...local.checks, ...cloud.checks },
  };
}

function emptyProfile(): CloudProfile {
  return { kit: emptyKit(), saved: {}, status: {}, notes: {}, checks: {} };
}

function parseProfile(data: Record<string, unknown>): CloudProfile {
  const status: Record<string, Status> = {};
  const rawStatus = data.pipeline && typeof data.pipeline === "object" ? (data.pipeline as { status?: unknown }).status : null;
  if (rawStatus && typeof rawStatus === "object") {
    for (const [id, value] of Object.entries(rawStatus)) status[id] = asStatus(value);
  }
  const notes: Record<string, string> = {};
  const rawNotes = data.pipeline && typeof data.pipeline === "object" ? (data.pipeline as { notes?: unknown }).notes : null;
  if (rawNotes && typeof rawNotes === "object") {
    for (const [id, value] of Object.entries(rawNotes)) if (typeof value === "string") notes[id] = value;
  }
  const checks: Record<string, Record<string, boolean>> = {};
  const rawChecks = data.pipeline && typeof data.pipeline === "object" ? (data.pipeline as { checks?: unknown }).checks : null;
  if (rawChecks && typeof rawChecks === "object") {
    for (const [id, value] of Object.entries(rawChecks)) {
      if (!value || typeof value !== "object") continue;
      const row: Record<string, boolean> = {};
      for (const [key, on] of Object.entries(value)) if (typeof on === "boolean") row[key] = on;
      checks[id] = row;
    }
  }
  const saved: Record<string, boolean> = {};
  if (Array.isArray(data.bookmarks)) {
    for (const id of data.bookmarks) if (typeof id === "string" && id) saved[id] = true;
  }
  return { kit: cleanKit(data.kit), saved, status, notes, checks };
}

export function watchProfile(uid: string, onProfile: (profile: CloudProfile) => void, onError: () => void) {
  const store = browserDb();
  if (!store) return () => {};
  return onSnapshot(
    doc(store, "users", uid),
    (snap) => onProfile(snap.exists() ? parseProfile(snap.data() as Record<string, unknown>) : emptyProfile()),
    () => onError(),
  );
}

export async function loadProfile(uid: string): Promise<CloudProfile | null> {
  const store = browserDb();
  if (!store) return null;
  const snap = await getDoc(doc(store, "users", uid));
  if (!snap.exists()) return null;
  return parseProfile(snap.data() as Record<string, unknown>);
}

export async function saveProfile(uid: string, profile: CloudProfile) {
  const store = browserDb();
  if (!store) return;
  await setDoc(doc(store, "users", uid), {
    kit: profile.kit,
    bookmarks: Object.entries(profile.saved)
      .filter(([, on]) => on)
      .map(([id]) => id),
    pipeline: { status: profile.status, notes: profile.notes, checks: profile.checks },
    updatedAt: Date.now(),
  });
}

function dealPayload(deal: Deal) {
  return {
    id: deal.id,
    name: deal.name,
    handle: deal.handle,
    followers: deal.followers || 0,
    category: deal.category || "General",
    roundType: deal.roundType || "Accelerator",
    roundLabel: deal.roundLabel || "",
    shortRound: deal.shortRound || "",
    date: deal.date || "",
    sourceUrl: deal.sourceUrl || "",
    email: deal.email || "",
    telegram: deal.telegram || "",
    website: deal.website || "",
    caution: deal.caution || "",
    amount: deal.amount || "",
    summary: deal.summary || "",
    logo: deal.logo || "",
    banner: deal.banner || "",
    cover: deal.cover || 0,
    added: Boolean(deal.added),
    deadline: deal.deadline || "",
    pinned: Boolean(deal.pinned),
  };
}

function dealFromData(id: string, data: Record<string, unknown>): Deal | null {
  if (typeof data.name !== "string" || typeof data.handle !== "string") return null;
  return {
    id,
    name: data.name,
    handle: data.handle.replace(/^@/, ""),
    followers: Number(data.followers) || 0,
    category: typeof data.category === "string" ? data.category : "General",
    roundType: (typeof data.roundType === "string" ? data.roundType : "Accelerator") as Deal["roundType"],
    roundLabel: typeof data.roundLabel === "string" ? data.roundLabel : "",
    shortRound: typeof data.shortRound === "string" ? data.shortRound : "",
    date: typeof data.date === "string" ? data.date : "",
    sourceUrl: typeof data.sourceUrl === "string" ? data.sourceUrl : "",
    email: typeof data.email === "string" ? data.email : "",
    telegram: typeof data.telegram === "string" ? data.telegram : "",
    website: typeof data.website === "string" ? data.website : "",
    caution: typeof data.caution === "string" ? data.caution : "",
    amount: typeof data.amount === "string" ? data.amount : "",
    summary: typeof data.summary === "string" ? data.summary : "",
    logo: typeof data.logo === "string" ? data.logo : "",
    banner: typeof data.banner === "string" ? data.banner : "",
    cover: Number(data.cover) || 0,
    added: Boolean(data.added),
    deadline: typeof data.deadline === "string" ? data.deadline : "",
    pinned: data.pinned === true,
  };
}

export const SITE_DOC_ID = "__site_config__";

export type SiteConfig = {
  brandName: string;
  bannerOn: boolean;
  bannerText: string;
  bannerUrl: string;
  aboutText: string;
  xUrl: string;
  portfolioUrl: string;
  telegramUrl: string;
};

export const DEFAULT_SITE: SiteConfig = {
  brandName: "DealRadar",
  bannerOn: false,
  bannerText: "",
  bannerUrl: "",
  aboutText: "DealRadar tracks newly funded Web3 projects so crypto creators can spot real partnerships early, verify funding from primary sources, and pitch teams directly.",
  xUrl: "https://x.com/Moneyz0x",
  portfolioUrl: "https://web3money.grok.me",
  telegramUrl: "https://t.me/Monney10x",
};

function parseSite(data: Record<string, unknown>): SiteConfig {
  const text = (value: unknown, fallback: string) => (typeof value === "string" && value.trim() ? value.trim() : fallback);
  return {
    brandName: text(data.brandName, DEFAULT_SITE.brandName),
    bannerOn: data.bannerOn === true,
    bannerText: typeof data.bannerText === "string" ? data.bannerText : "",
    bannerUrl: typeof data.bannerUrl === "string" ? data.bannerUrl : "",
    aboutText: text(data.aboutText, DEFAULT_SITE.aboutText),
    xUrl: text(data.xUrl, DEFAULT_SITE.xUrl),
    portfolioUrl: text(data.portfolioUrl, DEFAULT_SITE.portfolioUrl),
    telegramUrl: text(data.telegramUrl, DEFAULT_SITE.telegramUrl),
  };
}

function mergeDealDoc(base: Deal | undefined, id: string, data: Record<string, unknown>): Deal | null {
  const full = dealFromData(id, data);
  if (base && full) return { ...base, ...full, id, pinned: data.pinned === true || (data.pinned == null && Boolean(base.pinned)) };
  if (base) {
    return { ...base, pinned: typeof data.pinned === "boolean" ? data.pinned : Boolean(base.pinned) };
  }
  return full;
}

export type DealCloud = { deals: Deal[]; site: SiteConfig; stored: number };

export function watchDeals(onRows: (cloud: DealCloud) => void, onError: () => void) {
  const store = browserDb();
  if (!store) return () => {};
  return onSnapshot(
    collection(store, "deals"),
    (snap) => {
      const byId = new Map(DEALS.map((deal) => [deal.id, { ...deal }]));
      let site = DEFAULT_SITE;
      let stored = 0;
      for (const row of snap.docs) {
        const data = row.data() as Record<string, unknown>;
        if (row.id === SITE_DOC_ID) {
          site = parseSite(data);
          continue;
        }
        stored += 1;
        if (data.isDeleted === true) {
          byId.delete(row.id);
          continue;
        }
        const next = mergeDealDoc(byId.get(row.id), row.id, data);
        if (next) byId.set(row.id, next);
      }
      onRows({ deals: [...byId.values()], site, stored });
    },
    () => onError(),
  );
}

export async function writeDeal(deal: Deal) {
  const store = browserDb();
  if (!store) throw new Error("offline");
  const payload = dealPayload(deal);
  if (JSON.stringify(payload).length > 900_000) throw new Error("too-large");
  await setDoc(doc(store, "deals", deal.id), payload, { merge: true });
}

export async function tombstoneDeal(id: string) {
  const store = browserDb();
  if (!store) throw new Error("offline");
  await setDoc(doc(store, "deals", id), { id, isDeleted: true }, { merge: true });
}

export async function saveSiteConfig(site: SiteConfig) {
  const store = browserDb();
  if (!store) throw new Error("offline");
  await setDoc(doc(store, "deals", SITE_DOC_ID), { id: SITE_DOC_ID, ...site }, { merge: true });
}

export async function removeCloudDeal(id: string) {
  const store = browserDb();
  if (!store) throw new Error("offline");
  await deleteDoc(doc(store, "deals", id));
}

export async function seedVerifiedDeals() {
  const store = browserDb();
  if (!store) throw new Error("offline");
  const batch = writeBatch(store);
  for (const deal of DEALS) batch.set(doc(store, "deals", deal.id), dealPayload(deal));
  await batch.commit();
}

export function accountFrom(user: User) {
  return {
    uid: user.uid,
    name: user.displayName || "",
    email: user.email || "",
    photo: user.photoURL || "",
  };
}
