import React, { useState, useEffect, useRef } from "react";
import { 
  Search, 
  User, 
  Heart, 
  Eye, 
  EyeOff,
  Copy, 
  Check, 
  Download, 
  MessageSquare, 
  Ban, 
  Cpu, 
  Maximize2, 
  ChevronRight, 
  ChevronLeft, 
  LayoutDashboard, 
  TrendingUp, 
  Upload, 
  Terminal, 
  Settings, 
  LogOut, 
  Edit2, 
  Trash2, 
  Grid, 
  Filter, 
  Plus, 
  Sparkles, 
  CheckCircle, 
  ArrowLeft, 
  Loader2, 
  Image as ImageIcon,
  Lock,
  ShieldAlert,
  KeyRound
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
  deletePromptFromSupabase,
  incrementViewsInSupabase,
  incrementLikesInSupabase,
  incrementCopiesInSupabase,
  seedInitialPromptsToSupabase,
  uploadImageToSupabaseStorage
} from "./lib/supabase";

// Predefined beautiful warm-minimalist stock photos for user-uploaded or generated prompts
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

export default function App() {
  // Navigation & Screen Modes
  const [currentMode, setCurrentMode] = useState<ViewMode>("gallery");
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [adminTab, setAdminTab] = useState<AdminTab>("prompts");

  // Admin Authentication State
  const [adminUserEmail, setAdminUserEmail] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isVerifyingSession, setIsVerifyingSession] = useState(true);
  const [loginMode, setLoginMode] = useState<"login" | "register">("login");

  const isAdminLoggedIn = !!adminUserEmail && isApprovedAdmin(adminUserEmail);

  // Securely verify active authenticated Supabase session on mount
  useEffect(() => {
    const verifySecureSession = async () => {
      setIsVerifyingSession(true);
      if (isSupabaseActive()) {
        const supabase = getSupabase();
        if (supabase) {
          try {
            // Retrieve session and call getUser() to securely validate the JWT key on Supabase backend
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
        // No live Supabase credentials configured - retrieve cached fallback session if valid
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

    // Listen to real-time auth changes from the Supabase client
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
    if (isVerifyingSession) return; // Prevent premature redirection before secure verification finishes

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
        } else {
          setCurrentMode("admin-login");
          window.location.hash = "#/admin/login";
        }
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    handleHashChange(); // Trigger on mount

    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [isAdminLoggedIn, isVerifyingSession]);

  // Protect admin screen reactively
  useEffect(() => {
    if (isVerifyingSession) return; // Prevent premature redirection before secure verification finishes

    if (currentMode === "admin" && !isAdminLoggedIn) {
      setCurrentMode("admin-login");
      window.location.hash = "#/admin/login";
    }
  }, [currentMode, isAdminLoggedIn, isVerifyingSession]);

  // One-time startup migration to wipe legacy cached local storage analytics and cache
  useEffect(() => {
    try {
      localStorage.removeItem("sahara_prompts");
      localStorage.removeItem("sahara_prompts_v2");
      localStorage.removeItem("sahara_prompts_v3");
      localStorage.removeItem("sahara_prompts_v4");
    } catch (e) {
      console.warn("Failed to clear legacy local storage keys:", e);
    }
  }, []);

  // Database of prompts (Live from Supabase)
  const [prompts, setPrompts] = useState<Prompt[]>([]);

  // Database Connection Live Syncing States
  const [isDbLoading, setIsDbLoading] = useState(false);
  const [dbErrorMsg, setDbErrorMsg] = useState<string | null>(null);

  // Persistent helper to manually/automatically refresh prompts from Supabase
  const refreshPrompts = async () => {
    if (!isSupabaseActive()) {
      console.log("[Dashboard Metrics Load] Supabase is not active.");
      setDbErrorMsg("Supabase is not active.");
      setPrompts([]);
      return;
    }
    setIsDbLoading(true);
    setDbErrorMsg(null);
    try {
      const { data, error } = await fetchPromptsFromSupabase();
      if (error) {
        console.warn("[Dashboard Metrics Load] Supabase prompts query failed:", error);
        setDbErrorMsg(error.message || JSON.stringify(error));
        setPrompts([]);
      } else if (data) {
        console.log(`[Dashboard Metrics Load] Successfully fetched ${data.length} prompts from live Supabase.`);
        console.log("[Dashboard Metrics Load] Live database calculated totalViews:", data.reduce((sum, p) => sum + p.views, 0), "totalCopies:", data.reduce((sum, p) => sum + p.copiedCount, 0));
        setPrompts(data);
      }
    } catch (err: any) {
      console.error("[Dashboard Metrics Load] Failed to sync prompts with Supabase:", err);
      setDbErrorMsg(err.message || String(err));
      setPrompts([]);
    } finally {
      setIsDbLoading(false);
    }
  };

  // Live database load from Supabase with automatic seeding on mount,
  // and auto-refresh whenever the administrator shifts tabs or enters the portal.
  useEffect(() => {
    refreshPrompts();
  }, [adminTab, currentMode]);

  // Gallery Search & Filtering States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Trending");
  const [visibleCount, setVisibleCount] = useState(4); // Simulated infinite scroll loading count
  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Gemini Prompt Generation States
  const [aiInputPrompt, setAiInputPrompt] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiGeneratedPrompt, setAiGeneratedPrompt] = useState<Partial<Prompt> | null>(null);
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Copy success indicator states
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copySuccessText, setCopySuccessText] = useState("Copy Prompt");

  // Download indicator state
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Upload/Edit Form States (Admin Panel)
  const [formId, setFormId] = useState<string | null>(null); // null if creating, string if editing
  const [formTitle, setFormTitle] = useState("");
  const [formPromptText, setFormPromptText] = useState("");
  const [formNegativePrompt, setFormNegativePrompt] = useState("");
  const [formCategory, setFormCategory] = useState("Architecture");
  const [formModel, setFormModel] = useState("Midjourney v6");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [formImageFile, setFormImageFile] = useState<File | null>(null);
  const [formImagePreview, setFormImagePreview] = useState("");
  const [isEditSubmitted, setIsEditSubmitted] = useState(false);
  const [isSavingForm, setIsSavingForm] = useState(false);

  // Public User Submission Modal States
  const [showUserSubmitModal, setShowUserSubmitModal] = useState(false);
  const [userFormTitle, setUserFormTitle] = useState("");
  const [userFormAuthor, setUserFormAuthor] = useState("");
  const [userFormPromptText, setUserFormPromptText] = useState("");
  const [userFormNegativePrompt, setUserFormNegativePrompt] = useState("");
  const [userFormCategory, setUserFormCategory] = useState("Architecture");
  const [userFormModel, setUserFormModel] = useState("Midjourney v6");
  const [userFormImageUrl, setUserFormImageUrl] = useState("");
  const [userFormImageFile, setUserFormImageFile] = useState<File | null>(null);
  const [userFormImagePreview, setUserFormImagePreview] = useState("");
  const [isSavingUserForm, setIsSavingUserForm] = useState(false);

  // Toast message notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Reference elements for scroll tracking
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);


  // Show a visual toast notification helper
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Simulated scroll load
  const handleLoadMore = () => {
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleCount(prev => prev + 4);
      setIsLoadingMore(false);
      triggerToast("Loaded more sun-baked inspiration!");
    }, 1200);
  };

  // Helper to convert a local file to base64 for fallback storage persistence
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  // Robust Clipboard copy helper that works in iframe environments
  const copyToClipboard = (text: string): boolean => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      console.warn("navigator.clipboard failed, using fallback copy", e);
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

  // Copy prompt helper with timing reset and live Supabase syncing
  const handleCopyPrompt = (prompt: Prompt) => {
    const success = copyToClipboard(prompt.promptText);
    if (!success) {
      triggerToast("Fallback: Failed to copy automatically. Please copy the text manually.");
      return;
    }
    
    setCopiedId(prompt.id);
    setCopySuccessText("Copied!");
    triggerToast(`"${prompt.title}" prompt copied to clipboard!`);
    
    // Increment copy count locally
    setPrompts(prev => prev.map(p => p.id === prompt.id ? { ...p, copiedCount: p.copiedCount + 1 } : p));

    // Increment copy count in live Supabase Database
    if (isSupabaseActive()) {
      incrementCopiesInSupabase(prompt.id);
    }

    setTimeout(() => {
      setCopiedId(null);
      setCopySuccessText("Copy Prompt");
    }, 3000);
  };

  // Centralized View Tracker to sync with local state + Supabase
  const handleViewPrompt = (promptId: string) => {
    setSelectedPromptId(promptId);
    setCurrentMode("details");
    window.scrollTo({ top: 0, behavior: "smooth" });

    setPrompts(prev => prev.map(p => p.id === promptId ? { ...p, views: p.views + 1 } : p));

    if (isSupabaseActive()) {
      incrementViewsInSupabase(promptId);
    }
  };

  // Centralized Like Tracker to sync with local state + Supabase
  const handleLikePrompt = (promptId: string, title: string) => {
    setPrompts(prev => prev.map(p => {
      if (p.id === promptId) {
        triggerToast(`You liked "${title}"!`);
        return { ...p, likes: p.likes + 1 };
      }
      return p;
    }));

    if (isSupabaseActive()) {
      incrementLikesInSupabase(promptId);
    }
  };

  // Admin login handler (pure production Supabase authentication)
  const handleAdminLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);

    // Immediately clear any pre-existing session to prevent cached state bypasses
    setAdminUserEmail(null);
    sessionStorage.removeItem("admin_user_email");

    const cleanEmail = loginEmail.trim().toLowerCase();
    const cleanPassword = loginPassword.trim();

    if (!cleanEmail || !cleanPassword) {
      setLoginError("Please fill in both email and password fields.");
      setIsLoggingIn(false);
      return;
    }

    try {
      const supabase = getSupabase();
      if (isSupabaseActive() && supabase) {
        if (loginMode === "login") {
          // Live authenticated login via Supabase Auth FIRST
          const { data, error } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password: cleanPassword,
          });

          if (error) {
            throw new Error(error.message);
          }

          // Then check admin email permission AFTER password is verified
          if (data?.user?.email && isApprovedAdmin(data.user.email)) {
            setAdminUserEmail(data.user.email);
            sessionStorage.setItem("admin_user_email", data.user.email);
            triggerToast("Logged in securely via Supabase!");
            setCurrentMode("admin");
            setAdminTab("prompts");
            window.location.hash = "#/admin";
          } else if (data?.user) {
            await supabase.auth.signOut();
            setLoginError(`Access Denied: ${data.user.email} is not on the list of approved Administrators.`);
          } else {
            setLoginError("Could not establish an active session. Please verify your credentials.");
          }
        } else {
          // Live authenticated registration via Supabase Auth (for authorized emails only)
          if (!isApprovedAdmin(cleanEmail)) {
            setLoginError(`Access Denied: Registration is restricted to the owner email.`);
            setIsLoggingIn(false);
            return;
          }

          const { data, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password: cleanPassword,
          });

          if (error) {
            throw new Error(error.message);
          }

          if (data?.user) {
            triggerToast("Admin registration successful! You can now sign in with your credentials.");
            setLoginMode("login");
          } else {
            setLoginError("Registration could not be completed at this time.");
          }
        }
      } else {
        // Fallback Sandbox Login for local preview and testing when Supabase is not connected yet
        if (loginMode === "login") {
          if (cleanPassword === "rohit112") {
            if (isApprovedAdmin(cleanEmail)) {
              setAdminUserEmail(cleanEmail);
              sessionStorage.setItem("admin_user_email", cleanEmail);
              triggerToast("Logged in securely as Sandbox Admin! (Offline Mode)");
              setCurrentMode("admin");
              setAdminTab("prompts");
              window.location.hash = "#/admin";
            } else {
              setLoginError(`Access Denied: ${cleanEmail} is not on the approved administrator list.`);
            }
          } else {
            setLoginError("Supabase connection is offline. For local Sandbox testing, please sign in with the bypass password shown below.");
          }
        } else {
          setLoginError("Supabase is offline. User registration requires an active Supabase database connection.");
        }
      }
    } catch (err: any) {
      console.error("Login error:", err);
      setAdminUserEmail(null);
      sessionStorage.removeItem("admin_user_email");
      setLoginError(err.message || "An unexpected authentication error occurred.");
    } finally {
      setIsLoggingIn(false);
    }
  };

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
      triggerToast("Logged out of Admin Portal.");
    }
  };

  // Simulated download image with visual loading indicator
  const handleDownloadImage = (prompt: Prompt) => {
    setDownloadingId(prompt.id);
    triggerToast(`Preparing download for "${prompt.title}" high-resolution file...`);
    
    setTimeout(() => {
      setDownloadingId(null);
      triggerToast(`Download successful! Saved: ${prompt.id}.png`);
      
      // Open in new tab or mock download safely
      const link = document.createElement("a");
      link.href = prompt.imageUrl;
      link.download = `${prompt.id}.png`;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 2000);
  };

  // Submit Gemini Prompt expansion
  const handleGenerateWithGemini = async () => {
    if (!aiInputPrompt.trim()) {
      triggerToast("Please enter a basic prompt idea to generate.");
      return;
    }

    setAiGenerating(true);
    setAiError(null);
    setShowAiModal(true);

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
      
      // Choose a random beautiful image url for the generated piece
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
      setAiError(err.message || "Something went wrong while connecting to the AI helper.");
    } finally {
      setAiGenerating(false);
    }
  };

  // Save the Gemini-generated prompt into the gallery database
  const handleSaveGeneratedPrompt = async () => {
    if (!isAdminLoggedIn) {
      triggerToast("Access Denied: Only registered administrators can save prompts to the curated gallery.");
      return;
    }
    if (!aiGeneratedPrompt) return;

    const newId = `prompt-${Date.now()}`;
    const newPrompt: Prompt = {
      id: newId,
      title: aiGeneratedPrompt.title || "AI Generated Artwork",
      promptText: aiGeneratedPrompt.promptText || "",
      negativePrompt: aiGeneratedPrompt.negativePrompt || "",
      category: aiGeneratedPrompt.category || "Abstract",
      model: aiGeneratedPrompt.model || "Sahara V2.1",
      dimensions: aiGeneratedPrompt.dimensions || "1920x1080",
      sampler: aiGeneratedPrompt.sampler || "DPM++ 2M Karras",
      steps: aiGeneratedPrompt.steps || 40,
      imageUrl: aiGeneratedPrompt.imageUrl || ART_IMAGES[0],
      views: 0,
      likes: 0,
      copiedCount: 0,
      isLive: true,
      tags: aiGeneratedPrompt.tags || ["AI", "Gemini", "Abstract"],
      author: "Sahara AI Creator",
      createdAt: new Date().toISOString()
    };

    if (isSupabaseActive()) {
      setIsDbLoading(true);
      const { error } = await upsertPromptToSupabase(newPrompt);
      if (error) {
        console.error("Failed to sync generated prompt to Supabase:", error);
        triggerToast(`Error: ${error.message || "Failed to save to database"}`);
      } else {
        triggerToast(`"${newPrompt.title}" saved and published to live Supabase database!`);
        await refreshPrompts();
      }
    } else {
      setPrompts(prev => [newPrompt, ...prev]);
      triggerToast(`"${newPrompt.title}" saved and published to Curated Gallery (Offline fallback).`);
    }

    setShowAiModal(false);
    setAiInputPrompt("");
    setAiGeneratedPrompt(null);

    // Jump to Details page to look at it
    setSelectedPromptId(newId);
    setCurrentMode("details");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Toggle Live status instantly in admin list
  const handleToggleStatus = async (promptId: string) => {
    if (!isAdminLoggedIn) {
      triggerToast("Access Denied: Only logged-in administrators can modify prompt status.");
      return;
    }
    const targetPrompt = prompts.find(p => p.id === promptId);
    if (!targetPrompt) return;

    const updated = { ...targetPrompt, isLive: !targetPrompt.isLive };

    if (isSupabaseActive()) {
      setIsDbLoading(true);
      const { error } = await upsertPromptToSupabase(updated);
      if (error) {
        console.error("Failed to sync toggle status to Supabase:", error);
        triggerToast(`Error: ${error.message || "Failed to update status"}`);
      } else {
        triggerToast(`"${updated.title}" status updated in database.`);
        await refreshPrompts();
      }
    } else {
      // Offline fallback if not active
      setPrompts(prev => prev.map(p => p.id === promptId ? updated : p));
      triggerToast(`"${updated.title}" status updated locally (Offline fallback).`);
    }
  };

  // Delete Prompt
  const handleDeletePrompt = async (promptId: string) => {
    if (!isAdminLoggedIn) {
      triggerToast("Access Denied: Only logged-in administrators can delete prompts.");
      return;
    }
    const promptToDelete = prompts.find(p => p.id === promptId);
    if (!promptToDelete) return;

    if (confirm(`Are you sure you want to delete "${promptToDelete.title}"? This action cannot be undone.`)) {
      if (isSupabaseActive()) {
        setIsDbLoading(true);
        const { error } = await deletePromptFromSupabase(promptId);
        if (error) {
          console.error("Failed to delete prompt from Supabase:", error);
          triggerToast(`Error: ${error.message || "Failed to delete from database"}`);
        } else {
          triggerToast(`"${promptToDelete.title}" was successfully deleted from database.`);
          await refreshPrompts();
        }
      } else {
        // Offline fallback
        setPrompts(prev => prev.filter(p => p.id !== promptId));
        triggerToast(`"${promptToDelete.title}" was successfully deleted locally.`);
      }
    }
  };

  // Load Prompt into Edit Form
  const handleLoadEditForm = (prompt: Prompt) => {
    if (!isAdminLoggedIn) {
      triggerToast("Access Denied: Only logged-in administrators can edit prompts.");
      return;
    }
    setFormId(prompt.id);
    setFormTitle(prompt.title);
    setFormPromptText(prompt.promptText);
    setFormNegativePrompt(prompt.negativePrompt || "");
    setFormCategory(prompt.category);
    setFormModel(prompt.model);
    setFormImageUrl(prompt.imageUrl);
    setFormImagePreview(prompt.imageUrl);
    setFormImageFile(null);
    setAdminTab("uploads"); // Switch to Upload/Form tab
    triggerToast(`Loaded "${prompt.title}" into the editor.`);
  };

  // Reset Admin Form
  const resetAdminForm = () => {
    setFormId(null);
    setFormTitle("");
    setFormPromptText("");
    setFormNegativePrompt("");
    setFormCategory("Architecture");
    setFormModel("Midjourney v6");
    setFormImageUrl("");
    setFormImagePreview("");
    setFormImageFile(null);
  };

  // Image Upload reference helper
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAdminLoggedIn) {
      triggerToast("Access Denied: Only logged-in administrators can upload reference images.");
      return;
    }
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFormImageFile(file);
      
      const objectUrl = URL.createObjectURL(file);
      setFormImagePreview(objectUrl);
      setFormImageUrl(""); // Clear URL input to prioritize file upload
      triggerToast(`Loaded image file: ${file.name}`);
    }
  };

  // Reset User Form
  const resetUserForm = () => {
    setUserFormTitle("");
    setUserFormAuthor("");
    setUserFormPromptText("");
    setUserFormNegativePrompt("");
    setUserFormCategory("Architecture");
    setUserFormModel("Midjourney v6");
    setUserFormImageUrl("");
    setUserFormImagePreview("");
    setUserFormImageFile(null);
  };

  // User image file changer
  const handleUserImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUserFormImageFile(file);
      
      const objectUrl = URL.createObjectURL(file);
      setUserFormImagePreview(objectUrl);
      setUserFormImageUrl(""); // Clear URL input to prioritize file upload
      triggerToast(`Loaded image file: ${file.name}`);
    }
  };

  // Save/Submit User Form
  const handleSubmitUserForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userFormTitle.trim()) {
      triggerToast("Please provide a title.");
      return;
    }
    if (!userFormPromptText.trim()) {
      triggerToast("Please provide the full prompt text.");
      return;
    }

    setIsSavingUserForm(true);

    try {
      let finalImage = userFormImageUrl || userFormImagePreview;
      
      // If there is a local file to upload, try uploading to Supabase Storage first.
      if (userFormImageFile) {
        triggerToast("Uploading reference image to secure cloud bucket...");
        const uploadedUrl = await uploadImageToSupabaseStorage(userFormImageFile);
        if (uploadedUrl) {
          finalImage = uploadedUrl;
          triggerToast("Image uploaded to cloud successfully!");
        } else {
          // If Supabase Storage upload fails, convert to Base64 to guarantee persistence!
          triggerToast("Using local persistent encoding...");
          try {
            const base64Url = await fileToBase64(userFormImageFile);
            finalImage = base64Url;
          } catch (err) {
            console.error("Base64 conversion failed:", err);
            // Fallback to random stock image
            finalImage = ART_IMAGES[Math.floor(Math.random() * ART_IMAGES.length)];
          }
        }
      }

      // If empty image preview, select a random beautiful stock art
      if (!finalImage) {
        finalImage = ART_IMAGES[Math.floor(Math.random() * ART_IMAGES.length)];
      }

      const creatorName = userFormAuthor.trim() || "Anonymous Creator";

      // Create new prompt
      const newPrompt: Prompt = {
        id: `prompt-${Date.now()}`,
        title: userFormTitle,
        promptText: userFormPromptText,
        negativePrompt: userFormNegativePrompt,
        category: userFormCategory,
        model: userFormModel,
        dimensions: "1920x1080",
        sampler: "DPM++ 2M Karras",
        steps: 40,
        imageUrl: finalImage,
        views: 0,
        likes: 0,
        copiedCount: 0,
        isLive: true, // Auto live so the public can see their added prompt!
        tags: [userFormCategory, userFormModel.split(" ")[0] || "Model", "Creator"],
        author: creatorName,
        createdAt: new Date().toISOString()
      };

      if (isSupabaseActive()) {
        const { error } = await upsertPromptToSupabase(newPrompt);
        if (error) {
          throw new Error(`Supabase create sync failed: ${error.message || JSON.stringify(error)}`);
        }
        
        // Database Debug: Confirm row actually exists in Supabase table
        const supabase = getSupabase();
        if (supabase) {
          const { data: dbCheck, error: fetchErr } = await supabase
            .from("prompts")
            .select("id")
            .eq("id", newPrompt.id)
            .single();
            
          console.log(`[Database Debug] Verifying insert for row id: ${newPrompt.id}. Match found:`, !!dbCheck, "Fetch error:", fetchErr);
          if (fetchErr || !dbCheck) {
            throw new Error(`Database confirmation failed: The inserted prompt (ID: ${newPrompt.id}) could not be found in the prompts table. Please verify if your 'prompts' table is created and writable.`);
          }
        }
        
        triggerToast(`Successfully published "${userFormTitle}" to database.`);
        await refreshPrompts();
      } else {
        throw new Error("Supabase is not configured or inactive. Cannot publish prompt.");
      }

      resetUserForm();
      setShowUserSubmitModal(false);
    } catch (err: any) {
      console.error("Submit user form error:", err);
      triggerToast(`Error: ${err.message || "Failed to save prompt"}`);
    } finally {
      setIsSavingUserForm(false);
    }
  };

  // Save/Submit Admin Form (Both Create and Update)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAdminLoggedIn) {
      triggerToast("Access Denied: Only logged-in administrators can submit prompts.");
      return;
    }

    if (!formTitle.trim()) {
      triggerToast("Please provide a title.");
      return;
    }
    if (!formPromptText.trim()) {
      triggerToast("Please provide the full prompt text.");
      return;
    }

    setIsSavingForm(true);

    try {
      let finalImage = formImagePreview;
      
      // If there is a local file to upload, try uploading to Supabase Storage first.
      if (formImageFile) {
        triggerToast("Uploading reference image to secure cloud bucket...");
        const uploadedUrl = await uploadImageToSupabaseStorage(formImageFile);
        if (uploadedUrl) {
          finalImage = uploadedUrl;
          triggerToast("Image uploaded to cloud successfully!");
        } else {
          // If Supabase Storage upload fails (e.g. bucket doesn't exist), convert to Base64 to guarantee persistence!
          triggerToast("Using local persistent encoding...");
          try {
            const base64Url = await fileToBase64(formImageFile);
            finalImage = base64Url;
          } catch (err) {
            console.error("Base64 conversion failed:", err);
            // Fallback to random stock image
            finalImage = ART_IMAGES[Math.floor(Math.random() * ART_IMAGES.length)];
          }
        }
      }

      // If empty image preview, select a random beautiful stock art
      if (!finalImage) {
        finalImage = ART_IMAGES[Math.floor(Math.random() * ART_IMAGES.length)];
      }

      if (formId) {
        // Edit existing prompt
        const existing = prompts.find(p => p.id === formId);
        const updatedPrompt: Prompt = {
          id: formId,
          title: formTitle,
          promptText: formPromptText,
          negativePrompt: formNegativePrompt,
          category: formCategory,
          model: formModel,
          dimensions: existing?.dimensions || "1920x1080",
          sampler: existing?.sampler || "DPM++ 2M Karras",
          steps: existing?.steps || 40,
          imageUrl: finalImage,
          views: existing?.views || 0,
          likes: existing?.likes || 0,
          copiedCount: existing?.copiedCount || 0,
          isLive: existing?.isLive !== undefined ? existing.isLive : true,
          tags: [formCategory, formModel.split(" ")[0] || "Model", "Custom"],
          author: existing?.author || "Sahara Premium Admin",
          createdAt: existing?.createdAt || new Date().toISOString()
        };

        if (isSupabaseActive()) {
          const { error } = await upsertPromptToSupabase(updatedPrompt);
          if (error) {
            throw new Error(`Supabase edit sync failed: ${error.message || JSON.stringify(error)}`);
          }
          
          // Database Debug: Confirm row actually exists and is updated in Supabase table
          const supabase = getSupabase();
          if (supabase) {
            const { data: dbCheck, error: fetchErr } = await supabase
              .from("prompts")
              .select("id")
              .eq("id", formId)
              .single();
              
            console.log(`[Database Debug] Verifying update for row id: ${formId}. Match found:`, !!dbCheck, "Fetch error:", fetchErr);
            if (fetchErr || !dbCheck) {
              throw new Error(`Database confirmation failed: The updated prompt (ID: ${formId}) could not be verified in the prompts table.`);
            }
          }

          triggerToast(`Successfully updated "${formTitle}" in database.`);
          await refreshPrompts();
        } else {
          throw new Error("Supabase is not configured or inactive. Cannot update prompt.");
        }
      } else {
        // Create new prompt
        const newPrompt: Prompt = {
          id: `prompt-${Date.now()}`,
          title: formTitle,
          promptText: formPromptText,
          negativePrompt: formNegativePrompt,
          category: formCategory,
          model: formModel,
          dimensions: "1920x1080",
          sampler: "DPM++ 2M Karras",
          steps: 40,
          imageUrl: finalImage,
          views: 0,
          likes: 0,
          copiedCount: 0,
          isLive: true,
          tags: [formCategory, formModel.split(" ")[0] || "Model", "Creator"],
          author: "Sahara Premium Admin",
          createdAt: new Date().toISOString()
        };

        if (isSupabaseActive()) {
          const { error } = await upsertPromptToSupabase(newPrompt);
          if (error) {
            throw new Error(`Supabase create sync failed: ${error.message || JSON.stringify(error)}`);
          }
          
          // Database Debug: Confirm row actually exists in Supabase table
          const supabase = getSupabase();
          if (supabase) {
            const { data: dbCheck, error: fetchErr } = await supabase
              .from("prompts")
              .select("id")
              .eq("id", newPrompt.id)
              .single();
              
            console.log(`[Database Debug] Verifying insert for row id: ${newPrompt.id}. Match found:`, !!dbCheck, "Fetch error:", fetchErr);
            if (fetchErr || !dbCheck) {
              throw new Error(`Database confirmation failed: The inserted prompt (ID: ${newPrompt.id}) could not be found in the prompts table.`);
            }
          }

          triggerToast(`Successfully published "${formTitle}" to database.`);
          await refreshPrompts();
        } else {
          throw new Error("Supabase is not configured or inactive. Cannot publish prompt.");
        }
      }

      resetAdminForm();
      setAdminTab("prompts");
    } catch (err: any) {
      console.error("Submit form error:", err);
      triggerToast(`Error: ${err.message || "Failed to save prompt"}`);
    } finally {
      setIsSavingForm(false);
    }
  };

  // Filter and sort prompts to display on Curated Gallery based on active filter chips and search bar
  const filteredPrompts = prompts
    .filter(p => {
      // 1. Only show Live prompts on the general gallery (except inside Admin view)
      if (!p.isLive && currentMode !== "admin") return false;

      // 2. Chip Filter logic
      if (selectedCategory !== "Trending") {
        const matchCat = p.category.toLowerCase().replace(/\s/g, "") === selectedCategory.toLowerCase().replace(/\s/g, "");
        if (!matchCat) return false;
      }

      // 3. Search Query logic (compares title, tags, prompt text)
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const matchTitle = p.title.toLowerCase().includes(query);
        const matchText = p.promptText.toLowerCase().includes(query);
        const matchTag = p.tags.some(t => t.toLowerCase().includes(query));
        if (!matchTitle && !matchText && !matchTag) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (selectedCategory === "Trending") {
        // Sort by popularity index
        const scoreA = (a.views || 0) + (a.likes || 0) * 2 + (a.copiedCount || 0) * 3;
        const scoreB = (b.views || 0) + (b.likes || 0) * 2 + (b.copiedCount || 0) * 3;
        return scoreB - scoreA;
      } else {
        // Sort by creation date (newest first)
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA;
      }
    });

  // Calculate high-level admin metrics
  const totalViews = prompts.reduce((sum, p) => sum + p.views, 0);
  const totalCopies = prompts.reduce((sum, p) => sum + p.copiedCount, 0);

  // Active prompt inside details view
  const activePrompt = prompts.find(p => p.id === selectedPromptId) || prompts[0];

  // Get similar related prompts for details view (shares same category, max 4 items, excluding the active one)
  const relatedPrompts = prompts
    .filter(p => p.id !== activePrompt.id && p.category === activePrompt.category && p.isLive)
    .slice(0, 4);

  // If no related prompts found in same category, just take other live prompts
  const fallbackRelated = relatedPrompts.length > 0 
    ? relatedPrompts 
    : prompts.filter(p => p.id !== activePrompt.id && p.isLive).slice(0, 4);

  return (
    <div className="bg-background text-on-background font-body min-h-screen flex flex-col relative overflow-x-hidden selection:bg-primary/20 selection:text-primary">
      
      {/* Toast Notification Popups */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-[100] bg-on-background text-background px-6 py-4 rounded-xl shadow-xl flex items-center gap-3 border border-outline-variant/30"
          >
            <CheckCircle className="text-primary w-5 h-5 flex-shrink-0" />
            <span className="text-sm font-label font-semibold">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Background Wallpaper for Darkened Gallery View */}
      {currentMode === "gallery" && (
        <div className="fixed inset-0 z-0 bg-[#193947] transition-opacity duration-500">
          <div 
            className="absolute inset-0 opacity-25 mix-blend-overlay bg-cover bg-center pointer-events-none" 
            style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD7aalBpqtNAQKh8v1iTXgyLc-8Ogb94qaH_so1B5WrQk7_Ct5dtYZt_JFRiQLZpG4NOt5BjzLTMiO-coP4xx1MF9T9-L0-W_xEuZWS6nqK9WI_Ef68xZnBFCUWaChZF_iy1jsb4vF57d4MRaIgTBg8YbcSotkBvwdDHeyWCsEPgwnYx8LDlUovWYMTwFQPC_NosMm_J4zYSAHVZu9ytUPPcp895HU4RaTlucaTjpicoKl3qM-HTK6R')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#193947]/90 via-[#193947]/75 to-[#193947] pointer-events-none" />
          <BackgroundAnimation />
        </div>
      )}

      {/* Top Header Navigation Bar */}
      <nav 
        className={`fixed top-0 w-full z-50 transition-all duration-300 border-b ${
          currentMode === "gallery"
            ? isScrolled 
              ? "bg-[#193947]/90 backdrop-blur-md border-outline-variant/10 shadow-lg" 
              : "bg-transparent border-transparent"
            : "bg-surface/85 backdrop-blur-md border-outline-variant/40 shadow-sm"
        }`}
      >
        <div className="flex justify-between items-center px-6 py-4 max-w-screen-2xl mx-auto w-full bg-[#193947]">
          {/* Brand Logo */}
          <button 
            onClick={() => {
              setCurrentMode("gallery");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center gap-2 group transition-transform active:scale-95 text-left"
          >
            <span className="text-2xl font-headline font-bold text-primary tracking-tight group-hover:text-primary-container transition-colors">
              Sahara AI
            </span>
          </button>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-8">
            <button 
              onClick={() => {
                setCurrentMode("gallery");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`font-label text-sm transition-all pb-1 ${
                currentMode === "gallery"
                  ? "text-primary border-b-2 border-primary font-bold"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              Gallery
            </button>
            
            <button 
              onClick={() => {
                triggerToast("Sahara V2.1 and other AI Models information page coming soon!");
              }}
              className={`font-label text-sm transition-colors pb-1 ${
                currentMode === "gallery" 
                  ? "text-surface-dim hover:text-primary" 
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              Models
            </button>

            <button 
              onClick={() => {
                triggerToast("Thematic Sahara Collections under development!");
              }}
              className={`font-label text-sm transition-colors pb-1 ${
                currentMode === "gallery" 
                  ? "text-surface-dim hover:text-primary" 
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              Collections
            </button>

            {isAdminLoggedIn && (
              <button 
                onClick={() => {
                  setCurrentMode("admin");
                  setAdminTab("prompts");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  window.location.hash = "#/admin";
                }}
                className={`font-label text-sm transition-all pb-1 ${
                  currentMode === "admin"
                    ? "text-primary border-b-2 border-primary font-bold"
                    : currentMode === "gallery"
                      ? "text-surface-dim hover:text-primary"
                      : "text-on-surface-variant hover:text-primary"
                }`}
              >
                Dashboard
              </button>
            )}
          </div>

          {/* User Profile / Search Button */}
          <div className="flex items-center gap-4">
            <button 
              aria-label="Admin Portal"
              onClick={() => {
                if (isAdminLoggedIn) {
                  setCurrentMode("admin");
                  setAdminTab("dashboard");
                  window.location.hash = "#/admin";
                } else {
                  setCurrentMode("admin-login");
                  window.location.hash = "#/admin/login";
                }
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`p-2 rounded-full transition-all duration-300 flex items-center justify-center w-10 h-10 ${
                currentMode === "gallery"
                  ? "bg-primary-container/10 border border-primary/20 text-primary hover:bg-primary-container/20"
                  : "bg-surface-container-high border border-outline-variant/60 text-on-surface hover:bg-surface-container-highest"
              }`}
              title={isAdminLoggedIn ? `Logged in as Admin: ${adminUserEmail}` : "Admin Portal Login"}
            >
              {isAdminLoggedIn ? <User className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <main className="flex-grow z-10">

        {/* =========================================================================
            SCREEN 1: THE CURATED PROMPT GALLERY (Atmospheric Warm-Dark Theme)
            ========================================================================= */}
        {currentMode === "gallery" && (
          <div className="pt-24 pb-20">
            {/* Hero Section */}
            <section className="relative pt-16 pb-12 px-6 max-w-screen-xl mx-auto flex flex-col items-center text-center">
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="text-5xl md:text-7xl font-headline font-semibold text-surface-bright mb-6 tracking-tight leading-tight max-w-4xl drop-shadow-lg"
              >
                Discover the <span className="text-primary italic font-medium">warmth</span> of AI imagination.
              </motion.h1>
              
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.15, ease: "easeOut" }}
                className="text-lg md:text-xl font-body text-surface-dim mb-10 max-w-2xl font-light"
              >
                Explore curated, high-quality prompts. Designed for creators, powered by Sahara.
              </motion.p>

              {/* Dynamic Prompt Search & AI Expansion Bar */}
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
                className="w-full max-w-2xl relative mb-12 group"
              >
                <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-surface-dim group-focus-within:text-primary transition-colors">
                  <Search className="w-5 h-5" />
                </div>
                
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search prompts or enter a concept to Generate..."
                  className="w-full pl-13 pr-36 py-4.5 bg-[#193947]/60 backdrop-blur-xl border border-outline-variant/30 rounded-full text-surface-bright font-body focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent placeholder-surface-dim/50 shadow-lg transition-all"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchQuery.trim()) {
                      setAiInputPrompt(searchQuery);
                      handleGenerateWithGemini();
                    }
                  }}
                />

                <div className="absolute inset-y-2 right-2">
                  <button 
                    onClick={() => {
                      if (searchQuery.trim()) {
                        setAiInputPrompt(searchQuery);
                        handleGenerateWithGemini();
                      } else {
                        triggerToast("Type a concept in the bar, e.g. 'rammed earth desert temple', then click Generate!");
                      }
                    }}
                    className="bg-primary hover:bg-primary-container text-on-primary px-6 py-2.5 rounded-full font-label font-bold flex items-center gap-1.5 transition-all duration-300 shadow-[0_2px_16px_rgba(194,101,42,0.3)] hover:shadow-[0_4px_24px_rgba(194,101,42,0.5)] active:scale-95"
                  >
                    <Sparkles className="w-4 h-4 text-[#f0a878]" />
                    <span>Generate</span>
                  </button>
                </div>
              </motion.div>

              {/* Category Chips Selection */}
              <div className="flex flex-wrap justify-center gap-3 w-full max-w-4xl mx-auto">
                {[
                  "Trending",
                  "Realistic Portrait",
                  "Cinematic",
                  "Photography",
                  "3D Character",
                  "Anime",
                  "Logo Design",
                  "Wallpaper"
                ].map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      onClick={() => {
                        setSelectedCategory(category);
                        setVisibleCount(4); // Reset infinite scroll visible counter
                      }}
                      className={`px-5 py-2 rounded-full text-sm font-label font-medium backdrop-blur-sm transition-all duration-300 border ${
                        isActive 
                          ? "border-primary bg-primary/10 text-primary" 
                          : "border-outline-variant/15 bg-surface/5 text-surface-dim hover:bg-surface/10 hover:border-outline-variant/40 hover:text-surface-bright"
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Curated Grid Section */}
            <section className="px-6 md:px-12 max-w-[1600px] mx-auto mt-12">
              <div className="flex justify-between items-end mb-8">
                <h2 className="text-3xl font-headline font-medium text-surface-bright">Curated Gallery</h2>
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("Trending");
                      triggerToast("Filters cleared");
                    }}
                    className="p-2 text-surface-dim hover:text-primary transition-colors"
                    title="Reset Filter"
                  >
                    <Filter className="w-5 h-5" />
                  </button>
                  <button className="p-2 text-primary transition-colors" title="Grid View">
                    <Grid className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {filteredPrompts.length === 0 ? (
                <div className="text-center py-24 bg-surface-container-low/5 backdrop-blur-md rounded-2xl border border-outline-variant/10 max-w-xl mx-auto px-6">
                  <ImageIcon className="w-12 h-12 text-surface-dim mx-auto mb-4" />
                  <p className="text-lg font-headline text-surface-bright mb-2">No matching inspiration found</p>
                  <p className="text-sm font-body text-surface-dim/75 mb-6">We couldn't find any prompts matching your search filters. Try typing a new idea or use Gemini to expand one!</p>
                  <button 
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("Trending");
                    }}
                    className="px-6 py-2 rounded-full border border-primary/45 text-primary text-sm font-label hover:bg-primary/10 transition-colors"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
                <div className="masonry-grid">
                  {filteredPrompts.slice(0, visibleCount).map((prompt, index) => {
                    return (
                      <motion.div
                        key={prompt.id}
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: Math.min(index * 0.1, 0.4) }}
                        className="masonry-item group relative rounded-xl overflow-hidden dark-glass-panel cursor-pointer"
                        onClick={() => handleViewPrompt(prompt.id)}
                      >
                        {/* Artwork Image */}
                        <div className="relative overflow-hidden bg-surface-container-high/10">
                          <img 
                            src={prompt.imageUrl} 
                            alt={prompt.title}
                            loading="lazy"
                            className="object-cover w-full h-auto transition-transform duration-700 group-hover:scale-103"
                          />
                        </div>

                        {/* Interactive Overlay Hover details */}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#193947]/95 via-[#193947]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5">
                          <div className="flex justify-between items-start mb-2">
                            <span className="bg-primary/20 backdrop-blur-md text-primary-fixed border border-primary/30 px-2.5 py-1 rounded-md text-[10px] font-label font-bold uppercase tracking-wider">
                              {prompt.category}
                            </span>
                            
                            <div className="flex gap-1">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleLikePrompt(prompt.id, prompt.title);
                                }}
                                className="w-8 h-8 rounded-full bg-surface-bright/10 backdrop-blur-md flex items-center justify-center text-surface-bright hover:bg-primary/80 hover:text-white transition-colors"
                                title="Like"
                              >
                                <Heart className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <h3 className="font-headline text-lg text-surface-bright mb-1 leading-tight line-clamp-1">
                            {prompt.title}
                          </h3>
                          
                          <p className="font-body text-xs text-surface-dim/80 mb-4 line-clamp-2 leading-relaxed">
                            {prompt.promptText}
                          </p>

                          <div className="flex justify-between items-center pt-3 border-t border-surface-dim/15">
                            <div className="flex items-center gap-1.5 text-surface-dim text-[11px] font-body">
                              <Eye className="w-3.5 h-3.5 text-surface-dim/70" /> 
                              <span>{prompt.views >= 1000 ? `${(prompt.views / 1000).toFixed(1)}k` : prompt.views}</span>
                              <span className="mx-1 text-surface-dim/40">•</span>
                              <span className="text-[#f0a878]/90 font-medium">{prompt.model}</span>
                            </div>

                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyPrompt(prompt);
                              }}
                              className="text-[11px] font-label font-semibold text-primary hover:text-primary-fixed transition-colors flex items-center gap-1 group/btn"
                            >
                              <span>{copiedId === prompt.id ? "Copied!" : "Copy Prompt"}</span>
                              {copiedId === prompt.id ? (
                                <Check className="w-3.5 h-3.5 text-green-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                              )}
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Loading Indicator / Simulated Infinite scroll trigger */}
              {filteredPrompts.length > visibleCount && (
                <div className="mt-16 flex justify-center pb-8">
                  <button 
                    onClick={handleLoadMore}
                    disabled={isLoadingMore}
                    className="flex items-center gap-2.5 px-6 py-3 border border-outline-variant/25 bg-surface/5 backdrop-blur-sm rounded-full text-surface-dim hover:text-surface-bright hover:border-outline-variant/50 transition-all font-label text-sm cursor-pointer disabled:opacity-50"
                  >
                    {isLoadingMore ? (
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    ) : (
                      <TrendingUp className="w-4 h-4 text-primary animate-pulse" />
                    )}
                    <span>{isLoadingMore ? "Loading more inspiration..." : "Load More Inspiration"}</span>
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {/* =========================================================================
            SCREEN 2: PROMPT DETAILS SHADOW SHOWCASE (Elegant Premium Dark-Teal Theme)
            ========================================================================= */}
        {currentMode === "details" && (
          <div className="relative pt-24 pb-20 bg-gradient-to-b from-[#0B3A42] to-[#071F26] text-white min-h-screen overflow-hidden">
            {/* Background parallax effects */}
            <BackgroundAnimation />
            
            <div className="relative z-10 px-4 md:px-8 max-w-screen-2xl mx-auto w-full">
              
              {/* Breadcrumbs back navigation */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div className="flex items-center gap-2 text-white/70 text-xs font-label">
                  <button 
                    onClick={() => {
                      setCurrentMode("gallery");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="hover:text-primary-fixed-dim text-white flex items-center gap-1 transition-colors font-semibold"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Gallery</span>
                  </button>
                  <ChevronRight className="w-3 h-3 text-primary/50" />
                  <span className="text-primary-fixed-dim font-semibold">{activePrompt.title}</span>
                </div>
              </div>

              {/* Bento Grid Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-16">
                
                {/* Main Image Showcase with ambient orange/gold glow background */}
                <div className="relative lg:col-span-8 group">
                  {/* Glowing halo behind the image container */}
                  <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-primary-container/10 rounded-2xl blur-xl opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-300" />
                  
                  <div className="relative rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(194,101,42,0.15)] border border-white/10 bg-[#071F26]/60 backdrop-blur-sm">
                    <img 
                      src={activePrompt.imageUrl} 
                      alt={activePrompt.title}
                      className="w-full h-auto max-h-[750px] object-cover transition-transform duration-700 group-hover:scale-102"
                    />
                    
                    {/* Floating Action Badge overlay - Glassmorphism style */}
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-[#071F26]/80 border border-primary/30 backdrop-blur-md px-6 py-3 rounded-full flex items-center gap-6 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
                      <button 
                        onClick={() => handleLikePrompt(activePrompt.id, activePrompt.title)}
                        className="flex items-center gap-2 text-white hover:text-primary-fixed-dim transition-colors font-label font-bold text-xs"
                      >
                        <Heart className="w-4 h-4 text-primary fill-primary/25" />
                        <span>{activePrompt.likes} Likes</span>
                      </button>
                      <div className="w-px h-4 bg-white/10" />
                      <div className="flex items-center gap-2 text-white font-label font-bold text-xs">
                        <Eye className="w-4 h-4 text-primary-fixed-dim" />
                        <span>{activePrompt.views} Views</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Details Sidebar container */}
                <div className="lg:col-span-4 flex flex-col gap-6">
                  
                  {/* Actions card - Premium Dark Glassmorphic */}
                  <div className="bg-[#071F26]/50 backdrop-blur-md p-8 rounded-2xl flex flex-col gap-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-primary/20 relative overflow-hidden group">
                    {/* Hover reflection overlay */}
                    <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-primary/0 via-primary/30 to-primary/0 transition-all duration-500 group-hover:via-primary/60" />
                    
                    <div>
                      <span className="bg-primary/10 text-primary-fixed-dim border border-primary/30 px-3 py-1 rounded-md text-[10px] font-bold tracking-wide uppercase font-label">
                        {activePrompt.category}
                      </span>
                      <h1 className="font-headline text-3xl font-bold text-white mt-3 leading-tight tracking-tight">
                        {activePrompt.title}
                      </h1>
                      <p className="text-xs text-white/70 font-label mt-2">
                        Curated by <span className="font-bold text-primary-fixed-dim">{activePrompt.author}</span>
                      </p>
                    </div>

                    <div className="flex flex-col gap-3">
                      {/* Copy Prompt Button with Sahara orange/gold glow */}
                      <button 
                        onClick={() => handleCopyPrompt(activePrompt)}
                        className="w-full bg-primary text-white hover:bg-primary-container py-3.5 px-6 rounded-xl font-label font-bold flex justify-center items-center gap-2 hover:shadow-[0_0_25px_rgba(194,101,42,0.5)] transition-all active:scale-97 duration-300 cursor-pointer"
                      >
                        {copiedId === activePrompt.id ? (
                          <>
                            <Check className="w-5 h-5 text-emerald-950 stroke-[3px]" />
                            <span className="text-emerald-950 font-extrabold">Prompt Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-5 h-5" />
                            <span>Copy Prompt</span>
                          </>
                        )}
                      </button>

                      {/* Download Button */}
                      <button 
                        onClick={() => handleDownloadImage(activePrompt)}
                        disabled={downloadingId === activePrompt.id}
                        className="w-full border border-white/20 bg-white/5 text-white py-3.5 px-6 rounded-xl font-label font-bold flex justify-center items-center gap-2 hover:bg-white/10 hover:border-primary/30 transition-all active:scale-97 duration-300 disabled:opacity-50"
                      >
                        {downloadingId === activePrompt.id ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin text-primary-fixed-dim" />
                            <span>Preparing File...</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-5 h-5" />
                            <span>Download Image</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Prompt Text & Negative details card - Premium Dark Glassmorphic */}
                  <div className="bg-[#071F26]/30 backdrop-blur-md p-8 rounded-2xl flex flex-col gap-6 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
                    
                    {/* Positive Prompt */}
                    <div>
                      <h3 className="font-headline text-lg font-bold text-white mb-3 flex items-center gap-2">
                        <MessageSquare className="text-primary-fixed-dim w-5 h-5 flex-shrink-0" />
                        <span>Full Prompt</span>
                      </h3>
                      <p className="font-body text-white/90 text-sm leading-relaxed p-4 bg-[#071F26]/75 rounded-xl border border-white/5 select-all select-text selection:bg-primary/30">
                        {activePrompt.promptText}
                      </p>
                    </div>

                    {/* Negative Prompt */}
                    {activePrompt.negativePrompt && (
                      <div>
                        <h3 className="font-headline text-lg font-bold text-white mb-3 flex items-center gap-2">
                          <Ban className="text-primary w-5 h-5 flex-shrink-0" />
                          <span>Negative Prompt</span>
                        </h3>
                        <p className="font-body text-white/90 text-sm leading-relaxed p-4 bg-[#071F26]/75 rounded-xl border border-white/5 select-all selection:bg-primary/15">
                          {activePrompt.negativePrompt}
                        </p>
                      </div>
                    )}

                    <div className="h-px w-full bg-white/10" />

                    {/* Model Metadata Grid */}
                    <div className="grid grid-cols-2 gap-y-5 gap-x-4">
                      <div>
                        <p className="text-[10px] font-label text-primary-fixed-dim/80 uppercase tracking-widest font-bold">AI Model</p>
                        <p className="font-body text-sm text-white font-semibold flex items-center gap-1.5 mt-1.5">
                          <Cpu className="w-4 h-4 text-primary-fixed-dim" />
                          <span>{activePrompt.model}</span>
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-label text-primary-fixed-dim/80 uppercase tracking-widest font-bold">Dimensions</p>
                        <p className="font-body text-sm text-white font-semibold flex items-center gap-1.5 mt-1.5">
                          <Maximize2 className="w-4 h-4 text-primary-fixed-dim" />
                          <span>{activePrompt.dimensions}</span>
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-label text-primary-fixed-dim/80 uppercase tracking-widest font-bold">Sampler</p>
                        <p className="font-body text-sm text-white font-semibold mt-1.5">
                          {activePrompt.sampler}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-label text-primary-fixed-dim/80 uppercase tracking-widest font-bold">Steps</p>
                        <p className="font-body text-sm text-white font-semibold mt-1.5">
                          {activePrompt.steps}
                        </p>
                      </div>
                    </div>

                    {/* Tag list */}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {activePrompt.tags.map(tag => (
                        <span key={tag} className="px-2.5 py-1.5 bg-primary/10 text-primary-fixed-dim border border-primary/20 rounded-lg text-xs font-label font-semibold">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Related Similar Prompts Slider / Section */}
              <div className="mt-20">
                <h2 className="font-headline text-3xl font-bold text-white mb-8 border-b border-white/10 pb-4">
                  Explore Similar Inspiration
                </h2>
                
                <div className="masonry-grid">
                  {(fallbackRelated).map((prompt) => (
                    <div 
                      key={prompt.id}
                      onClick={() => {
                        setSelectedPromptId(prompt.id);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                        
                        // Increment view count realistically
                        setPrompts(prev => prev.map(p => p.id === prompt.id ? { ...p, views: p.views + 1 } : p));
                      }}
                      className="masonry-item rounded-2xl overflow-hidden relative group shadow-2xl bg-[#071F26]/40 cursor-pointer border border-white/10 hover:border-primary/30 transition-colors duration-300"
                    >
                      <img 
                        src={prompt.imageUrl} 
                        alt={prompt.title}
                        className="w-full h-auto transition-transform duration-500 group-hover:scale-103"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#071F26] via-[#071F26]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-6">
                        <div>
                          <p className="font-headline font-bold text-lg mb-2 text-white">{prompt.title}</p>
                          <div className="flex gap-4 text-xs font-label opacity-90 text-white/90">
                            <span className="flex items-center gap-1">
                              <Heart className="w-3.5 h-3.5 text-primary fill-primary/20" /> 
                              {prompt.likes}
                            </span>
                            <span className="flex items-center gap-1">
                              <Copy className="w-3.5 h-3.5 text-primary-fixed-dim" /> 
                              {prompt.copiedCount}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* =========================================================================
            SCREEN 2.5: ADMIN LOGIN SECURE GATEWAY (Warm Minimalist Theme)
            ========================================================================= */}
        {currentMode === "admin-login" && (
          <div className="pt-32 pb-24 min-h-screen bg-[#FAF6F0] text-[#332A24] flex flex-col justify-center items-center px-4 relative overflow-hidden">
            {/* Ambient Background Decorative Spheres */}
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#F0DDC5]/40 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[#E5CCA9]/30 rounded-full blur-3xl pointer-events-none" />

            {isVerifyingSession ? (
              <div className="w-full max-w-md bg-white rounded-2xl border border-[#EBE3D5] shadow-xl p-12 z-10 text-center flex flex-col items-center justify-center min-h-[400px]">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
                <h3 className="font-headline text-lg font-bold text-[#1A1412] mt-4">Verifying Authority...</h3>
                <p className="text-xs text-[#806B57] mt-1.5 leading-relaxed">Connecting to live Supabase backend to validate your administrative credentials and JWT signature</p>
              </div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="w-full max-w-md bg-white rounded-2xl border border-[#EBE3D5] shadow-xl p-8 z-10 relative"
              >
                <div className="flex flex-col items-center text-center mb-8">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4 border border-primary/20">
                    <Lock className="w-6 h-6 text-primary" />
                  </div>
                  <h1 className="text-2xl font-headline font-bold text-[#1A1412] tracking-tight">
                    Sahara Admin Access
                  </h1>
                  <p className="text-sm text-on-surface-variant font-sans tracking-normal leading-relaxed mt-2 max-w-xs text-center mx-auto">
                    {loginMode === "login" 
                      ? "Enter your credentials below to access prompt management and analytics."
                      : "Register your administrative account. Only approved emails can gain access."}
                  </p>
                </div>

                {loginError && (
                  <div className="p-4 bg-error-container/20 text-on-error-container text-xs rounded-xl border border-error/20 flex gap-3 items-start mb-6">
                    <ShieldAlert className="w-5 h-5 text-error flex-shrink-0 mt-0.5" />
                    <div className="leading-normal">
                      <p className="font-bold">Authentication Refused</p>
                      <p className="mt-0.5 opacity-90">{loginError}</p>
                    </div>
                  </div>
                )}

                  <div>
                    <h2 className="text-sm font-label font-bold text-center text-primary uppercase tracking-widest mb-6 border-b border-[#EBE3D5] pb-3">
                      Sign In
                    </h2>
                  </div>

                <form onSubmit={handleAdminLoginSubmit} className="space-y-5">
                  <div>
                    <label className="block text-xs font-label font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                      Administrator User ID
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant">
                        <User className="w-4 h-4" />
                      </span>
                      <input 
                        type="text"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="e.g. admin123"
                        className="w-full bg-[#FCFAF7] border border-[#E0D8CC] rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all placeholder:text-[#A89F91]"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-xs font-label font-bold text-on-surface-variant uppercase tracking-wider">
                        Secret Password
                      </label>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-outline-variant">
                        <KeyRound className="w-4 h-4" />
                      </span>
                      <input 
                        type="password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full bg-[#FCFAF7] border border-[#E0D8CC] rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all placeholder:text-[#A89F91]"
                        required
                      />
                    </div>
                  </div>

                  <button 
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full bg-primary hover:bg-primary-container text-on-primary font-label font-bold py-3.5 rounded-xl transition-colors flex justify-center items-center gap-2 shadow-sm disabled:opacity-50 mt-2 cursor-pointer text-sm"
                  >
                    {isLoggingIn ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Verifying Secure Authority...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In Securely</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Navigation Back button */}
                <div className="mt-6 flex justify-center">
                  <button 
                    onClick={() => {
                      setCurrentMode("gallery");
                      window.location.hash = "";
                    }}
                    className="text-xs text-on-surface-variant hover:text-primary font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Return to Gallery</span>
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        )}

        {/* =========================================================================
            SCREEN 3: ADMIN PORTAL PROMPT MANAGEMENT (Light Theme)
            ========================================================================= */}
        {currentMode === "admin" && (
          <div className="pt-20 pb-20 bg-[#faf5ee] min-h-screen flex">
            
            {/* Sidebar Navigation */}
            <aside className="w-64 bg-surface-container-low border-r border-outline-variant/60 shadow-sm flex flex-col p-4 z-10 hidden md:flex min-h-[calc(100vh-80px)]">
              {/* Brand Header / User Profile */}
              <div className="mb-8 px-4 py-3 flex items-center gap-3">
                <img 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBMRqZ_uxQx7nlfXdJ2LhkbUAXf8VqexnfHuWkHna2z7umqsWI_sXGOTY-ZxrrbmwLd2fJG35QScOOMnTnjzut-MveTg3NQr7gXZQbgJy6a1hftqm4UdhHyrxW36nVrFuZi9vU6orCSGbvlhJIKw4RkD2x8p8lR4q63CT3q27-VQ69RcsC7YHz2uIdNarCDHvBw1EMfuJ0culFymVvTCNte2JhYJfKWFmVFELeV8Mgne7Gh_1qcFviP" 
                  alt="Admin Profile Avatar"
                  className="w-10 h-10 rounded-full object-cover border border-outline-variant/50 shadow-sm"
                />
                <div>
                  <h1 className="text-lg font-headline font-bold text-primary leading-tight">Admin Portal</h1>
                  <p className="text-[10px] text-on-surface-variant font-label font-bold tracking-wider">SAHARA PREMIUM</p>
                </div>
              </div>

              {/* Navigation Tabs */}
              <nav className="flex-1 flex flex-col gap-1.5">
                <button 
                  onClick={() => setAdminTab("dashboard")}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-label text-sm transition-all text-left ${
                    adminTab === "dashboard"
                      ? "bg-primary-container/30 text-on-primary-fixed-variant font-bold"
                      : "text-on-surface-variant hover:bg-secondary-container/50 hover:text-on-secondary-container"
                  }`}
                >
                  <LayoutDashboard className="w-4.5 h-4.5" />
                  <span>Dashboard</span>
                </button>

                <button 
                  onClick={() => setAdminTab("analytics")}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-label text-sm transition-all text-left ${
                    adminTab === "analytics"
                      ? "bg-primary-container/30 text-on-primary-fixed-variant font-bold"
                      : "text-on-surface-variant hover:bg-secondary-container/50 hover:text-on-secondary-container"
                  }`}
                >
                  <TrendingUp className="w-4.5 h-4.5" />
                  <span>Analytics</span>
                </button>

                <button 
                  onClick={() => {
                    resetAdminForm();
                    setAdminTab("uploads");
                  }}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-label text-sm transition-all text-left ${
                    adminTab === "uploads"
                      ? "bg-primary-container/30 text-on-primary-fixed-variant font-bold"
                      : "text-on-surface-variant hover:bg-secondary-container/50 hover:text-on-secondary-container"
                  }`}
                >
                  <Upload className="w-4.5 h-4.5" />
                  <span>{formId ? "Edit Prompt" : "Upload New Prompt"}</span>
                </button>

                <button 
                  onClick={() => setAdminTab("prompts")}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-label text-sm transition-all text-left ${
                    adminTab === "prompts"
                      ? "bg-primary-container/30 text-on-primary-fixed-variant font-bold"
                      : "text-on-surface-variant hover:bg-secondary-container/50 hover:text-on-secondary-container"
                  }`}
                >
                  <Terminal className="w-4.5 h-4.5" />
                  <span>Prompts</span>
                </button>

                <button 
                  onClick={() => setAdminTab("settings")}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-label text-sm transition-all text-left ${
                    adminTab === "settings"
                      ? "bg-primary-container/30 text-on-primary-fixed-variant font-bold"
                      : "text-on-surface-variant hover:bg-secondary-container/50 hover:text-on-secondary-container"
                  }`}
                >
                  <Settings className="w-4.5 h-4.5" />
                  <span>Settings</span>
                </button>
              </nav>

              {/* Logout back to gallery */}
              <div className="mt-auto pt-4 border-t border-outline-variant/60">
                <button 
                  onClick={handleAdminLogoutClick}
                  className="flex items-center gap-3 px-4 py-2.5 w-full text-on-surface-variant hover:bg-error-container hover:text-on-error-container rounded-lg transition-colors font-label text-sm font-semibold text-left"
                >
                  <LogOut className="w-4.5 h-4.5" />
                  <span>Logout</span>
                </button>
              </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 p-6 md:p-12 max-w-screen-xl mx-auto w-full">
              
              {/* Header */}
              <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h2 className="text-4xl md:text-5xl font-headline font-bold text-on-surface tracking-tight mb-2">
                    {adminTab === "prompts" && "Prompt Management"}
                    {adminTab === "dashboard" && "Dashboard Metrics"}
                    {adminTab === "analytics" && "Advanced Analytics"}
                    {adminTab === "uploads" && (formId ? "Modify Existing Prompt" : "Upload New Art Prompt")}
                    {adminTab === "settings" && "Portal Settings"}
                  </h2>
                  <p className="text-on-surface-variant text-base max-w-2xl leading-relaxed">
                    {adminTab === "prompts" && "Curate and publish high-quality AI prompts to the Sahara Gallery. Ensure all metadata is accurate before publishing."}
                    {adminTab === "dashboard" && "High level view of Sahara AI Gallery performance metrics, copies, and total visitor reach."}
                    {adminTab === "analytics" && "Track prompt popularities, sampler statistics, model usages and content trends."}
                    {adminTab === "uploads" && "Introduce new AI prompts into Sahara. Set up references, configure metrics, or generate detailed properties using Gemini."}
                    {adminTab === "settings" && "Configure gallery permissions, metadata declarations, layout templates, and administrative permissions."}
                  </p>
                </div>

                {/* Quick Add Prompt Button */}
                <div className="flex-shrink-0">
                  <button
                    onClick={() => {
                      resetUserForm();
                      setShowUserSubmitModal(true);
                    }}
                    className="px-5 py-3 bg-primary hover:bg-[#d6702e] text-on-primary font-label text-sm font-bold rounded-xl transition-all duration-300 flex items-center gap-2 active:scale-95 shadow-md hover:shadow-lg cursor-pointer"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Quick Popup Upload</span>
                  </button>
                </div>
              </header>

              {/* Analytics Summary Cards (Shown on Prompts, Dashboard, and Analytics tabs) */}
              {(adminTab === "prompts" || adminTab === "dashboard" || adminTab === "analytics") && (
                <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                  <div className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/60 shadow-[0_2px_16px_rgba(58,48,42,0.02)] flex flex-col relative overflow-hidden group">
                    <div className="absolute -right-6 -top-6 w-32 h-32 bg-primary-container/10 rounded-full blur-2xl group-hover:bg-primary-container/20 transition-colors pointer-events-none" />
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-on-surface-variant font-label text-xs uppercase tracking-wider font-bold">Total Gallery Views</h3>
                      <Eye className="text-primary bg-primary-container/30 p-2.5 w-10 h-10 rounded-full flex items-center justify-center" />
                    </div>
                    <p className="text-4xl font-headline font-bold text-on-surface">
                      {totalViews >= 1000000 ? `${(totalViews / 1000000).toFixed(1)}M` : totalViews >= 1000 ? `${(totalViews / 1000).toFixed(1)}k` : totalViews}
                    </p>
                    <div className="mt-2 text-xs text-on-surface-variant font-medium">
                      Live aggregate count across all database items
                    </div>
                  </div>

                  <div className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/60 shadow-[0_2px_16px_rgba(58,48,42,0.02)] flex flex-col relative overflow-hidden group">
                    <div className="absolute -right-6 -top-6 w-32 h-32 bg-secondary-container/30 rounded-full blur-2xl group-hover:bg-secondary-container/50 transition-colors pointer-events-none" />
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-on-surface-variant font-label text-xs uppercase tracking-wider font-bold">Prompts Copied</h3>
                      <Copy className="text-primary bg-primary-container/30 p-2.5 w-10 h-10 rounded-full flex items-center justify-center" />
                    </div>
                    <p className="text-4xl font-headline font-bold text-on-surface">
                      {totalCopies >= 1000 ? `${(totalCopies / 1000).toFixed(0)}k` : totalCopies}
                    </p>
                    <div className="mt-2 text-xs text-on-surface-variant font-medium">
                      Real-time clipboard copies recorded in Supabase
                    </div>
                  </div>
                </section>
              )}

              {/* TAB 1: PROMPT MANAGEMENT GRID LIST */}
              {adminTab === "prompts" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                  
                  {/* Side-by-side quick action to insert prompt */}
                  <div className="lg:col-span-4 bg-surface-container-low rounded-xl p-8 border border-outline-variant/60 shadow-sm h-fit">
                    <h3 className="text-xl font-headline font-semibold text-on-surface mb-4 border-b border-outline-variant/50 pb-2">
                      Quick Portal Actions
                    </h3>
                    <p className="text-sm text-on-surface-variant mb-6 leading-relaxed">
                      You can rapidly trigger prompt configuration. Either use the comprehensive detailed form workspace, or quickly submit using the popup upload modal.
                    </p>
                    <div className="flex flex-col gap-3">
                      <button 
                        onClick={() => {
                          resetAdminForm();
                          setAdminTab("uploads");
                        }}
                        className="w-full bg-primary hover:bg-[#d6702e] text-on-primary font-label font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2 shadow-sm cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Upload Detailed Form</span>
                      </button>

                      <button 
                        onClick={() => {
                          resetUserForm();
                          setShowUserSubmitModal(true);
                        }}
                        className="w-full border border-primary text-primary hover:bg-primary/5 font-label font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Open Quick Popup Modal</span>
                      </button>
                    </div>
                  </div>

                  {/* Right Column: Existing Prompts Scroll List */}
                  <div className="lg:col-span-8">
                    <div className="flex items-center justify-between mb-6 gap-4">
                      <h3 className="text-2xl font-headline font-semibold text-on-surface">Existing Prompts</h3>
                      
                      {/* Search / Filter bar */}
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4">
                          <Search className="w-4 h-4 text-outline" />
                        </span>
                        <input 
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search prompts..."
                          className="pl-9 pr-4 py-2.5 bg-surface-container-low border border-outline-variant rounded-full text-xs focus:outline-none focus:ring-1 focus:ring-primary w-48 md:w-64 focus:border-transparent transition-all placeholder:text-outline"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      {filteredPrompts.map((prompt) => (
                        <div 
                          key={prompt.id}
                          className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/50 flex flex-col sm:flex-row gap-6 items-start sm:items-center hover:border-primary/30 transition-colors shadow-[0_2px_12px_rgba(58,48,42,0.02)]"
                        >
                          {/* Image preview thumbnail */}
                          <img 
                            src={prompt.imageUrl} 
                            alt={prompt.title}
                            className="w-20 h-20 rounded-lg object-cover flex-shrink-0 bg-surface-dim border border-outline-variant/30"
                          />

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="bg-primary-container/20 text-on-primary-fixed-variant text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                                {prompt.category}
                              </span>
                              <span className="text-outline text-xs font-semibold">{prompt.model}</span>
                            </div>
                            
                            <h4 className="text-lg font-headline font-bold text-on-surface truncate">
                              {prompt.title}
                            </h4>
                            
                            <p className="text-xs text-on-surface-variant line-clamp-1 mt-1 font-body">
                              {prompt.promptText}
                            </p>
                          </div>

                          {/* Toggles & Actions */}
                          <div className="flex sm:flex-col items-center sm:items-end gap-4 sm:gap-2 w-full sm:w-auto mt-4 sm:mt-0 pt-4 sm:pt-0 border-t sm:border-t-0 border-outline-variant/30">
                            
                            {/* Live Toggle */}
                            <label className="flex items-center cursor-pointer gap-2">
                              <span className={`text-[11px] font-bold ${prompt.isLive ? "text-primary" : "text-outline"}`}>
                                {prompt.isLive ? "Live" : "Draft"}
                              </span>
                              <div className="relative">
                                <input 
                                  type="checkbox"
                                  checked={prompt.isLive}
                                  onChange={() => handleToggleStatus(prompt.id)}
                                  className="sr-only peer"
                                />
                                <div className="w-9 h-5 bg-outline-variant rounded-full peer peer-checked:bg-primary transition-colors" />
                                <div className="absolute left-[2px] top-[2px] bg-white w-4 h-4 rounded-full transition-all peer-checked:translate-x-full" />
                              </div>
                            </label>

                            {/* CRUD actions buttons */}
                            <div className="flex gap-1.5 ml-auto sm:ml-0">
                              <button 
                                onClick={() => handleCopyPrompt(prompt)}
                                className="p-2 text-on-surface-variant hover:text-primary hover:bg-primary-container/10 rounded-md transition-all flex items-center justify-center w-8 h-8"
                                title="Copy Prompt text"
                              >
                                {copiedId === prompt.id ? (
                                  <Check className="w-4 h-4 text-green-600 animate-bounce" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>

                              <button 
                                onClick={() => handleLoadEditForm(prompt)}
                                className="p-2 text-on-surface-variant hover:text-primary hover:bg-primary-container/10 rounded-md transition-colors flex items-center justify-center w-8 h-8"
                                title="Edit prompt details"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              <button 
                                onClick={() => handleDeletePrompt(prompt.id)}
                                className="p-2 text-on-surface-variant hover:text-error hover:bg-error-container/30 rounded-md transition-colors flex items-center justify-center w-8 h-8"
                                title="Delete prompt"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                        </div>
                      ))}
                    </div>

                    {/* Pagination dummy indicators */}
                    <div className="mt-8 flex justify-center items-center gap-2">
                      <button 
                        onClick={() => triggerToast("You are on page 1 of 1")}
                        className="p-2 rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface hover:text-primary transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="px-4 py-2 font-label text-xs font-semibold text-on-surface bg-surface-container border border-outline-variant/65 rounded-lg">
                        Page 1 of 1
                      </span>
                      <button 
                        onClick={() => triggerToast("You are on page 1 of 1")}
                        className="p-2 rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface hover:text-primary transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                  </div>
                </div>
              )}

              {/* TAB 2: UPLOAD OR EDIT PROMPT FORM */}
              {adminTab === "uploads" && (
                <div className="bg-surface-container-low rounded-xl p-8 border border-outline-variant/50 shadow-sm max-w-3xl mx-auto">
                  <div className="flex justify-between items-center mb-6 border-b border-outline-variant/50 pb-4">
                    <h3 className="text-2xl font-headline font-semibold text-on-surface">
                      {formId ? `Modify: ${formTitle}` : "Upload New Art Prompt"}
                    </h3>
                    {formId && (
                      <button 
                        onClick={resetAdminForm}
                        className="text-xs text-primary hover:underline font-semibold font-label"
                      >
                        Cancel Editing
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleSubmitForm} className="space-y-6">
                    {/* Title */}
                    <div>
                      <label className="block text-xs font-label font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                        Title
                      </label>
                      <input 
                        type="text"
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        placeholder="e.g., Sun-drenched Desert Oasis"
                        className="w-full bg-white border border-outline-variant rounded-lg px-4 py-3 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all placeholder:text-outline text-sm"
                        required
                      />
                    </div>

                    {/* Image Upload Row (Either paste link or file select) */}
                    <div>
                      <label className="block text-xs font-label font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                        Reference Image
                      </label>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Drag, Drop & Select File */}
                        <div className="border-2 border-dashed border-outline-variant rounded-xl p-6 text-center bg-white hover:bg-surface-bright transition-colors cursor-pointer group relative">
                          <input 
                            type="file"
                            accept="image/*"
                            onChange={handleImageFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                          <Upload className="w-8 h-8 text-outline mx-auto mb-2 group-hover:text-primary transition-colors" />
                          <p className="text-on-surface font-semibold text-xs">Drag and drop file here</p>
                          <p className="text-outline text-[10px] mt-0.5">or click to browse local files</p>
                        </div>

                        {/* Paste image URL as alternative */}
                        <div className="flex flex-col justify-center gap-3">
                          <input 
                            type="url"
                            value={formImageUrl}
                            onChange={(e) => {
                              setFormImageUrl(e.target.value);
                              setFormImagePreview(e.target.value);
                              setFormImageFile(null); // Clear local file to prioritize URL
                            }}
                            placeholder="Or paste direct image URL link..."
                            className="w-full bg-white border border-outline-variant rounded-lg px-4 py-3 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all placeholder:text-outline text-xs"
                          />
                          <button 
                            type="button"
                            onClick={() => {
                              // Assign random stock sienna photo
                              const rand = ART_IMAGES[Math.floor(Math.random() * ART_IMAGES.length)];
                              setFormImageUrl(rand);
                              setFormImagePreview(rand);
                              triggerToast("Assigned elegant warm-minimalist stock illustration!");
                            }}
                            className="py-2.5 px-4 bg-secondary-container hover:bg-secondary text-on-secondary-container hover:text-on-secondary text-xs rounded-lg font-label font-bold transition-all text-center flex items-center justify-center gap-1"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Pick Sahara Stock Wallpaper</span>
                          </button>
                        </div>
                      </div>

                      {/* Preview area */}
                      {formImagePreview && (
                        <div className="mt-4 flex items-center gap-4 p-3 bg-white border border-outline-variant/50 rounded-lg max-w-sm">
                          <img 
                            src={formImagePreview} 
                            alt="Reference preview"
                            className="w-16 h-16 object-cover rounded-md border border-outline-variant/30 flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-on-surface truncate">Preview selected</p>
                            <p className="text-[10px] text-outline truncate">{formImageUrl || "Local Uploaded File"}</p>
                            <button 
                              type="button"
                              onClick={() => {
                                setFormImageUrl("");
                                setFormImagePreview("");
                                setFormImageFile(null);
                              }}
                              className="text-[10px] text-red-600 hover:underline font-semibold font-label mt-1"
                            >
                              Remove Image
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Positive Prompt Text area */}
                    <div>
                      <label className="block text-xs font-label font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                        Full Prompt Text
                      </label>
                      <textarea 
                        value={formPromptText}
                        onChange={(e) => setFormPromptText(e.target.value)}
                        placeholder="Enter the exact positive prompt text used to render..."
                        rows={4}
                        className="w-full bg-white border border-outline-variant rounded-lg px-4 py-3 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all placeholder:text-outline resize-none text-sm leading-relaxed"
                        required
                      />
                    </div>

                    {/* Negative Prompt Text area */}
                    <div>
                      <label className="block text-xs font-label font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                        Negative Prompt (Optional)
                      </label>
                      <textarea 
                        value={formNegativePrompt}
                        onChange={(e) => setFormNegativePrompt(e.target.value)}
                        placeholder="Enter features, styles, or details to explicitly filter or exclude..."
                        rows={2}
                        className="w-full bg-white border border-outline-variant rounded-lg px-4 py-3 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all placeholder:text-outline resize-none text-sm leading-relaxed"
                      />
                    </div>

                    {/* Dropdowns for Categories and Models */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-label font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                          Category
                        </label>
                        <select 
                          value={formCategory}
                          onChange={(e) => setFormCategory(e.target.value)}
                          className="w-full bg-white border border-outline-variant rounded-lg px-4 py-3 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all appearance-none cursor-pointer text-sm font-semibold"
                        >
                          <option>Architecture</option>
                          <option>Realistic Portrait</option>
                          <option>Cinematic</option>
                          <option>Photography</option>
                          <option>3D Character</option>
                          <option>Anime</option>
                          <option>Logo Design</option>
                          <option>Wallpaper</option>
                          <option>Abstract</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-label font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                          AI Model Configuration
                        </label>
                        <select 
                          value={formModel}
                          onChange={(e) => setFormModel(e.target.value)}
                          className="w-full bg-white border border-outline-variant rounded-lg px-4 py-3 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all appearance-none cursor-pointer text-sm font-semibold"
                        >
                          <option>Midjourney v6</option>
                          <option>Sahara V2.1</option>
                          <option>DALL-E 3</option>
                          <option>Stable Diffusion XL</option>
                          <option>Octane Render</option>
                        </select>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button 
                      type="submit"
                      className="w-full bg-primary text-on-primary font-label font-bold py-4 rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-all duration-300 shadow-md flex justify-center items-center gap-2 mt-4 cursor-pointer"
                    >
                      <Plus className="w-5 h-5" />
                      <span>{formId ? "Save Modifications" : "Publish to Sahara Gallery"}</span>
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 3: DYNAMIC ENGAGEMENT DASHBOARD */}
              {adminTab === "dashboard" && (
                <div className="space-y-8 max-w-5xl mx-auto">
                  {/* Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/50 shadow-sm flex items-center gap-4">
                      <div className="p-3.5 bg-primary/10 rounded-lg text-primary">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-outline text-xs uppercase tracking-wider font-semibold font-label">Artworks</p>
                        <h4 className="text-2xl font-headline font-bold text-on-surface">{prompts.length}</h4>
                      </div>
                    </div>

                    <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/50 shadow-sm flex items-center gap-4">
                      <div className="p-3.5 bg-green-500/10 rounded-lg text-green-500">
                        <CheckCircle className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-outline text-xs uppercase tracking-wider font-semibold font-label">Live on Gallery</p>
                        <h4 className="text-2xl font-headline font-bold text-on-surface">{prompts.filter(p => p.isLive).length}</h4>
                      </div>
                    </div>

                    <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/50 shadow-sm flex items-center gap-4">
                      <div className="p-3.5 bg-yellow-500/10 rounded-lg text-yellow-500">
                        <Ban className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-outline text-xs uppercase tracking-wider font-semibold font-label">Drafts Saved</p>
                        <h4 className="text-2xl font-headline font-bold text-on-surface">{prompts.filter(p => !p.isLive).length}</h4>
                      </div>
                    </div>

                    <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/50 shadow-sm flex items-center gap-4">
                      <div className="p-3.5 bg-primary/10 rounded-lg text-primary">
                        <TrendingUp className="w-6 h-6 animate-pulse" />
                      </div>
                      <div>
                        <p className="text-outline text-xs uppercase tracking-wider font-semibold font-label">Total Views</p>
                        <h4 className="text-2xl font-headline font-bold text-on-surface">
                          {prompts.reduce((acc, p) => acc + (p.views || 0), 0)}
                        </h4>
                      </div>
                    </div>
                  </div>

                  {/* Top Insights */}
                  <div className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/50 shadow-sm text-left">
                    <h3 className="text-xl font-headline font-bold text-on-surface mb-6 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-primary" />
                      <span>Welcome, Chief Curator</span>
                    </h3>
                    <p className="text-on-surface-variant text-sm leading-relaxed mb-6">
                      This is the active administrative dashboard for your Curated Gallery. Here, you can publish detailed prompt guidelines, design reference styles with midjourney configurations, delete prompts, or expand ideas on the fly with Google Gemini.
                    </p>
                    <div className="flex flex-wrap gap-4">
                      <button 
                        onClick={() => setAdminTab("uploads")}
                        className="px-5 py-2.5 bg-primary text-on-primary hover:bg-primary-container rounded-lg font-label font-bold text-xs shadow-sm transition-all"
                      >
                        Publish Brand New Prompt
                      </button>
                      <button 
                        onClick={() => {
                          setAiInputPrompt("A sun-baked minimal interior design in Santorini with raw plaster walls");
                          setShowAiModal(true);
                          handleGenerateWithGemini();
                        }}
                        className="px-5 py-2.5 border border-primary/30 text-primary hover:bg-primary/5 rounded-lg font-label font-bold text-xs transition-all flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Ask Gemini to Create One</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: ADVANCED ENGAGEMENT ANALYTICS */}
              {adminTab === "analytics" && (
                <div className="space-y-8 max-w-5xl mx-auto text-left">
                  {/* Detailed Counts */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/50 shadow-sm">
                      <h5 className="text-xs font-bold text-outline uppercase tracking-wider mb-2 font-label">Aggregate Views</h5>
                      <h3 className="text-4xl font-headline font-bold text-on-surface mb-2">
                        {prompts.reduce((acc, p) => acc + (p.views || 0), 0)}
                      </h3>
                      <p className="text-[11px] text-on-surface-variant font-label">Total exposures on details and listing screens</p>
                    </div>

                    <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/50 shadow-sm">
                      <h5 className="text-xs font-bold text-outline uppercase tracking-wider mb-2 font-label">Total Likes Received</h5>
                      <h3 className="text-4xl font-headline font-bold text-tertiary mb-2">
                        {prompts.reduce((acc, p) => acc + (p.likes || 0), 0)}
                      </h3>
                      <p className="text-[11px] text-on-surface-variant font-label">Total heart reactions on gallery items</p>
                    </div>

                    <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/50 shadow-sm">
                      <h5 className="text-xs font-bold text-outline uppercase tracking-wider mb-2 font-label">Prompts Copied</h5>
                      <h3 className="text-4xl font-headline font-bold text-primary mb-2">
                        {prompts.reduce((acc, p) => acc + (p.copiedCount || 0), 0)}
                      </h3>
                      <p className="text-[11px] text-on-surface-variant font-label">Total times prompt was copied to user clipboard</p>
                    </div>
                  </div>

                  {/* Popular Items Table */}
                  <div className="bg-surface-container-low rounded-xl border border-outline-variant/50 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-outline-variant/40">
                      <h4 className="text-lg font-headline font-bold text-on-surface">Masterpieces Ranked by Popularity</h4>
                      <p className="text-xs text-on-surface-variant mt-0.5">Popularity index is calculated as Views + (Likes × 2) + (Copies × 3)</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-surface text-on-surface-variant border-b border-outline-variant/40">
                          <tr>
                            <th className="px-6 py-3.5 text-left font-semibold text-xs font-label">Artwork</th>
                            <th className="px-6 py-3.5 text-left font-semibold text-xs font-label">Category</th>
                            <th className="px-6 py-3.5 text-left font-semibold text-xs font-label">Model</th>
                            <th className="px-6 py-3.5 text-right font-semibold text-xs font-label">Views</th>
                            <th className="px-6 py-3.5 text-right font-semibold text-xs font-label">Likes</th>
                            <th className="px-6 py-3.5 text-right font-semibold text-xs font-label">Copies</th>
                            <th className="px-6 py-3.5 text-right font-semibold text-xs font-label">Popularity</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant/30">
                          {[...prompts]
                            .sort((a, b) => {
                              const scoreA = (a.views || 0) + (a.likes || 0) * 2 + (a.copiedCount || 0) * 3;
                              const scoreB = (b.views || 0) + (b.likes || 0) * 2 + (b.copiedCount || 0) * 3;
                              return scoreB - scoreA;
                            })
                            .map((prompt) => {
                              const popularity = (prompt.views || 0) + (prompt.likes || 0) * 2 + (prompt.copiedCount || 0) * 3;
                              return (
                                <tr key={prompt.id} className="hover:bg-surface-bright/50 transition-colors">
                                  <td className="px-6 py-4 flex items-center gap-3">
                                    <img src={prompt.imageUrl} alt={prompt.title} className="w-10 h-10 rounded-lg object-cover bg-surface" />
                                    <span className="font-semibold text-on-surface line-clamp-1 max-w-[200px]">{prompt.title}</span>
                                  </td>
                                  <td className="px-6 py-4 text-on-surface-variant">{prompt.category}</td>
                                  <td className="px-6 py-4 text-[#f0a878] font-mono text-xs">{prompt.model}</td>
                                  <td className="px-6 py-4 text-right">{prompt.views}</td>
                                  <td className="px-6 py-4 text-right text-tertiary font-semibold">{prompt.likes}</td>
                                  <td className="px-6 py-4 text-right text-primary font-semibold">{prompt.copiedCount}</td>
                                  <td className="px-6 py-4 text-right font-bold text-on-surface">{popularity}</td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: SECURE DATABASE INTEGRATION PANEL */}
              {adminTab === "settings" && (
                <div className="space-y-8 max-w-5xl mx-auto text-left">
                  {/* Status Card */}
                  <div className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/50 shadow-sm">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <h4 className="text-xl font-headline font-bold text-on-surface">Supabase Integration Panel</h4>
                        <p className="text-xs text-on-surface-variant mt-1">Configure your serverless relational backend & secure storage bucket.</p>
                      </div>
                      <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-outline-variant">
                        <span className={`w-3 h-3 rounded-full ${isSupabaseActive() ? "bg-green-500 animate-pulse" : "bg-yellow-500"}`} />
                        <span className="font-mono text-xs font-semibold text-on-surface">
                          {isSupabaseActive() ? "Connected & Active" : "Local Storage Mode"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 p-4 rounded-lg bg-surface border border-outline-variant/50 text-xs text-on-surface-variant space-y-2">
                      <p>
                        <strong className="text-on-surface">VITE_SUPABASE_URL:</strong> {isSupabaseConfigured ? `"${supabaseUrl}"` : "missing or contains template values"}
                      </p>
                      <p>
                        <strong className="text-on-surface">VITE_SUPABASE_ANON_KEY:</strong> {isSupabaseConfigured ? "configured (Verified)" : "missing or contains template values"}
                      </p>
                      <p className="text-[10px] text-primary/80 mt-1 font-mono">
                        💡 Tip: If you ran the SQL on your database but columns are still reported as missing, execute <code className="bg-[#1a1412] text-[#f4efe3] px-1 py-0.5 rounded">NOTIFY pgrst, 'reload schema';</code> in your Supabase SQL editor to force-refresh the PostgREST schema cache!
                      </p>
                      {dbErrorMsg && (
                        <div className="mt-4 p-3 bg-error-container/20 border border-error/20 text-error rounded-lg flex items-start gap-2">
                          <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-[11px]">Database Fetch Issue Found:</p>
                            <p className="text-[10px] mt-0.5">{dbErrorMsg}</p>
                            <p className="text-[10px] mt-1 text-on-surface-variant">This usually means your credentials are active, but you have not created the <code className="bg-surface px-1 py-0.5 rounded text-primary">prompts</code> table yet using the SQL editor below.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Schema instructions */}
                  <div className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/50 shadow-sm space-y-6">
                    <div>
                      <h4 className="text-lg font-headline font-bold text-on-surface">Step 1: Create PostgreSQL Database Table</h4>
                      <p className="text-xs text-on-surface-variant mt-1">Copy and execute the following DDL script in your Supabase SQL Editor to provision the relational table with columns optimized for index searching:</p>
                    </div>

                    <div className="relative">
                      <pre className="bg-[#1a1412] text-[#f4efe3] font-mono text-xs p-6 rounded-xl overflow-x-auto border border-outline-variant/10 select-all max-h-[280px]">
{`create table prompts (
  id text primary key,
  title text not null,
  prompt_text text not null,
  negative_prompt text,
  category text not null,
  model text not null,
  dimensions text default '1920x1080' not null,
  sampler text default 'DPM++ 2M Karras' not null,
  steps integer default 40 not null,
  image_url text not null,
  views integer default 0 not null,
  views_count integer default 0 not null,
  likes integer default 0 not null,
  copied_count integer default 0 not null,
  copy_count integer default 0 not null,
  is_live boolean default true not null,
  status text default 'active' not null,
  tags text[] default '{}'::text[] not null,
  author text default 'Sahara Premium Admin' not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable full read access for public users
alter table prompts enable row level security;
create policy "Allow public read access" on prompts for select using (true);

-- Enable full write access for authenticated admin owners with matching approved email
create policy "Allow admin write access" on prompts for all using (
  auth.role() = 'authenticated' and (auth.jwt() ->> 'email') = 'cryptoyas412@gmail.com'
);`}
                      </pre>
                      <button 
                        onClick={() => {
                          const sqlText = `create table prompts (
  id text primary key,
  title text not null,
  prompt_text text not null,
  negative_prompt text,
  category text not null,
  model text not null,
  dimensions text default '1920x1080' not null,
  sampler text default 'DPM++ 2M Karras' not null,
  steps integer default 40 not null,
  image_url text not null,
  views integer default 0 not null,
  views_count integer default 0 not null,
  likes integer default 0 not null,
  copied_count integer default 0 not null,
  copy_count integer default 0 not null,
  is_live boolean default true not null,
  status text default 'active' not null,
  tags text[] default '{}'::text[] not null,
  author text default 'Sahara Premium Admin' not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable full read access for public users
alter table prompts enable row level security;
create policy "Allow public read access" on prompts for select using (true);

-- Enable full write access for authenticated admin owners with matching approved email
create policy "Allow admin write access" on prompts for all using (
  auth.role() = 'authenticated' and (auth.jwt() ->> 'email') = 'cryptoyas412@gmail.com'
);`;
                          copyToClipboard(sqlText);
                          triggerToast("SQL Schema copied to clipboard!");
                        }}
                        className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white border border-white/20 p-2 rounded-lg text-xs font-label font-bold flex items-center gap-1 cursor-pointer transition-all"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Script</span>
                      </button>
                    </div>

                    <div>
                      <h4 className="text-lg font-headline font-bold text-on-surface">Step 2: Create Storage Bucket for Uploads</h4>
                      <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                        To support beautiful local file drag-and-drop reference uploads, create a storage bucket in your Supabase project:
                      </p>
                      <ol className="list-decimal list-inside text-xs text-on-surface-variant mt-2.5 space-y-2.5 bg-surface p-5 rounded-lg border border-outline-variant/40">
                        <li>Go to the <strong className="text-on-surface">Storage</strong> tab in your Supabase Sidebar.</li>
                        <li>Click <strong className="text-on-surface">New Bucket</strong>, name it exactly <code className="bg-[#1a1412] text-primary px-1.5 py-0.5 rounded font-mono text-[11px]">sahara-prompts</code>.</li>
                        <li>Toggle the bucket status to <strong className="text-on-surface">Public</strong> (so that images uploaded by you are viewable by public guests).</li>
                        <li>Save the bucket. Reference image uploads will immediately sync with high-speed CDN distribution!</li>
                      </ol>
                    </div>

                    {isSupabaseActive() && (
                      <div className="pt-4 border-t border-outline-variant/40 flex justify-between items-center gap-4 flex-wrap">
                        <div>
                          <h5 className="font-bold text-xs text-on-surface">Database Seeding Utilities</h5>
                          <p className="text-[11px] text-on-surface-variant mt-0.5">Need to backup local cache prompts or force initial seed to Supabase?</p>
                        </div>
                        <button 
                          onClick={async () => {
                            triggerToast("Syncing offline records to Supabase...");
                            const ok = await seedInitialPromptsToSupabase(prompts);
                            if (ok) {
                              triggerToast("Successfully populated live Supabase table!");
                            } else {
                              triggerToast("Failed: Double check if table is created.");
                            }
                          }}
                          className="px-4 py-2 bg-primary text-on-primary hover:bg-primary-container rounded-lg font-label font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Push Seeding & Override</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

            </main>
          </div>
        )}

      </main>

      {/* =========================================================================
          GEMINI ART PROMPT GENERATOR MODAL DIALOG OVERLAY
          ========================================================================= */}
      <AnimatePresence>
        {showAiModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Dark background blur */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#1a1412]/80 backdrop-blur-md"
              onClick={() => {
                if (!aiGenerating) setShowAiModal(false);
              }}
            />

            {/* Modal Box */}
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-background text-on-background rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden z-10 border border-outline-variant/60 flex flex-col max-h-[85vh]"
            >
              {/* Header */}
              <div className="bg-surface-container p-6 border-b border-outline-variant/40 flex justify-between items-center flex-shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary animate-spin" />
                  <h3 className="text-2xl font-headline font-bold text-on-surface">
                    Sahara Gemini AI Copilot
                  </h3>
                </div>
                <button 
                  onClick={() => setShowAiModal(false)}
                  disabled={aiGenerating}
                  className="text-on-surface-variant hover:text-primary text-xs font-bold font-label disabled:opacity-50"
                >
                  Close
                </button>
              </div>

              {/* Body */}
              <div className="p-8 overflow-y-auto space-y-6">
                {aiGenerating ? (
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                    <Loader2 className="w-12 h-12 animate-spin text-primary" />
                    <p className="font-headline text-xl text-on-surface">Expanding prompt into sun-baked art...</p>
                    <p className="text-xs text-on-surface-variant max-w-sm">
                      Our server-side Gemini 3.5 Flash model is creating a detailed, highly descriptive warm-minimalist configuration matching terracotta and linen textures...
                    </p>
                  </div>
                ) : aiError ? (
                  <div className="p-6 bg-error-container text-on-error-container rounded-xl border border-error/20">
                    <p className="font-bold text-sm mb-1">Prompt Expansion Failed</p>
                    <p className="text-xs">{aiError}</p>
                    <button 
                      onClick={handleGenerateWithGemini}
                      className="mt-4 px-4 py-2 bg-primary text-on-primary text-xs font-bold rounded-lg hover:bg-primary-container"
                    >
                      Try Again
                    </button>
                  </div>
                ) : aiGeneratedPrompt ? (
                  <div className="space-y-6">
                    {/* Intro */}
                    <div className="p-4 bg-primary-container/20 border border-primary/20 rounded-xl flex items-start gap-3">
                      <CheckCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-on-primary-fixed-variant">AI Configuration Completed</p>
                        <p className="text-[11px] text-on-surface-variant mt-0.5">
                          Gemini has expanded your core request with luxury descriptive aesthetics. Review details below before saving.
                        </p>
                      </div>
                    </div>

                    {/* Image Preview / Title */}
                    <div className="flex flex-col md:flex-row gap-6">
                      <img 
                        src={aiGeneratedPrompt.imageUrl} 
                        alt="Generated representation placeholder"
                        className="w-32 h-32 object-cover rounded-lg border border-outline-variant/40 shadow-sm bg-surface-dim flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="bg-primary/10 text-primary border border-primary/30 px-2.5 py-0.5 rounded text-[10px] font-bold uppercase font-label">
                          {aiGeneratedPrompt.category}
                        </span>
                        <h4 className="font-headline text-2xl font-bold text-on-surface mt-1.5">
                          {aiGeneratedPrompt.title}
                        </h4>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {aiGeneratedPrompt.tags?.map(tag => (
                            <span key={tag} className="text-[10px] px-2 py-0.5 bg-secondary-container text-on-secondary-container rounded font-label font-semibold">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Prompt text */}
                    <div>
                      <h5 className="text-xs font-bold font-label text-on-surface-variant uppercase tracking-wider mb-2">Expanded Art Prompt</h5>
                      <p className="p-4 bg-surface-container-low border border-outline-variant/40 rounded-lg text-sm leading-relaxed text-on-surface font-body select-all">
                        {aiGeneratedPrompt.promptText}
                      </p>
                    </div>

                    {/* Negative prompt */}
                    {aiGeneratedPrompt.negativePrompt && (
                      <div>
                        <h5 className="text-xs font-bold font-label text-on-surface-variant uppercase tracking-wider mb-2">Negative Prompts</h5>
                        <p className="p-4 bg-surface-container-low border border-outline-variant/40 rounded-lg text-sm leading-relaxed text-on-surface-variant font-body select-all">
                          {aiGeneratedPrompt.negativePrompt}
                        </p>
                      </div>
                    )}

                    {/* Seed metrics */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-outline-variant/40 text-center">
                      <div className="p-3 bg-surface-container rounded-lg">
                        <p className="text-[10px] text-on-surface-variant uppercase font-semibold font-label">Sampler</p>
                        <p className="text-xs font-bold mt-0.5 truncate">{aiGeneratedPrompt.sampler}</p>
                      </div>
                      <div className="p-3 bg-surface-container rounded-lg">
                        <p className="text-[10px] text-on-surface-variant uppercase font-semibold font-label">Steps</p>
                        <p className="text-xs font-bold mt-0.5">{aiGeneratedPrompt.steps}</p>
                      </div>
                      <div className="p-3 bg-surface-container rounded-lg">
                        <p className="text-[10px] text-on-surface-variant uppercase font-semibold font-label">Dimensions</p>
                        <p className="text-xs font-bold mt-0.5">{aiGeneratedPrompt.dimensions}</p>
                      </div>
                      <div className="p-3 bg-surface-container rounded-lg">
                        <p className="text-[10px] text-on-surface-variant uppercase font-semibold font-label">Platform</p>
                        <p className="text-xs font-bold mt-0.5 truncate">{aiGeneratedPrompt.model}</p>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Footer */}
              <div className="bg-surface-container p-6 border-t border-outline-variant/40 flex justify-end gap-3 flex-shrink-0">
                <button 
                  onClick={() => setShowAiModal(false)}
                  disabled={aiGenerating}
                  className="px-5 py-2.5 bg-transparent hover:bg-surface-container-highest text-on-surface font-label font-bold text-xs rounded-lg transition-colors border border-outline-variant disabled:opacity-50"
                >
                  Discard
                </button>
                {aiGeneratedPrompt && (
                  <button 
                    onClick={handleSaveGeneratedPrompt}
                    className="px-6 py-2.5 bg-primary hover:bg-primary-container text-on-primary font-label font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save & Publish to Gallery</span>
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {showUserSubmitModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Dark background blur */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#1a1412]/85 backdrop-blur-md"
              onClick={() => {
                if (!isSavingUserForm) setShowUserSubmitModal(false);
              }}
            />

            {/* Modal Box */}
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-[#1e1916] text-[#f4efe3] rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden z-10 border border-[#f4efe3]/10 flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="bg-[#181310] p-6 border-b border-[#f4efe3]/10 flex justify-between items-center flex-shrink-0">
                <div className="flex items-center gap-2">
                  <Plus className="w-5 h-5 text-primary" />
                  <h3 className="text-xl font-headline font-bold text-primary">
                    Share Your AI Image Prompt
                  </h3>
                </div>
                <button 
                  type="button"
                  onClick={() => setShowUserSubmitModal(false)}
                  disabled={isSavingUserForm}
                  className="text-[#f4efe3]/60 hover:text-primary text-xs font-bold font-label disabled:opacity-50 cursor-pointer"
                >
                  Close
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmitUserForm} className="flex-grow overflow-y-auto p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Title */}
                  <div>
                    <label className="block text-xs font-label font-bold text-[#f4efe3]/70 uppercase tracking-wider mb-1.5">
                      Prompt Title *
                    </label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. Terracotta Sun Temple"
                      value={userFormTitle}
                      onChange={(e) => setUserFormTitle(e.target.value)}
                      className="w-full bg-[#181310] border border-[#f4efe3]/10 rounded-lg px-4 py-2.5 text-sm text-[#f4efe3] focus:outline-none focus:border-primary placeholder-[#f4efe3]/20"
                    />
                  </div>

                  {/* Creator / Author */}
                  <div>
                    <label className="block text-xs font-label font-bold text-[#f4efe3]/70 uppercase tracking-wider mb-1.5">
                      Your Name / Handle
                    </label>
                    <input 
                      type="text"
                      placeholder="e.g. SaharaCreator (or leave blank for Anonymous)"
                      value={userFormAuthor}
                      onChange={(e) => setUserFormAuthor(e.target.value)}
                      className="w-full bg-[#181310] border border-[#f4efe3]/10 rounded-lg px-4 py-2.5 text-sm text-[#f4efe3] focus:outline-none focus:border-primary placeholder-[#f4efe3]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Category */}
                  <div>
                    <label className="block text-xs font-label font-bold text-[#f4efe3]/70 uppercase tracking-wider mb-1.5">
                      Category
                    </label>
                    <select
                      value={userFormCategory}
                      onChange={(e) => setUserFormCategory(e.target.value)}
                      className="w-full bg-[#181310] border border-[#f4efe3]/10 rounded-lg px-4 py-2.5 text-sm text-[#f4efe3] focus:outline-none focus:border-primary"
                    >
                      <option value="Architecture">Architecture</option>
                      <option value="Interior Design">Interior Design</option>
                      <option value="Landscape">Landscape</option>
                      <option value="Photography">Photography</option>
                      <option value="3D Character">3D Character</option>
                      <option value="Anime">Anime</option>
                      <option value="Logo Design">Logo Design</option>
                      <option value="Wallpaper">Wallpaper</option>
                      <option value="Abstract">Abstract</option>
                    </select>
                  </div>

                  {/* Model */}
                  <div>
                    <label className="block text-xs font-label font-bold text-[#f4efe3]/70 uppercase tracking-wider mb-1.5">
                      AI Model Used
                    </label>
                    <select
                      value={userFormModel}
                      onChange={(e) => setUserFormModel(e.target.value)}
                      className="w-full bg-[#181310] border border-[#f4efe3]/10 rounded-lg px-4 py-2.5 text-sm text-[#f4efe3] focus:outline-none focus:border-primary"
                    >
                      <option value="Sahara V2.1">Sahara V2.1 (Highly Recommended)</option>
                      <option value="Midjourney v6">Midjourney v6</option>
                      <option value="Stable Diffusion 3">Stable Diffusion 3</option>
                      <option value="DALL-E 3">DALL-E 3</option>
                    </select>
                  </div>
                </div>

                {/* Positive Prompt */}
                <div>
                  <label className="block text-xs font-label font-bold text-[#f4efe3]/70 uppercase tracking-wider mb-1.5">
                    Full Positive Prompt *
                  </label>
                  <textarea 
                    required
                    rows={3}
                    placeholder="Describe the aesthetic elements, lighting, camera lens details, color palette..."
                    value={userFormPromptText}
                    onChange={(e) => setUserFormPromptText(e.target.value)}
                    className="w-full bg-[#181310] border border-[#f4efe3]/10 rounded-lg p-4 text-sm text-[#f4efe3] focus:outline-none focus:border-primary placeholder-[#f4efe3]/20 font-sans leading-relaxed resize-none"
                  />
                </div>

                {/* Negative Prompt */}
                <div>
                  <label className="block text-xs font-label font-bold text-[#f4efe3]/70 uppercase tracking-wider mb-1.5">
                    Negative Prompt (Optional)
                  </label>
                  <textarea 
                    rows={1.5}
                    placeholder="Things to avoid, e.g. low quality, blurry, high-contrast, cool blue lights..."
                    value={userFormNegativePrompt}
                    onChange={(e) => setUserFormNegativePrompt(e.target.value)}
                    className="w-full bg-[#181310] border border-[#f4efe3]/10 rounded-lg p-3 text-sm text-[#f4efe3] focus:outline-none focus:border-primary placeholder-[#f4efe3]/20 font-sans leading-relaxed resize-none"
                  />
                </div>

                {/* Art Image Source Selector */}
                <div className="border-t border-[#f4efe3]/10 pt-4">
                  <span className="block text-xs font-label font-bold text-[#f4efe3]/70 uppercase tracking-wider mb-3">
                    Add Reference Artwork Image
                  </span>

                  {/* Thumbnail Previews Options */}
                  <div className="mb-4">
                    <span className="block text-[11px] font-label text-[#f4efe3]/50 mb-1.5">Option A: Click to choose a beautiful warm Sahara Stock Wallpaper:</span>
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {ART_IMAGES.map((imgUrl, index) => {
                        const isSelected = userFormImageUrl === imgUrl;
                        return (
                          <button
                            key={index}
                            type="button"
                            onClick={() => {
                              setUserFormImageUrl(imgUrl);
                              setUserFormImagePreview(imgUrl);
                              setUserFormImageFile(null);
                              triggerToast(`Selected Stock Image Option #${index + 1}`);
                            }}
                            className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                              isSelected ? "border-primary scale-102 shadow-lg" : "border-transparent hover:opacity-80"
                            }`}
                          >
                            <img src={imgUrl} alt={`Stock ${index}`} className="w-full h-full object-cover" />
                            {isSelected && (
                              <div className="absolute inset-0 bg-primary/25 flex items-center justify-center">
                                <Check className="w-4 h-4 text-white" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Manual file upload / Drag-n-drop */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <span className="block text-[11px] font-label text-[#f4efe3]/50 mb-1.5">Option B: Or drag-and-drop / upload a custom image file:</span>
                      <label className="border-2 border-dashed border-[#f4efe3]/15 hover:border-primary/45 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors bg-[#181310]/50 h-32 text-center">
                        <input 
                          type="file"
                          accept="image/*"
                          onChange={handleUserImageFileChange}
                          className="hidden"
                        />
                        <Upload className="w-5 h-5 text-primary mb-1 animate-bounce" />
                        <span className="text-xs font-bold text-[#f4efe3]">Upload reference image</span>
                        <span className="text-[10px] text-[#f4efe3]/40 mt-1 select-none">JPEG, PNG, WebP format</span>
                      </label>
                    </div>

                    {/* Direct Image URL Link */}
                    <div>
                      <span className="block text-[11px] font-label text-[#f4efe3]/50 mb-1.5">Option C: Or paste a direct image URL address link:</span>
                      <div className="flex flex-col justify-between h-32 font-sans">
                        <input 
                          type="url"
                          placeholder="https://example.com/art-image.jpg"
                          value={userFormImageUrl}
                          onChange={(e) => {
                            setUserFormImageUrl(e.target.value);
                            setUserFormImagePreview(e.target.value);
                            setUserFormImageFile(null);
                          }}
                          className="w-full bg-[#181310] border border-[#f4efe3]/10 rounded-lg px-4 py-2.5 text-xs text-[#f4efe3] focus:outline-none focus:border-primary placeholder-[#f4efe3]/20"
                        />
                        
                        {/* Active Image Preview Indicator */}
                        <div className="bg-[#181310] border border-[#f4efe3]/10 rounded-lg p-2.5 flex items-center gap-3">
                          <div className="w-10 h-10 rounded bg-[#181310] overflow-hidden border border-[#f4efe3]/10 flex-shrink-0 flex items-center justify-center">
                            {userFormImagePreview ? (
                              <img src={userFormImagePreview} alt="Chosen Preview" className="w-full h-full object-cover" />
                            ) : (
                              <ImageIcon className="w-5 h-5 text-[#f4efe3]/20" />
                            )}
                          </div>
                          <div className="min-w-0 flex-grow">
                            <p className="text-[10px] font-bold text-[#f4efe3]/70 truncate">
                              {userFormImageFile ? `File: ${userFormImageFile.name}` : userFormImageUrl ? "Custom image URL specified" : "No image selected (will use random stock)"}
                            </p>
                            <p className="text-[9px] text-[#f4efe3]/40">Active Preview Thumbnail</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="bg-[#181310] p-5 -mx-6 -mb-6 border-t border-[#f4efe3]/10 flex justify-end gap-3 flex-shrink-0">
                  <button 
                    type="button"
                    onClick={() => setShowUserSubmitModal(false)}
                    disabled={isSavingUserForm}
                    className="px-5 py-2.5 bg-transparent hover:bg-[#f4efe3]/5 text-[#f4efe3] font-label font-bold text-xs rounded-lg transition-colors border border-[#f4efe3]/10 disabled:opacity-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isSavingUserForm}
                    className="px-6 py-2.5 bg-primary hover:bg-[#d6702e] text-on-primary font-label font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 shadow-[0_2px_12px_rgba(194,101,42,0.3)] disabled:opacity-50 cursor-pointer"
                  >
                    {isSavingUserForm ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Publishing to Gallery...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Publish Prompt & Image</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Static Footer */}
      <footer className="w-full mt-auto bg-surface-container border-t border-outline-variant/60 py-12 px-6 md:px-12">
        <div className="max-w-screen-2xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6 text-center md:text-left">
          <div>
            <span className="font-headline text-xl text-on-surface font-semibold tracking-tight">Sahara AI</span>
            <p className="font-body text-on-surface-variant text-sm mt-1">
              © 2026 Sahara AI Gallery. Built for sun-baked inspiration.
            </p>
          </div>
          
          <div className="flex flex-wrap justify-center gap-6 text-sm font-label text-on-surface-variant font-medium">
            <button onClick={() => triggerToast("Terms of service agreement...")} className="hover:text-primary transition-colors">Terms</button>
            <button onClick={() => triggerToast("Privacy policy agreement...")} className="hover:text-primary transition-colors">Privacy</button>
            <button onClick={() => triggerToast("Directing to Sahara API developer docs...")} className="hover:text-primary transition-colors">API Docs</button>
            <button onClick={() => triggerToast("Support portal. Contact: support@sahara.ai")} className="hover:text-primary transition-colors">Support</button>
          </div>
        </div>
      </footer>

    </div>
  );
}
