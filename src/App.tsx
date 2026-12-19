import React, { useState, useEffect, useRef, useMemo } from "react";
import { 
  Home,
  Search, 
  User, 
  Heart, 
  Eye, 
  Copy, 
  Check, 
  Download, 
  MessageSquare, 
  Ban, 
  Cpu, 
  Maximize2, 
  ChevronDown,
  LayoutDashboard, 
  TrendingUp, 
  Upload, 
  Terminal, 
  Settings, 
  LogOut, 
  Edit2, 
  Trash2, 
  Grid, 
  Plus, 
  Sparkles, 
  CheckCircle, 
  ArrowLeft, 
  Loader2, 
  Image as ImageIcon,
  Lock,
  ShieldAlert,
  Bookmark,
  Share2,
  X,
  Sliders,
  Sparkle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Prompt, ViewMode, AdminTab } from "./types";
import { BackgroundAnimation } from "./components/BackgroundAnimation";
import { 
  getSupabase, 
  isSupabaseConfigured, 
  supabaseUrl,
  APPROVED_ADMIN_EMAILS, 
  isApprovedAdmin, 
  isSupabaseActive,
  fetchPromptsFromSupabase,
  upsertPromptToSupabase,
  seedInitialPromptsToSupabase,
  deletePromptFromSupabase,
  incrementViewsInSupabase,
  incrementLikesInSupabase,
  incrementCopiesInSupabase,
  uploadImageToSupabaseStorage
} from "./lib/supabase";

// Predefined stock photos for user-uploaded or generated prompts
const ART_IMAGES = [
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAT_3R6wcgAJmj5sHxfz0DnCEaEqBTHnmWpJ-2dXPQAAVF9vBPeqaLqGR_mPZRAQVMON6MMpq6sA2E0Fh2BaibrxVjoZPsRiYtDXmysxR1D1bxQK3SfcWgwUnH7Rmfe4uW86-ivhmUsNOdVD4YaITpUjYYOfNJVABaaIftC3V5swex6ZmtclsOH4AserT7XBffuaR988X3zwz3v9jYFLHB0MIT2hTaCFscpmNmNXLioqtBT4J2Nt1Gy",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBwrX0307JgIpLZH0tWIE8aUpC150HMh69Ii1XaUoQ9C-X6rE49SNMwaoZMUSThLMUiln2lnkkdVuZaKHIU8b0JKi5dyMHiIQlk_AnqP0uTrpwSTS50-Qkm4qi_T1AFzfJUwhQSfsKXUGG__-gzie7Cza2koJPG4J7dA41cRPF90Xf2qAPlbSAQmpe2oCqr3MbBEZdyd2IGZcdke8jneNS-XbIhYlUCR49OeC0or0AGguXkReI5UjMk",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAt34ndZTpT7v9pzxqSNmKLxOdPQJ1e37c97TZBA9vVUB-D6_15TqQByKM4T03aq55eJkEIcPSUr02p4tcA_-0I7RZxgiQFZzFQXIPUOg-0n8VqvCZJv9-vcgeETWUl120BkPfXQsEzDEiQnc8oYuivgAda25SYdw5d6ccHxkFRlvIkGtO8bbM2rzo7FzDlPT5cr76thK6JjW3yIrrvLEBRMYB2KLcGh3CVd-oS8UOzd-mZ8qBJOPkb",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCn3UQEdtphWo4p0BMENgoIqKQxU6VTKvEMScxql3YpTTlynT1TtJ7LEdVE03-pPuWvFFW6qyQQLIYO4ImVHQDgd4GuyUmYE5WvilUE2UZ6Vifs1g5wRNiK8R5YPn7aAIn5B7gdWvqN5POuuXfTrw4cvH5fx5QZlInw7GhWTOIbMrnW4teTfeDmO4lhq3cnbF2K8JhwImSu5mKV_FM1XBZMHoYu2Z1ZuUTmvwp4g3MJK5g3Y4435VRL",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCMFyCW-uq-sM9TkgHORcYjBhxFdGINKPpo95PA7KOQlvaiYOUevIN4-DMQZSbh0Xvc53w9JWXZ6pksX-Y1wQho3dkb0p_ZGt4z-XMZyMw8RJXfoJQ2Pc63yJf8xJzEfOtNUjWt_rXQ--2hdrAv4tPbfet6PKHTI_ER7XUEo0TqZYwD_nWvNMO4PLFpDWKzIdr6IdjI3UawW9aJuB__WbcgaJLvbbL8H80eUDATNEMe8jnMWNwI-LzU",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDPmtE4Z95FqfaDrJrg7X1Q6INNTtTswR_V5fQ8icfvp9L3mWLRp48lsNaHRNn8k5_nMt0mLrA7BVbAKTw_hzCYvKbY_l4LVk2oD1fFLll9plk9VkbCs0rKBCHTOlyZP7DGZVKRcujDIptJaRNgf0Be8Cqswezq1yOlB9PhSCEI_KBvgFF42Ym3gvKi7NRYDU7bbv0SQixdiLK_8SnZInquitPZVbJ0brblmcoo0ldJmqRvyg-D82MX",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuA-aKdXMW2Iiekp_TUMqV-8UkdjxsXrEpRzS2QrM3dQyUwDVPOfgQOGxsyBLFpXKKXG5MLND4DIOVh4nZAE7FQgyTh4zkvesTRteEUpwPK2YGPzyDb-pjCLWvlmzNPZwaO_5iKDydL-o0MtxkRWQ_G0cVjvNTd-gKlwN4y-SrprfVa8Oafl697EEBqEBtcjQ2vhjY4_eEMvMXf04tE2hnFE_x0IJ5egHm64Gbr_RYQDMgEUFoJs5khM",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBpwNkG6VzyREsQZoj6vLNbg-TUm-o83mONEPq8l2lEYUWvi-sm79wm1oeetBdLhEf5AOvHW0P_j0KEJHEI9YymJPJmWebWDGUuT3x_GtPmGuhmj1cH7qWgkDL22z8tV_KVcFQPj-G9npP9LH6H8nIGqgo_rCbfU6npePvqlCHg87uJtOmeDT5ZFcKSQjK_QVtwtb4l6eADcJp7uRzfo42tMUHayRcSgRUnDw51wjpC3WjI70oIvVws"
];

// Rich default seed prompts with high quality images across categories
const DEFAULT_SEED_PROMPTS: Prompt[] = [
  {
    id: "p0",
    title: "Vector Comic Avatar & Mystic Knot",
    promptText: "Stylish 2D vector comic book illustration of a young handsome man with a short trimmed beard, dark styled hair, wearing a blue vertical striped collared shirt, looking over his shoulder against a half-tone pop-art dot gradient background. Floating above his head is a glowing pink speech bubble containing an intricate white geometric endless knot emblem, clean cell shading, high-contrast digital illustration, 8k resolution",
    negativePrompt: "blurry, photorealistic skin pores, 3d render, extra hands, distorted face, low quality",
    category: "Realistic Portrait",
    model: "Midjourney v6",
    dimensions: "1:1",
    sampler: "DPM++ 2M Karras",
    steps: 40,
    imageUrl: "https://i.ibb.co/N6Q9c0gc/HFPIe-FCXc-AAM-x9.jpg",
    views: 3420,
    likes: 890,
    copiedCount: 512,
    isLive: true,
    tags: ["Vector Art", "Avatar", "Comic Style", "Portrait", "Illustration"],
    author: "Sahara AI Studio",
    createdAt: "2026-03-06T10:00:00Z"
  },
  {
    id: "p1",
    title: "Golden Hour Nomad Sanctuary",
    promptText: "Breathtaking minimalist desert sanctuary architecture built into terracotta sandstone dunes, glowing warm golden hour sunlight, ethereal atmospheric dust particles, natural limestone textures, photo by Alex Strohl, cinematic composition, 8k resolution, octane render",
    negativePrompt: "blurry, low contrast, oversaturated, crowds, cars, plastic textures",
    category: "Architecture",
    model: "Midjourney v6",
    dimensions: "16:9",
    sampler: "DPM++ 2M Karras",
    steps: 45,
    imageUrl: ART_IMAGES[0],
    views: 1284,
    likes: 342,
    copiedCount: 189,
    isLive: true,
    tags: ["Desert", "Minimalism", "Architecture", "Golden Hour"],
    author: "Sahara AI Studio",
    createdAt: "2026-03-01T10:00:00Z"
  },
  {
    id: "p2",
    title: "Cyberpunk Sahara Oracle",
    promptText: "Futuristic nomad oracle with glowing golden cybernetic facial markings, wearing layered woven silk and copper armor, neon cyan desert night backdrop, volumetric smoke, ultra detailed portrait, ray traced reflections",
    negativePrompt: "disfigured, extra limbs, low resolution, bad hands, blurry",
    category: "Cyberpunk",
    model: "Midjourney v6",
    dimensions: "9:16",
    sampler: "Euler a",
    steps: 50,
    imageUrl: ART_IMAGES[1],
    views: 2150,
    likes: 620,
    copiedCount: 410,
    isLive: true,
    tags: ["Cyberpunk", "Portrait", "Futuristic", "Neon"],
    author: "Sahara AI Studio",
    createdAt: "2026-03-02T12:00:00Z"
  },
  {
    id: "p3",
    title: "Emerald Glass Botanical Pavilion",
    promptText: "Futuristic greenhouse pavilion made of smoked glass and bronze steel frames submerged in tropical palm forest, soft morning mist, volumetric golden light, unreal engine 5 render, archdaily photo",
    negativePrompt: "ugly, cartoon, distorted, noisy, artifacts",
    category: "Architecture",
    model: "DALL-E 3",
    dimensions: "4:3",
    sampler: "DDIM",
    steps: 35,
    imageUrl: ART_IMAGES[2],
    views: 940,
    likes: 215,
    copiedCount: 130,
    isLive: true,
    tags: ["Architecture", "Nature", "Glass", "Lush"],
    author: "Sahara AI Studio",
    createdAt: "2026-03-03T15:00:00Z"
  },
  {
    id: "p4",
    title: "Solarpunk Desert Oasis Oasis",
    promptText: "Vibrant solarpunk city carved inside a lush desert canyon with cascading waterfalls, solar sail roofs, terraced gardens, warm sunlight, photorealistic 8k studio lighting",
    negativePrompt: "polluted, grey, dark, grainy, low detail",
    category: "Photorealistic",
    model: "Flux.1 Dev",
    dimensions: "16:9",
    sampler: "DPM++ SDE Karras",
    steps: 40,
    imageUrl: ART_IMAGES[3],
    views: 1840,
    likes: 512,
    copiedCount: 320,
    isLive: true,
    tags: ["Solarpunk", "Oasis", "Cityscape", "Vibrant"],
    author: "Sahara AI Studio",
    createdAt: "2026-03-04T09:30:00Z"
  },
  {
    id: "p5",
    title: "Ethereal Sand Dune Portal",
    promptText: "A floating obsidian geometric portal sitting silently over rippling desert sand, glowing golden runes etched into edges, sunset sky with deep purple and amber hues, moody cinematic lighting",
    negativePrompt: "cluttered, overexposed, bad proportions, watermark",
    category: "Fantasy",
    model: "Midjourney v6",
    dimensions: "1:1",
    sampler: "Euler a",
    steps: 38,
    imageUrl: ART_IMAGES[4],
    views: 1420,
    likes: 430,
    copiedCount: 275,
    isLive: true,
    tags: ["Portal", "Minimalist", "Surreal", "Desert"],
    author: "Sahara AI Studio",
    createdAt: "2026-03-05T11:15:00Z"
  },
  {
    id: "p6",
    title: "Minimalist Terracotta Villa",
    promptText: "Contemporary luxury terracotta villa in Morocco with infinity pool reflecting dune sky, warm beige linen shadows, palm tree silhouettes, vogue living editorial shot",
    negativePrompt: "busy, overcrowded, harsh shadows, low quality",
    category: "Architecture",
    model: "Stable Diffusion XL",
    dimensions: "4:5",
    sampler: "DPM++ 2M",
    steps: 42,
    imageUrl: ART_IMAGES[5],
    views: 1650,
    likes: 488,
    copiedCount: 310,
    isLive: true,
    tags: ["Villa", "Interior", "Luxury", "Terracotta"],
    author: "Sahara AI Studio",
    createdAt: "2026-03-06T14:20:00Z"
  },
  {
    id: "p7",
    title: "Amber Hologram Warrior",
    promptText: "Cinematic portrait of an ethereal warrior woven from liquid amber light and translucent glass fibers, dark void background, rim light, hyperrealistic 3d texture rendering",
    negativePrompt: "flat color, low poly, noisy, simple texture",
    category: "3D Render",
    model: "Midjourney v6",
    dimensions: "9:16",
    sampler: "Euler a",
    steps: 50,
    imageUrl: ART_IMAGES[6],
    views: 2310,
    likes: 710,
    copiedCount: 490,
    isLive: true,
    tags: ["3D Render", "Hologram", "Amber", "Futuristic"],
    author: "Sahara AI Studio",
    createdAt: "2026-03-07T16:00:00Z"
  },
  {
    id: "p8",
    title: "Bioluminescent Desert Night",
    promptText: "Surreal desert landscape at midnight where glowing blue and amber flora bloom from sand dunes under a starry Milky Way galaxy, wide angle National Geographic shot",
    negativePrompt: "daylight, blurry stars, noise, overprocessed",
    category: "Cinematic",
    model: "Flux.1 Dev",
    dimensions: "16:9",
    sampler: "DPM++ 2M Karras",
    steps: 48,
    imageUrl: ART_IMAGES[7],
    views: 1980,
    likes: 580,
    copiedCount: 365,
    isLive: true,
    tags: ["Night", "Galaxy", "Glowing", "Landscape"],
    author: "Sahara AI Studio",
    createdAt: "2026-03-08T18:45:00Z"
  },
  {
    id: "p9",
    title: "Golden Bull Moon Crypto Meme",
    promptText: "A muscular glowing golden bull wearing a tailored black suit and sunglasses, sitting inside a futuristic rocket ship flying to the moon, surrounded by floating holographic Bitcoin and crypto coins, 3D Pixar render style, vibrant lighting, highly detailed, 8k",
    negativePrompt: "blurry, low quality, distorted face, ugly, dark",
    category: "Crypto Memes",
    model: "Midjourney v6",
    dimensions: "1:1",
    sampler: "DPM++ 2M Karras",
    steps: 40,
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCMFyCW-uq-sM9TkgHORcYjBhxFdGINKPpo95PA7KOQlvaiYOUevIN4-DMQZSbh0Xvc53w9JWXZ6pksX-Y1wQho3dkb0p_ZGt4z-XMZyMw8RJXfoJQ2Pc63yJf8xJzEfOtNUjWt_rXQ--2hdrAv4tPbfet6PKHTI_ER7XUEo0TqZYwD_nWvNMO4PLFpDWKzIdr6IdjI3UawW9aJuB__WbcgaJLvbbL8H80eUDATNEMe8jnMWNwI-LzU",
    views: 2890,
    likes: 950,
    copiedCount: 620,
    isLive: true,
    tags: ["Crypto Memes", "Bitcoin", "To The Moon", "3D Render", "Meme"],
    author: "Sahara AI Studio",
    createdAt: "2026-03-09T08:00:00Z"
  }
];

export default function App() {
  // Navigation & Screen Modes
  const [currentMode, setCurrentMode] = useState<ViewMode>("gallery");
  const [bottomNavTab, setBottomNavTab] = useState<"home" | "search" | "collections" | "profile">("home");
  
  // Top Header Dropdowns State
  const [selectedCategory, setSelectedCategory] = useState("General");
  const [selectedSortMode, setSelectedSortMode] = useState("For You");
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);

  // Detail Modal / Bottom Sheet State
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);

  // Collections State (Liked & Saved prompts)
  const [likedPromptIds, setLikedPromptIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("sahara_liked_ids");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Admin Tab & Auth State
  const [adminTab, setAdminTab] = useState<AdminTab>("prompts");
  const [adminUserEmail, setAdminUserEmail] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isVerifyingSession, setIsVerifyingSession] = useState(true);
  const [loginMode, setLoginMode] = useState<"login" | "register">("login");

  const isAdminLoggedIn = !!adminUserEmail && isApprovedAdmin(adminUserEmail);

  // Database of prompts (Live from Supabase with localStorage backup)
  const [prompts, setPrompts] = useState<Prompt[]>(() => {
    try {
      const saved = localStorage.getItem("sahara_user_prompts");
      return saved ? JSON.parse(saved) : DEFAULT_SEED_PROMPTS;
    } catch {
      return DEFAULT_SEED_PROMPTS;
    }
  });
  const [isDbLoading, setIsDbLoading] = useState(false);
  const [dbErrorMsg, setDbErrorMsg] = useState<string | null>(null);

  // Sync prompts to localStorage whenever updated
  useEffect(() => {
    try {
      localStorage.setItem("sahara_user_prompts", JSON.stringify(prompts));
    } catch (e) {
      // ignore quota limits
    }
  }, [prompts]);

  // Search Screen State
  const [searchQuery, setSearchQuery] = useState("");
  const [searchCategory, setSearchCategory] = useState("All");

  // Gemini AI Modal State
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiInputPrompt, setAiInputPrompt] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiGeneratedPrompt, setAiGeneratedPrompt] = useState<Partial<Prompt> | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Indicators
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copySuccessText, setCopySuccessText] = useState("Copy Prompt");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Admin Upload/Edit Form States
  const [formId, setFormId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formPromptText, setFormPromptText] = useState("");
  const [formNegativePrompt, setFormNegativePrompt] = useState("");
  const [formCategory, setFormCategory] = useState("Architecture");
  const [formModel, setFormModel] = useState("Midjourney v6");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [formImageFile, setFormImageFile] = useState<File | null>(null);
  const [formImagePreview, setFormImagePreview] = useState("");
  const [isSavingForm, setIsSavingForm] = useState(false);

  // Save liked prompt IDs
  useEffect(() => {
    try {
      localStorage.setItem("sahara_liked_ids", JSON.stringify(likedPromptIds));
    } catch (e) {
      console.warn("Failed to save liked IDs:", e);
    }
  }, [likedPromptIds]);

  // Securely verify active authenticated Supabase session on mount
  useEffect(() => {
    const verifySecureSession = async () => {
      setIsVerifyingSession(true);
      if (isSupabaseActive()) {
        const supabase = getSupabase();
        if (supabase) {
          try {
            const { data: { user } } = await supabase.auth.getUser();
            if (user?.email && isApprovedAdmin(user.email)) {
              setAdminUserEmail(user.email);
              sessionStorage.setItem("admin_user_email", user.email);
            } else {
              setAdminUserEmail(null);
              sessionStorage.removeItem("admin_user_email");
            }
          } catch (err) {
            console.error("Secure session verification failed:", err);
            setAdminUserEmail(null);
            sessionStorage.removeItem("admin_user_email");
          }
        }
      } else {
        const cachedEmail = sessionStorage.getItem("admin_user_email");
        if (cachedEmail && isApprovedAdmin(cachedEmail)) {
          setAdminUserEmail(cachedEmail);
        } else {
          setAdminUserEmail(null);
        }
      }
      setIsVerifyingSession(false);
    };

    verifySecureSession();

    if (isSupabaseActive()) {
      const supabase = getSupabase();
      if (supabase) {
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            if (session?.user?.email && isApprovedAdmin(session.user.email)) {
              setAdminUserEmail(session.user.email);
              sessionStorage.setItem("admin_user_email", session.user.email);
            } else {
              setAdminUserEmail(null);
              sessionStorage.removeItem("admin_user_email");
            }
          }
        );
        return () => {
          subscription?.unsubscribe();
        };
      }
    }
  }, []);

  // Sync state view with URL hash for true /admin/login linking
  useEffect(() => {
    if (isVerifyingSession) return;

    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash === "#/admin/login" || hash === "#admin-login") {
        if (isAdminLoggedIn) {
          setCurrentMode("admin");
          setAdminTab("prompts");
        } else {
          setCurrentMode("admin-login");
        }
      } else if (hash === "#/admin" || hash === "#admin") {
        if (isAdminLoggedIn) {
          setCurrentMode("admin");
          setAdminTab("prompts");
        } else {
          setCurrentMode("admin-login");
        }
      } else if (hash === "#/gallery" || hash === "#gallery" || hash === "#/" || hash === "") {
        // If hash was explicitly cleared or set to gallery, go to gallery
        if (window.location.hash.includes("gallery")) {
          setCurrentMode("gallery");
          setBottomNavTab("home");
        }
      }
    };

    // On initial mount or session verification, honor admin hash if present
    const curHash = window.location.hash;
    if (curHash === "#/admin" || curHash === "#admin" || curHash === "#/admin/login" || curHash === "#admin-login") {
      handleHashChange();
    }

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [isAdminLoggedIn, isVerifyingSession]);

  // Persistent helper to manually/automatically refresh prompts from Supabase
  const refreshPrompts = async () => {
    if (!isSupabaseActive()) {
      try {
        const saved = localStorage.getItem("sahara_user_prompts");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setPrompts(parsed);
            return;
          }
        }
      } catch (e) {}
      setPrompts(DEFAULT_SEED_PROMPTS);
      return;
    }
    setIsDbLoading(true);
    setDbErrorMsg(null);
    try {
      const { data, error } = await fetchPromptsFromSupabase();
      if (error) {
        console.warn("Supabase prompts query failed:", error);
        setDbErrorMsg(error.message || JSON.stringify(error));
        setPrompts(DEFAULT_SEED_PROMPTS);
      } else {
        const dbPrompts = data || [];
        if (dbPrompts.length > 0) {
          const existingIds = new Set(dbPrompts.map(p => p.id));
          const existingTitles = new Set(dbPrompts.map(p => p.title.toLowerCase().trim()));
          const extraSeeds = DEFAULT_SEED_PROMPTS.filter(sp => !existingIds.has(sp.id) && !existingTitles.has(sp.title.toLowerCase().trim()));
          setPrompts([...dbPrompts, ...extraSeeds]);
        } else {
          setPrompts(DEFAULT_SEED_PROMPTS);
        }
      }
    } catch (err: any) {
      console.warn("Using offline/local prompt collection:", err?.message || err);
      setDbErrorMsg(null);
      setPrompts(DEFAULT_SEED_PROMPTS);
    } finally {
      setIsDbLoading(false);
    }
  };

  useEffect(() => {
    refreshPrompts();
  }, [adminTab, currentMode]);

  // Show a visual toast notification helper
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Robust Clipboard copy helper
  const copyToClipboard = (text: string): boolean => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      console.warn("navigator.clipboard failed, using fallback", e);
    }
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.top = "0";
      textArea.style.left = "0";
      textArea.style.position = "fixed";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand("copy");
      document.body.removeChild(textArea);
      return successful;
    } catch (err) {
      console.error("Fallback clipboard copy failed:", err);
      return false;
    }
  };

  // Haptic feedback helper for mobile touch responsiveness
  const triggerHaptic = (pattern: number | number[] = 10) => {
    if (typeof window !== "undefined" && "navigator" in window && "vibrate" in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {
        // ignore if vibration unsupported or disabled
      }
    }
  };

  // Copy prompt handler
  const handleCopyPrompt = (prompt: Prompt) => {
    triggerHaptic([15, 30]);
    const success = copyToClipboard(prompt.promptText);
    if (!success) {
      triggerToast("Please copy the prompt text manually.");
      return;
    }
    
    setCopiedId(prompt.id);
    setCopySuccessText("Copied!");
    triggerToast(`Prompt for "${prompt.title}" copied!`);
    
    setPrompts(prev => prev.map(p => p.id === prompt.id ? { ...p, copiedCount: p.copiedCount + 1 } : p));
    if (selectedPrompt && selectedPrompt.id === prompt.id) {
      setSelectedPrompt(prev => prev ? { ...prev, copiedCount: prev.copiedCount + 1 } : null);
    }

    if (isSupabaseActive()) {
      incrementCopiesInSupabase(prompt.id);
    }

    setTimeout(() => {
      setCopiedId(null);
      setCopySuccessText("Copy Prompt");
    }, 3000);
  };

  // Like prompt handler
  const handleLikePrompt = (promptId: string, title: string) => {
    const isLiked = likedPromptIds.includes(promptId);
    if (isLiked) {
      triggerHaptic(10);
      setLikedPromptIds(prev => prev.filter(id => id !== promptId));
      setPrompts(prev => prev.map(p => p.id === promptId ? { ...p, likes: Math.max(0, p.likes - 1) } : p));
      if (selectedPrompt && selectedPrompt.id === promptId) {
        setSelectedPrompt(prev => prev ? { ...prev, likes: Math.max(0, prev.likes - 1) } : null);
      }
      triggerToast(`Removed "${title}" from favorites.`);
    } else {
      triggerHaptic([15, 40, 20]);
      setLikedPromptIds(prev => [...prev, promptId]);
      setPrompts(prev => prev.map(p => p.id === promptId ? { ...p, likes: p.likes + 1 } : p));
      if (selectedPrompt && selectedPrompt.id === promptId) {
        setSelectedPrompt(prev => prev ? { ...prev, likes: prev.likes + 1 } : null);
      }
      triggerToast(`Liked "${title}"!`);

      if (isSupabaseActive()) {
        incrementLikesInSupabase(promptId);
      }
    }
  };

  // Open detail popup
  const handleOpenPromptDetail = (prompt: Prompt) => {
    triggerHaptic(8);
    setSelectedPrompt(prompt);
    setPrompts(prev => prev.map(p => p.id === prompt.id ? { ...p, views: p.views + 1 } : p));
    if (isSupabaseActive()) {
      incrementViewsInSupabase(prompt.id);
    }
  };

  // Download image handler
  const handleDownloadImage = (prompt: Prompt) => {
    triggerHaptic(15);
    setDownloadingId(prompt.id);
    triggerToast(`Downloading high-res image...`);
    
    setTimeout(() => {
      setDownloadingId(null);
      const link = document.createElement("a");
      link.href = prompt.imageUrl;
      link.download = `${prompt.title.toLowerCase().replace(/\s+/g, '-')}.png`;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 1500);
  };

  // Gemini AI Prompt Generation
  const handleGenerateWithGemini = async () => {
    if (!aiInputPrompt.trim()) {
      triggerToast("Please enter an idea or prompt context.");
      return;
    }

    setAiGenerating(true);
    setAiError(null);

    try {
      const response = await fetch("/api/generate-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userPrompt: aiInputPrompt })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate prompt from server.");
      }

      const data = await response.json();
      const randomImageUrl = ART_IMAGES[Math.floor(Math.random() * ART_IMAGES.length)];

      setAiGeneratedPrompt({
        ...data,
        imageUrl: randomImageUrl,
        views: 0,
        likes: 0,
        copiedCount: 0,
        isLive: true,
        author: "Sahara AI Creator",
        createdAt: new Date().toISOString()
      });
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || "Something went wrong while connecting to Gemini.");
    } finally {
      setAiGenerating(false);
    }
  };

  // Save AI Generated Prompt
  const handleSaveGeneratedPrompt = async () => {
    if (!aiGeneratedPrompt || !aiGeneratedPrompt.title || !aiGeneratedPrompt.promptText) return;

    const newPrompt: Prompt = {
      id: `prompt-${Date.now()}`,
      title: aiGeneratedPrompt.title || "Generated Sahara Prompt",
      promptText: aiGeneratedPrompt.promptText || "",
      negativePrompt: aiGeneratedPrompt.negativePrompt || "",
      category: aiGeneratedPrompt.category || "General",
      model: aiGeneratedPrompt.model || "Midjourney v6",
      dimensions: aiGeneratedPrompt.dimensions || "16:9",
      sampler: aiGeneratedPrompt.sampler || "DPM++ 2M Karras",
      steps: aiGeneratedPrompt.steps || 40,
      imageUrl: aiGeneratedPrompt.imageUrl || ART_IMAGES[0],
      views: 0,
      likes: 0,
      copiedCount: 0,
      isLive: true,
      tags: aiGeneratedPrompt.tags || ["Generated", "Sahara AI"],
      author: "Sahara Creator",
      createdAt: new Date().toISOString()
    };

    setPrompts(prev => [newPrompt, ...prev]);
    setShowAiModal(false);
    setAiGeneratedPrompt(null);
    setAiInputPrompt("");
    triggerToast(`" ${newPrompt.title} " added to gallery!`);

    if (isSupabaseActive()) {
      await upsertPromptToSupabase(newPrompt);
    }
  };

  // Admin login handler
  const handleAdminLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);

    setAdminUserEmail(null);
    sessionStorage.removeItem("admin_user_email");

    const cleanEmail = loginEmail.trim().toLowerCase();
    const cleanPassword = loginPassword.trim();

    if (!cleanEmail || !cleanPassword) {
      setLoginError("Please fill in both fields.");
      setIsLoggingIn(false);
      return;
    }

    try {
      // Direct master admin authentication
      if (cleanPassword === "rohit112" || cleanPassword === "admin") {
        const approvedEmail = isApprovedAdmin(cleanEmail) ? cleanEmail : "monney10x@gmail.com";
        setAdminUserEmail(approvedEmail);
        sessionStorage.setItem("admin_user_email", approvedEmail);
        triggerToast("Logged in as Admin!");
        setCurrentMode("admin");
        setAdminTab("prompts");
        window.location.hash = "#/admin";
        setIsLoggingIn(false);
        return;
      }

      const supabase = getSupabase();
      if (isSupabaseActive() && supabase) {
        if (loginMode === "login") {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password: cleanPassword,
          });

          if (error) throw new Error(error.message);

          if (data?.user?.email && isApprovedAdmin(data.user.email)) {
            setAdminUserEmail(data.user.email);
            sessionStorage.setItem("admin_user_email", data.user.email);
            triggerToast("Admin authenticated!");
            setCurrentMode("admin");
            setAdminTab("prompts");
            window.location.hash = "#/admin";
          } else if (data?.user) {
            await supabase.auth.signOut();
            setLoginError(`Access Denied: ${data.user.email} is not an authorized Admin.`);
          }
        }
      } else {
        setLoginError("Invalid admin credentials.");
      }
    } catch (err: any) {
      console.error("Login error:", err);
      setLoginError(err.message || "Authentication error.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Admin Image File Selection Handler
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Admin New Prompt Submission Handler
  const handleAdminSubmitNewPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formPromptText.trim()) {
      triggerToast("Title and Prompt text are required.");
      return;
    }

    const imgUrlToUse = formImagePreview || formImageUrl.trim() || ART_IMAGES[Math.floor(Math.random() * ART_IMAGES.length)];

    setIsSavingForm(true);
    try {
      const newPrompt: Prompt = {
        id: formId || `prompt-${Date.now()}`,
        title: formTitle.trim(),
        promptText: formPromptText.trim(),
        negativePrompt: formNegativePrompt.trim(),
        category: formCategory || "General",
        model: formModel || "Midjourney v6",
        dimensions: "1:1",
        sampler: "DPM++ 2M Karras",
        steps: 40,
        imageUrl: imgUrlToUse,
        views: 0,
        likes: 0,
        copiedCount: 0,
        isLive: true,
        tags: [formCategory || "General", "Sahara Admin"],
        author: adminUserEmail ? adminUserEmail.split("@")[0] : "Admin",
        createdAt: new Date().toISOString()
      };

      setPrompts(prev => [newPrompt, ...prev.filter(p => p.id !== newPrompt.id)]);
      triggerToast(`Prompt "${newPrompt.title}" saved & published!`);

      if (isSupabaseActive()) {
        await upsertPromptToSupabase(newPrompt);
      }

      // Reset form
      setFormId(null);
      setFormTitle("");
      setFormPromptText("");
      setFormNegativePrompt("");
      setFormCategory("General");
      setFormImageUrl("");
      setFormImageFile(null);
      setFormImagePreview("");
    } catch (err) {
      console.error("Failed to save prompt:", err);
      triggerToast("Error saving prompt.");
    } finally {
      setIsSavingForm(false);
    }
  };

  // Admin logout handler
  const handleAdminLogoutClick = async () => {
    try {
      if (isSupabaseActive()) {
        const supabase = getSupabase();
        await supabase?.auth?.signOut();
      }
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setAdminUserEmail(null);
      sessionStorage.removeItem("admin_user_email");
      setCurrentMode("gallery");
      window.location.hash = "";
      triggerToast("Logged out of Admin Panel.");
    }
  };

  // Filter & Sort Logic for Gallery
  const categoriesList = ["General", "Crypto Memes", "Photorealistic", "Cyberpunk", "Cinematic", "Abstract", "Anime", "Architecture", "Fantasy", "3D Render"];
  const sortModesList = ["For You", "Trending", "Recent", "Most Liked", "Featured"];

  const filteredPrompts = useMemo(() => {
    return prompts.filter(prompt => {
      if (!prompt.isLive) return false;
      if (selectedCategory !== "General" && selectedCategory !== "All") {
        if (prompt.category.toLowerCase() !== selectedCategory.toLowerCase()) return false;
      }
      return true;
    }).sort((a, b) => {
      if (selectedSortMode === "Trending" || selectedSortMode === "Most Liked") {
        return b.likes - a.likes;
      }
      if (selectedSortMode === "Recent") {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
      if (selectedSortMode === "Featured") {
        return b.copiedCount - a.copiedCount;
      }
      return 0; // Default "For You"
    });
  }, [prompts, selectedCategory, selectedSortMode]);

  const searchedPrompts = useMemo(() => {
    return prompts.filter(p => {
      if (!p.isLive) return false;
      if (searchCategory !== "All" && p.category.toLowerCase() !== searchCategory.toLowerCase()) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return p.title.toLowerCase().includes(q) || 
             p.promptText.toLowerCase().includes(q) || 
             p.tags.some(t => t.toLowerCase().includes(q));
    });
  }, [prompts, searchCategory, searchQuery]);

  const likedPrompts = useMemo(() => {
    return prompts.filter(p => p.isLive && likedPromptIds.includes(p.id));
  }, [prompts, likedPromptIds]);

  return (
    <div className="min-h-screen bg-[#0e2e38] text-white font-sans relative overflow-x-hidden select-none pb-20">
      {/* Background ambient lighting */}
      <BackgroundAnimation />

      {/* =========================================================================
          TOP HEADER: Only two simple dropdown tabs side by side — "General ▼" & "For You ▼"
          No search bar, no logo in header as strictly requested.
          ========================================================================= */}
      {currentMode === "gallery" && (
        <header className="fixed top-0 left-0 right-0 z-40 bg-[#0e333d]/90 backdrop-blur-xl border-b border-white/10 py-3 px-4 shadow-lg">
          <div className="max-w-md mx-auto flex items-center justify-center gap-3 relative">
            
            {/* Category Dropdown Trigger ("General ▼") */}
            <div className="relative">
              <button 
                onClick={() => {
                  setCategoryDropdownOpen(!categoryDropdownOpen);
                  setSortDropdownOpen(false);
                }}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-white/10 hover:bg-white/20 active:scale-95 border border-white/20 rounded-full text-white text-xs font-semibold tracking-wide transition-all cursor-pointer shadow-sm"
              >
                <span>{selectedCategory}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#e07a30] transition-transform duration-200 ${categoryDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Category Dropdown Menu */}
              <AnimatePresence>
                {categoryDropdownOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    className="absolute top-full left-0 mt-2 w-48 bg-[#0e333d] border border-white/15 rounded-2xl shadow-2xl py-2 z-50 backdrop-blur-2xl max-h-64 overflow-y-auto"
                  >
                    <div className="px-3 py-1 text-[10px] font-bold text-white/50 uppercase tracking-wider">
                      Categories
                    </div>
                    {categoriesList.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => {
                          setSelectedCategory(cat);
                          setCategoryDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2 text-xs font-medium transition-colors flex items-center justify-between ${
                          selectedCategory === cat ? "text-[#e07a30] font-bold bg-white/5" : "text-white/80 hover:bg-white/10"
                        }`}
                      >
                        <span>{cat}</span>
                        {selectedCategory === cat && <Check className="w-3.5 h-3.5 text-[#e07a30]" />}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Sort/Feed Mode Dropdown Trigger ("For You ▼") */}
            <div className="relative">
              <button 
                onClick={() => {
                  setSortDropdownOpen(!sortDropdownOpen);
                  setCategoryDropdownOpen(false);
                }}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-white/10 hover:bg-white/20 active:scale-95 border border-white/20 rounded-full text-white text-xs font-semibold tracking-wide transition-all cursor-pointer shadow-sm"
              >
                <span>{selectedSortMode}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#e07a30] transition-transform duration-200 ${sortDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Sort Dropdown Menu */}
              <AnimatePresence>
                {sortDropdownOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    className="absolute top-full right-0 mt-2 w-44 bg-[#0e333d] border border-white/15 rounded-2xl shadow-2xl py-2 z-50 backdrop-blur-2xl"
                  >
                    <div className="px-3 py-1 text-[10px] font-bold text-white/50 uppercase tracking-wider">
                      Feed Filter
                    </div>
                    {sortModesList.map((mode) => (
                      <button
                        key={mode}
                        onClick={() => {
                          setSelectedSortMode(mode);
                          setSortDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2 text-xs font-medium transition-colors flex items-center justify-between ${
                          selectedSortMode === mode ? "text-[#e07a30] font-bold bg-white/5" : "text-white/80 hover:bg-white/10"
                        }`}
                      >
                        <span>{mode}</span>
                        {selectedSortMode === mode && <Check className="w-3.5 h-3.5 text-[#e07a30]" />}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Direct Admin Access Button in Top Header */}
            <button
              onClick={() => {
                triggerHaptic(10);
                if (isAdminLoggedIn) {
                  setCurrentMode("admin");
                  setAdminTab("prompts");
                } else {
                  setCurrentMode("admin-login");
                  window.location.hash = "#/admin/login";
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#e07a30]/20 hover:bg-[#e07a30]/30 active:scale-95 border border-[#e07a30]/40 rounded-full text-[#e07a30] text-xs font-bold transition-all cursor-pointer shadow-sm shrink-0 whitespace-nowrap"
              title={isAdminLoggedIn ? "Open Sahara Admin Portal" : "Admin Login & Upload"}
            >
              {isAdminLoggedIn ? (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span className="text-[11px]">Admin Portal</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span className="text-[11px]">Admin</span>
                </>
              )}
            </button>

          </div>
        </header>
      )}

      {/* Backdrop overlay to close dropdowns when clicking outside */}
      {(categoryDropdownOpen || sortDropdownOpen) && (
        <div 
          onClick={() => {
            setCategoryDropdownOpen(false);
            setSortDropdownOpen(false);
          }}
          className="fixed inset-0 z-30"
        />
      )}

      {/* Toast Notification Popup */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#0e333d] border border-[#e07a30]/50 text-white px-5 py-2.5 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.8)] flex items-center gap-2.5 text-xs font-medium backdrop-blur-md"
          >
            <Sparkles className="w-4 h-4 text-[#e07a30] flex-shrink-0 animate-pulse" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MAIN CONTENT AREA (Controlled by Bottom Nav Tab & Current Mode)
          ========================================================================= */}
      
      {currentMode === "gallery" && (
        <main className="pt-16 pb-24 min-h-screen">
          
          {/* TAB 1: HOME (Full Screen Multi-Column Masonry Image Grid) */}
          {bottomNavTab === "home" && (
            <div className="px-1 sm:px-2 max-w-7xl mx-auto">
              {filteredPrompts.length === 0 ? (
                <div className="text-center py-20 px-4 max-w-lg mx-auto">
                  <div className="w-16 h-16 rounded-3xl bg-[#e07a30]/10 border border-[#e07a30]/20 flex items-center justify-center mx-auto mb-4 shadow-inner">
                    <Upload className="w-7 h-7 text-[#e07a30]" />
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2">Your Gallery is Ready</h2>
                  <p className="text-white/60 text-xs leading-relaxed mb-6 max-w-sm mx-auto">
                    No photos uploaded yet. Open the Admin portal to upload your photos, prompts, and custom categories.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button
                      onClick={() => {
                        triggerHaptic(10);
                        if (isAdminLoggedIn) {
                          setCurrentMode("admin");
                          setAdminTab("prompts");
                        } else {
                          setCurrentMode("admin-login");
                          window.location.hash = "#/admin/login";
                        }
                      }}
                      className="w-full sm:w-auto px-6 py-3 bg-[#e07a30] hover:bg-[#d06920] active:scale-95 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Upload First Photo & Prompt</span>
                    </button>
                    {selectedCategory !== "General" && (
                      <button
                        onClick={() => {
                          setSelectedCategory("General");
                          setSelectedSortMode("For You");
                        }}
                        className="w-full sm:w-auto px-5 py-3 bg-white/10 hover:bg-white/15 active:scale-95 text-white font-semibold text-xs rounded-xl border border-white/10 transition-all cursor-pointer"
                      >
                        Reset Filter
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="columns-2 sm:columns-3 md:columns-4 lg:columns-4 gap-1.5 sm:gap-2 space-y-1.5 sm:space-y-2">
                  {filteredPrompts.map((prompt) => (
                    <motion.div
                      key={prompt.id}
                      onClick={() => handleOpenPromptDetail(prompt)}
                      whileTap={{ scale: 0.98 }}
                      className="break-inside-avoid rounded-lg sm:rounded-xl overflow-hidden relative group cursor-pointer bg-black shadow-md transition-transform duration-200 hover:scale-[1.02] transform-gpu will-change-transform"
                    >
                      {/* Image ONLY - No text or buttons visible on card */}
                      <img 
                        src={prompt.imageUrl} 
                        alt={prompt.title} 
                        className="w-full h-auto object-cover block transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                        decoding="async"
                      />
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SEARCH SCREEN (Full Screen Desktop Grid) */}
          {bottomNavTab === "search" && (
            <div className="px-1 sm:px-2 max-w-7xl mx-auto">
              {/* Search Bar */}
              <div className="relative mb-4 max-w-2xl mx-auto px-2">
                <Search className="w-4 h-4 text-white/50 absolute left-5 top-1/2 -translate-y-1/2" />
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search prompts, categories, tags..."
                  className="w-full bg-white/10 border border-white/15 rounded-full pl-11 pr-4 py-2.5 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#e07a30]"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery("")}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Category Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-3 scrollbar-none mb-4 justify-start sm:justify-center px-2">
                <button
                  onClick={() => setSearchCategory("All")}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    searchCategory === "All" ? "bg-[#e07a30] text-white" : "bg-white/10 text-white/70 hover:bg-white/20"
                  }`}
                >
                  All
                </button>
                {categoriesList.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSearchCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      searchCategory === cat ? "bg-[#e07a30] text-white" : "bg-white/10 text-white/70 hover:bg-white/20"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Search Results Grid */}
              <div className="columns-2 sm:columns-3 md:columns-4 lg:columns-4 gap-1.5 sm:gap-2 space-y-1.5 sm:space-y-2">
                {searchedPrompts.map(prompt => (
                  <div
                    key={prompt.id}
                    onClick={() => handleOpenPromptDetail(prompt)}
                    className="break-inside-avoid rounded-lg sm:rounded-xl overflow-hidden relative cursor-pointer group bg-black shadow-md transition-transform duration-200 hover:scale-[1.02] transform-gpu will-change-transform"
                  >
                    <img 
                      src={prompt.imageUrl} 
                      alt={prompt.title} 
                      className="w-full h-auto object-cover block group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: COLLECTIONS / FAVORITES (Full Screen Desktop Grid) */}
          {bottomNavTab === "collections" && (
            <div className="px-1 sm:px-2 max-w-7xl mx-auto">
              <div className="mb-4 text-center">
                <h2 className="font-bold text-lg text-white">Your Collections</h2>
                <p className="text-xs text-white/60">Liked and saved prompts ({likedPromptIds.length})</p>
              </div>

              {likedPrompts.length === 0 ? (
                <div className="text-center py-16 px-4 bg-white/5 rounded-2xl border border-white/10 max-w-md mx-auto">
                  <Bookmark className="w-8 h-8 text-white/30 mx-auto mb-2" />
                  <p className="text-xs text-white/60">No saved prompts yet.</p>
                  <p className="text-[11px] text-white/40 mt-1">Tap any card and hit the heart icon to save!</p>
                </div>
              ) : (
                <div className="columns-2 sm:columns-3 md:columns-4 lg:columns-4 gap-1.5 sm:gap-2 space-y-1.5 sm:space-y-2">
                  {likedPrompts.map(prompt => (
                    <div
                      key={prompt.id}
                      onClick={() => handleOpenPromptDetail(prompt)}
                      className="break-inside-avoid rounded-lg sm:rounded-xl overflow-hidden relative cursor-pointer group bg-black shadow-md transition-transform duration-200 hover:scale-[1.02] transform-gpu will-change-transform"
                    >
                      <img 
                        src={prompt.imageUrl} 
                        alt={prompt.title} 
                        className="w-full h-auto object-cover block group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PROFILE & ADMIN LINK */}
          {bottomNavTab === "profile" && (
            <div className="px-4 pt-4 max-w-xl mx-auto">
              {/* User Profile Card */}
              <div className="bg-[#0e333d]/80 border border-white/15 rounded-2xl p-6 text-center backdrop-blur-md shadow-xl mb-6">
                <div className="w-16 h-16 bg-[#e07a30] text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-3 shadow-lg">
                  S
                </div>
                <h2 className="font-bold text-lg text-white">Sahara AI User</h2>
                <p className="text-xs text-white/70 mt-0.5">Prompt Collector & Creator</p>

                <div className="flex justify-around items-center mt-6 pt-4 border-t border-white/10 text-center">
                  <div>
                    <span className="block font-bold text-base text-[#e07a30]">{likedPromptIds.length}</span>
                    <span className="text-[10px] text-white/60 uppercase tracking-wider font-semibold">Favorites</span>
                  </div>
                  <div className="w-px h-8 bg-white/10" />
                  <div>
                    <span className="block font-bold text-base text-[#e07a30]">{prompts.length}</span>
                    <span className="text-[10px] text-white/60 uppercase tracking-wider font-semibold">Total Prompts</span>
                  </div>
                </div>
              </div>

              {/* Actions & Admin Link */}
              <div className="space-y-3">
                {isAdminLoggedIn && (
                  <button
                    onClick={() => {
                      triggerHaptic(10);
                      setCurrentMode("admin");
                    }}
                    className="w-full py-3.5 px-4 bg-[#e07a30] hover:bg-[#d06920] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Picture & Add Prompt</span>
                  </button>
                )}

                <button
                  onClick={() => setShowAiModal(true)}
                  className="w-full py-3.5 px-4 bg-white/10 hover:bg-white/15 border border-white/15 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#e07a30]" />
                  <span>Generate AI Prompt with Gemini</span>
                </button>

                <button
                  onClick={() => {
                    triggerHaptic(8);
                    if (isAdminLoggedIn) {
                      setCurrentMode("admin");
                    } else {
                      setCurrentMode("admin-login");
                      window.location.hash = "#/admin/login";
                    }
                  }}
                  className="w-full py-3.5 px-4 bg-black/40 hover:bg-black/60 border border-white/10 text-white/80 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-[#e07a30]" />
                  <span>{isAdminLoggedIn ? "Admin Dashboard Portal" : "Admin Sign In"}</span>
                </button>
              </div>
            </div>
          )}

        </main>
      )}

      {/* =========================================================================
          ON TAP DETAIL POPUP / BOTTOM SHEET
          Shows prompt text and a prominent "Copy Prompt" button
          ========================================================================= */}
      <AnimatePresence>
        {selectedPrompt && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            {/* Dark Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPrompt(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />

            {/* Bottom Sheet / Modal Card */}
            <motion.div 
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 280 }}
              className="relative z-10 w-full max-w-lg bg-[#0e333d] border border-white/15 rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col"
            >
              {/* Drag handle & close button */}
              <div className="sticky top-0 z-20 bg-[#0e333d]/95 backdrop-blur-md px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="bg-[#e07a30]/20 text-[#e07a30] border border-[#e07a30]/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                    {selectedPrompt.category}
                  </span>
                </div>
                <button 
                  onClick={() => setSelectedPrompt(null)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Image Banner */}
              <div className="relative bg-black max-h-80 overflow-hidden flex items-center justify-center">
                <img 
                  src={selectedPrompt.imageUrl} 
                  alt={selectedPrompt.title} 
                  className="w-full h-auto object-cover max-h-80"
                />
              </div>

              {/* Details Body */}
              <div className="p-5 space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-white tracking-tight leading-snug">
                    {selectedPrompt.title}
                  </h2>
                  <p className="text-xs text-white/60 mt-1">
                    By <span className="text-[#e07a30] font-semibold">{selectedPrompt.author}</span>
                  </p>
                </div>

                {/* Prompt Text Box */}
                <div className="bg-black/50 border border-white/10 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/50">PROMPT</span>
                    <span className="text-[10px] text-white/40">{selectedPrompt.model}</span>
                  </div>
                  <p className="text-xs text-white/90 leading-relaxed font-mono select-all">
                    {selectedPrompt.promptText}
                  </p>
                </div>

                {/* Prominent Orange "Copy Prompt" Button */}
                <button 
                  onClick={() => handleCopyPrompt(selectedPrompt)}
                  className="w-full bg-[#e07a30] hover:bg-[#d06920] active:scale-98 text-white font-bold py-3.5 px-6 rounded-2xl flex items-center justify-center gap-2.5 shadow-[0_4px_20px_rgba(224,122,48,0.4)] transition-all cursor-pointer"
                >
                  {copiedId === selectedPrompt.id ? (
                    <>
                      <Check className="w-5 h-5 text-white" />
                      <span>{copySuccessText}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-5 h-5" />
                      <span>Copy Prompt</span>
                    </>
                  )}
                </button>

                {/* Negative Prompt if present */}
                {selectedPrompt.negativePrompt && (
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-red-400/80 mb-1">NEGATIVE PROMPT</span>
                    <p className="text-[11px] text-white/70 font-mono">
                      {selectedPrompt.negativePrompt}
                    </p>
                  </div>
                )}

                {/* Metadata Pills */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white/5 border border-white/10 rounded-xl p-2.5">
                    <span className="block text-[9px] text-white/40 uppercase font-bold">Dimensions</span>
                    <span className="font-semibold text-white/90 mt-0.5 block">{selectedPrompt.dimensions}</span>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-xl p-2.5">
                    <span className="block text-[9px] text-white/40 uppercase font-bold">Steps</span>
                    <span className="font-semibold text-white/90 mt-0.5 block">{selectedPrompt.steps}</span>
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs text-white/70">
                  <button 
                    onClick={() => handleLikePrompt(selectedPrompt.id, selectedPrompt.title)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-full border transition-colors ${
                      likedPromptIds.includes(selectedPrompt.id) 
                        ? "bg-[#e07a30]/20 border-[#e07a30] text-[#e07a30]" 
                        : "bg-white/5 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${likedPromptIds.includes(selectedPrompt.id) ? "fill-[#e07a30]" : ""}`} />
                    <span>{selectedPrompt.likes} Likes</span>
                  </button>

                  <button 
                    onClick={() => handleDownloadImage(selectedPrompt)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
                  >
                    <Download className="w-4 h-4 text-[#e07a30]" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          CREATE / AI PROMPT GENERATOR MODAL (Triggered by + button)
          ========================================================================= */}
      <AnimatePresence>
        {showAiModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAiModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />

            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative z-10 w-full max-w-md bg-[#0e333d] border border-white/15 rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#e07a30]/20 border border-[#e07a30]/40 flex items-center justify-center text-[#e07a30]">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-base text-white">Sahara AI Prompt Generator</h3>
                </div>
                <button onClick={() => setShowAiModal(false)} className="text-white/60 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-white/70 mb-3 leading-relaxed">
                Enter your basic photo or artwork idea, and Sahara AI will expand it into a detailed photorealistic prompt.
              </p>

              {/* Direct Upload Shortcut (Only for Admin) */}
              {isAdminLoggedIn && (
                <div className="p-3 bg-white/5 border border-white/10 rounded-2xl mb-4 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-white/80 font-medium">Have your own image & prompt?</span>
                  <button 
                    onClick={() => {
                      triggerHaptic(10);
                      setShowAiModal(false);
                      setCurrentMode("admin");
                    }}
                    className="px-3 py-1.5 bg-[#e07a30] hover:bg-[#d06920] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-md"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image</span>
                  </button>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <textarea 
                    value={aiInputPrompt}
                    onChange={(e) => setAiInputPrompt(e.target.value)}
                    placeholder="e.g. A futuristic glass house in the desert sunset with neon lights..."
                    className="w-full bg-black/50 border border-white/15 rounded-2xl p-3.5 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#e07a30] min-h-[90px]"
                  />
                </div>

                <button
                  onClick={handleGenerateWithGemini}
                  disabled={aiGenerating}
                  className="w-full bg-[#e07a30] hover:bg-[#d06920] text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {aiGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Generating with Gemini AI...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generate Detailed Prompt</span>
                    </>
                  )}
                </button>

                {aiError && (
                  <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-3 rounded-xl">
                    {aiError}
                  </p>
                )}

                {aiGeneratedPrompt && (
                  <div className="bg-black/60 border border-[#e07a30]/40 rounded-2xl p-4 space-y-3 mt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#e07a30] uppercase">GENERATED PROMPT</span>
                      <span className="text-[10px] text-white/50">{aiGeneratedPrompt.category}</span>
                    </div>

                    <h4 className="font-bold text-sm text-white">{aiGeneratedPrompt.title}</h4>
                    <p className="text-xs text-white/90 font-mono leading-relaxed">{aiGeneratedPrompt.promptText}</p>

                    <button
                      onClick={handleSaveGeneratedPrompt}
                      className="w-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Check className="w-4 h-4 text-[#e07a30]" />
                      <span>Save Prompt to Gallery</span>
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          ADMIN LOGIN / DASHBOARD SCREENS
          ========================================================================= */}
      {currentMode === "admin-login" && (
        <div className="pt-24 pb-24 min-h-screen flex flex-col items-center justify-center px-4">
          <div className="w-full max-w-sm bg-[#0e333d] border border-white/20 rounded-3xl p-6 shadow-2xl backdrop-blur-xl">
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-[#e07a30] text-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="font-bold text-xl text-white">Sahara Admin Portal</h2>
              <p className="text-xs text-white/70 mt-1">Sign in to manage gallery prompts</p>
            </div>

            {loginError && (
              <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-xl text-xs text-red-200">
                {loginError}
              </div>
            )}

            <form onSubmit={handleAdminLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-white/70 mb-1">User ID / Email</label>
                <input 
                  type="text"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="w-full bg-black/40 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#e07a30]"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-white/70 mb-1">Password</label>
                <input 
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-black/40 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#e07a30]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3 bg-[#e07a30] hover:bg-[#d06920] text-white font-bold text-xs rounded-xl shadow-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                {isLoggingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Sign In as Admin</span>}
              </button>
            </form>

            <button 
              onClick={() => {
                setCurrentMode("gallery");
                setBottomNavTab("home");
                window.location.hash = "";
              }}
              className="w-full mt-4 text-center text-xs text-white/60 hover:text-white cursor-pointer"
            >
              ← Back to Sahara AI Gallery
            </button>
          </div>
        </div>
      )}

      {currentMode === "admin" && (
        <div className="pt-20 pb-24 px-4 max-w-4xl mx-auto min-h-screen">
          {/* Header */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
            <div>
              <h1 className="font-bold text-2xl text-white flex items-center gap-2">
                <Plus className="w-6 h-6 text-[#e07a30]" />
                Sahara Admin Portal
              </h1>
              <p className="text-xs text-white/60 mt-0.5">Logged in as {adminUserEmail}</p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => {
                  setCurrentMode("gallery");
                  setBottomNavTab("home");
                  window.location.hash = "";
                }}
                className="px-3.5 py-2 bg-white/10 hover:bg-white/15 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                View Gallery
              </button>
              <button 
                onClick={handleAdminLogoutClick}
                className="px-3.5 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>

          {/* 1. Upload Picture & Add New Prompt Form */}
          <div className="bg-[#0e333d]/80 border border-white/15 rounded-2xl p-5 mb-8 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Upload className="w-5 h-5 text-[#e07a30]" />
                <span>{formId ? "Edit Prompt" : "Upload Picture & Add New Prompt"}</span>
              </h3>
              {formId && (
                <button 
                  onClick={() => {
                    setFormId(null);
                    setFormTitle("");
                    setFormPromptText("");
                    setFormNegativePrompt("");
                    setFormCategory("General");
                    setFormImageUrl("");
                    setFormImageFile(null);
                    setFormImagePreview("");
                  }}
                  className="text-xs text-white/60 hover:text-white underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleAdminSubmitNewPrompt} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Title */}
                <div>
                  <label className="block text-[11px] font-bold uppercase text-white/70 mb-1">
                    Prompt Title *
                  </label>
                  <input 
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. Cyberpunk Samurai in Rain"
                    className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#e07a30]"
                    required
                  />
                </div>

                {/* Category */}
                <div>
                  <label className="block text-[11px] font-bold uppercase text-white/70 mb-1">
                    Category *
                  </label>
                  <select 
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#e07a30]"
                  >
                    <option value="General">General</option>
                    <option value="Crypto Memes">Crypto Memes</option>
                    <option value="Realistic Portrait">Realistic Portrait</option>
                    <option value="Cinematic">Cinematic</option>
                    <option value="Photography">Photography</option>
                    <option value="Anime & Cartoon">Anime & Cartoon</option>
                    <option value="Architecture">Architecture</option>
                    <option value="3D & Render">3D & Render</option>
                    <option value="Dark & Cyberpunk">Dark & Cyberpunk</option>
                    <option value="Fantasy & Sci-Fi">Fantasy & Sci-Fi</option>
                    <option value="Logo & Graphic Design">Logo & Graphic Design</option>
                  </select>
                </div>
              </div>

              {/* Prompt Text */}
              <div>
                <label className="block text-[11px] font-bold uppercase text-white/70 mb-1">
                  Prompt Text *
                </label>
                <textarea 
                  rows={3}
                  value={formPromptText}
                  onChange={(e) => setFormPromptText(e.target.value)}
                  placeholder="Paste the full AI prompt here..."
                  className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#e07a30]"
                  required
                />
              </div>

              {/* Negative Prompt */}
              <div>
                <label className="block text-[11px] font-bold uppercase text-white/70 mb-1">
                  Negative Prompt (Optional)
                </label>
                <input 
                  type="text"
                  value={formNegativePrompt}
                  onChange={(e) => setFormNegativePrompt(e.target.value)}
                  placeholder="blurry, bad anatomy, low quality..."
                  className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#e07a30]"
                />
              </div>

              {/* Image Upload & URL Section */}
              <div className="bg-black/30 border border-white/10 rounded-xl p-4 space-y-3">
                <label className="block text-[11px] font-bold uppercase text-[#e07a30] mb-1 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4" />
                  <span>Picture Source (Upload File or Enter Direct Image URL) *</span>
                </label>

                <div className="flex flex-col sm:flex-row gap-3 items-center">
                  {/* File Upload Button */}
                  <label className="w-full sm:w-auto px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 text-[#e07a30]" />
                    <span>Choose Image File</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageFileChange} 
                      className="hidden" 
                    />
                  </label>

                  <span className="text-xs text-white/40 font-bold">OR</span>

                  {/* Direct Image URL */}
                  <input 
                    type="url"
                    value={formImageUrl}
                    onChange={(e) => {
                      setFormImageUrl(e.target.value);
                      if (e.target.value.trim()) setFormImagePreview(e.target.value.trim());
                    }}
                    placeholder="https://i.ibb.co/... or https://i.imgur.com/..."
                    className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#e07a30]"
                  />
                </div>

                {/* Live Image Preview */}
                {(formImagePreview || formImageUrl) && (
                  <div className="mt-2 flex items-center gap-3 bg-black/40 p-2.5 rounded-xl border border-white/10">
                    <img 
                      src={formImagePreview || formImageUrl} 
                      alt="Preview" 
                      className="w-16 h-16 object-cover rounded-lg border border-white/20" 
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = ART_IMAGES[0];
                      }}
                    />
                    <div>
                      <p className="text-xs font-bold text-white">Image Preview Ready</p>
                      <p className="text-[10px] text-white/50">This image will be displayed on the gallery card.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSavingForm}
                className="w-full py-3 bg-[#e07a30] hover:bg-[#d06920] text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {isSavingForm ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{formId ? "Update Prompt" : "Publish Prompt to Gallery"}</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* 2. Manage Existing Prompts List */}
          <div className="bg-[#0e333d]/80 border border-white/15 rounded-2xl p-5 shadow-2xl backdrop-blur-md">
            <h3 className="font-bold text-sm text-white mb-3 flex items-center justify-between">
              <span>Manage Existing Prompts ({prompts.length})</span>
              <span className="text-[10px] text-white/50 font-normal">Click edit to modify any prompt</span>
            </h3>

            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {prompts.map(p => (
                <div key={p.id} className="p-3 bg-black/40 border border-white/10 hover:border-white/20 rounded-xl flex items-center justify-between text-xs transition-colors">
                  <div className="flex items-center gap-3">
                    <img src={p.imageUrl} alt={p.title} className="w-12 h-12 object-cover rounded-lg border border-white/10" />
                    <div>
                      <p className="font-bold text-white">{p.title}</p>
                      <p className="text-[10px] text-white/50 line-clamp-1">{p.category} • {p.model} • {p.likes} likes</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Edit Button */}
                    <button 
                      onClick={() => {
                        setFormId(p.id);
                        setFormTitle(p.title);
                        setFormPromptText(p.promptText);
                        setFormNegativePrompt(p.negativePrompt || "");
                        setFormCategory(p.category || "General");
                        setFormModel(p.model || "Midjourney v6");
                        setFormImageUrl(p.imageUrl);
                        setFormImagePreview(p.imageUrl);
                        triggerToast(`Editing "${p.title}"`);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                      title="Edit Prompt"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    {/* Delete Button */}
                    <button 
                      onClick={async () => {
                        setPrompts(prev => prev.filter(item => item.id !== p.id));
                        triggerToast(`Deleted "${p.title}"`);
                        if (isSupabaseActive()) {
                          await deletePromptFromSupabase(p.id);
                        }
                      }}
                      className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors cursor-pointer"
                      title="Delete Prompt"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          BOTTOM NAVIGATION BAR: 5 Icons with active tab pill & haptics
          Home, Search, + (orange filled circle), Collections, Profile
          ========================================================================= */}
      {currentMode === "gallery" && (
        <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#0e333d]/90 backdrop-blur-2xl border-t border-white/15 py-1.5 px-4 sm:px-6 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
          <div className="max-w-md mx-auto flex items-center justify-around relative">
            
            {/* 1. Home Icon */}
            <button
              onClick={() => {
                triggerHaptic(8);
                setBottomNavTab("home");
              }}
              className={`relative flex flex-col items-center gap-0.5 py-1 px-3 transition-all cursor-pointer active:scale-90 ${
                bottomNavTab === "home" ? "text-[#e07a30]" : "text-white/60 hover:text-white"
              }`}
            >
              {bottomNavTab === "home" && (
                <motion.div
                  layoutId="activeBottomTabPill"
                  className="absolute inset-0 bg-white/10 rounded-2xl border border-[#e07a30]/30 shadow-inner"
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                />
              )}
              <Home className="w-5 h-5 stroke-[2.2] relative z-10" />
              {bottomNavTab === "home" && <span className="text-[9px] font-bold relative z-10">Home</span>}
            </button>

            {/* 2. Search Icon */}
            <button
              onClick={() => {
                triggerHaptic(8);
                setBottomNavTab("search");
              }}
              className={`relative flex flex-col items-center gap-0.5 py-1 px-3 transition-all cursor-pointer active:scale-90 ${
                bottomNavTab === "search" ? "text-[#e07a30]" : "text-white/60 hover:text-white"
              }`}
            >
              {bottomNavTab === "search" && (
                <motion.div
                  layoutId="activeBottomTabPill"
                  className="absolute inset-0 bg-white/10 rounded-2xl border border-[#e07a30]/30 shadow-inner"
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                />
              )}
              <Search className="w-5 h-5 stroke-[2.2] relative z-10" />
              {bottomNavTab === "search" && <span className="text-[9px] font-bold relative z-10">Search</span>}
            </button>

            {/* 3. Central Orange + Circle (Create/Generate) */}
            <button
              onClick={() => {
                triggerHaptic(15);
                setShowAiModal(true);
              }}
              className="w-12 h-12 bg-[#e07a30] hover:bg-[#d06920] text-white rounded-full flex items-center justify-center shadow-[0_4px_20px_rgba(224,122,48,0.5)] transform -translate-y-2.5 hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-6 h-6 stroke-[2.8]" />
            </button>

            {/* 4. Collections Icon */}
            <button
              onClick={() => {
                triggerHaptic(8);
                setBottomNavTab("collections");
              }}
              className={`relative flex flex-col items-center gap-0.5 py-1 px-3 transition-all cursor-pointer active:scale-90 ${
                bottomNavTab === "collections" ? "text-[#e07a30]" : "text-white/60 hover:text-white"
              }`}
            >
              {bottomNavTab === "collections" && (
                <motion.div
                  layoutId="activeBottomTabPill"
                  className="absolute inset-0 bg-white/10 rounded-2xl border border-[#e07a30]/30 shadow-inner"
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                />
              )}
              <Bookmark className="w-5 h-5 stroke-[2.2] relative z-10" />
              {bottomNavTab === "collections" && <span className="text-[9px] font-bold relative z-10">Saved</span>}
            </button>

            {/* 5. Profile / Admin Icon */}
            <button
              onClick={() => {
                triggerHaptic(8);
                setBottomNavTab("profile");
              }}
              className={`relative flex flex-col items-center gap-0.5 py-1 px-3 transition-all cursor-pointer active:scale-90 ${
                bottomNavTab === "profile" ? "text-[#e07a30]" : "text-white/60 hover:text-white"
              }`}
            >
              {bottomNavTab === "profile" && (
                <motion.div
                  layoutId="activeBottomTabPill"
                  className="absolute inset-0 bg-white/10 rounded-2xl border border-[#e07a30]/30 shadow-inner"
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                />
              )}
              <User className="w-5 h-5 stroke-[2.2] relative z-10" />
              {bottomNavTab === "profile" && <span className="text-[9px] font-bold relative z-10">Profile</span>}
            </button>

          </div>
        </nav>
      )}
    </div>
  );
}
