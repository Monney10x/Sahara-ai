import { createClient } from "@supabase/supabase-js";
import { Prompt } from "../types";

const env = (import.meta as any).env || {};
export const supabaseUrl = env.VITE_SUPABASE_URL || "";
export const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured = 
  typeof supabaseUrl === "string" && 
  supabaseUrl.trim() !== "" && 
  (supabaseUrl.startsWith("https://") || supabaseUrl.startsWith("http://")) &&
  !supabaseUrl.includes("MY_SUPABASE_URL") &&
  !supabaseUrl.includes("YOUR_SUPABASE_URL") &&
  typeof supabaseAnonKey === "string" && 
  supabaseAnonKey.trim() !== "" &&
  supabaseAnonKey !== "YOUR_SUPABASE_ANON_KEY";

// Lazily initialize Supabase to avoid crashing if keys are missing or invalid
let supabaseInstance: any = null;

export function getSupabase() {
  if (!isSupabaseConfigured) {
    return null;
  }
  
  if (!supabaseInstance) {
    try {
      console.log("[Supabase Initialization] Target Project URL:", supabaseUrl);
      supabaseInstance = createClient(supabaseUrl, supabaseAnonKey);
    } catch (err) {
      console.error("Supabase initialization failed with invalid config:", err);
      supabaseInstance = null;
    }
  }
  
  return supabaseInstance;
}

export function isSupabaseActive(): boolean {
  return isSupabaseConfigured && getSupabase() !== null;
}

// Approved admin emails - only these emails can log in as admins.
// By default we approve only the user's email (website owner): cryptoyas412@gmail.com
export const APPROVED_ADMIN_EMAILS = [
  "cryptoyas412@gmail.com"
];

export function isApprovedAdmin(email: string | undefined): boolean {
  if (!email) return false;
  return APPROVED_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

// --- Production Database Mapping Helpers ---

export function mapDbRowToPrompt(row: any): Prompt {
  // Gracefully handle both old and new schema columns:
  const views = Number(row.views_count !== undefined ? row.views_count : (row.views !== undefined ? row.views : 0));
  const copiedCount = Number(row.copy_count !== undefined ? row.copy_count : (row.copied_count !== undefined ? row.copied_count : 0));
  
  let isLive = true;
  if (row.status !== undefined) {
    isLive = (row.status === "active" || row.status === "live" || row.status === true);
  } else if (row.is_live !== undefined) {
    isLive = !!row.is_live;
  }

  return {
    id: row.id,
    title: row.title || "",
    promptText: row.prompt_text || "",
    negativePrompt: row.negative_prompt || "",
    category: row.category || "",
    model: row.model || "",
    dimensions: row.dimensions || "",
    sampler: row.sampler || "",
    steps: Number(row.steps) || 40,
    imageUrl: row.image_url || "",
    views: views,
    likes: Number(row.likes) || 0,
    copiedCount: copiedCount,
    isLive: isLive,
    tags: Array.isArray(row.tags) ? row.tags : [],
    author: row.author || "",
    createdAt: row.created_at || new Date().toISOString()
  };
}

export function mapPromptToDbRow(prompt: Prompt): any {
  return {
    id: prompt.id,
    title: prompt.title,
    prompt_text: prompt.promptText,
    negative_prompt: prompt.negativePrompt || "",
    category: prompt.category,
    model: prompt.model,
    dimensions: prompt.dimensions,
    sampler: prompt.sampler,
    steps: prompt.steps,
    image_url: prompt.imageUrl,
    // Store in both old and new columns to support table migrations smoothly:
    views: prompt.views,
    views_count: prompt.views,
    likes: prompt.likes,
    copied_count: prompt.copiedCount,
    copy_count: prompt.copiedCount,
    is_live: prompt.isLive,
    status: prompt.isLive ? "active" : "draft",
    tags: prompt.tags,
    author: prompt.author,
    created_at: prompt.createdAt
  };
}

// --- Database Operations ---

export async function fetchPromptsFromSupabase(): Promise<{ data: Prompt[] | null; error: any }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: "Supabase client not active" };
  
  try {
    console.log(`[Supabase Connection Debug] Fetching from URL: "${supabaseUrl}"`);
    const { data, error } = await supabase
      .from("prompts")
      .select("*")
      .order("created_at", { ascending: false });
      
    if (error) {
      console.error("[Supabase Connection Debug] Error querying 'prompts' table:", error);
      return { data: null, error };
    }
    
    if (data && data.length > 0) {
      console.log("[Supabase Connection Debug] Successfully retrieved rows. Row count:", data.length);
      console.log("[Supabase Connection Debug] First row schema columns:", Object.keys(data[0]));
    } else {
      console.log("[Supabase Connection Debug] Successfully queried prompts. Table is empty (0 rows).");
    }
    
    return { data: (data || []).map(mapDbRowToPrompt), error: null };
  } catch (err: any) {
    console.error("[Supabase Connection Debug] Caught exception during fetch:", err);
    return { data: null, error: err };
  }
}

export async function upsertPromptToSupabase(prompt: Prompt): Promise<{ error: any }> {
  const supabase = getSupabase();
  if (!supabase) return { error: "Supabase client not active" };
  
  try {
    const dbRow = mapPromptToDbRow(prompt);
    const { error } = await supabase
      .from("prompts")
      .upsert(dbRow, { onConflict: "id" });
      
    return { error };
  } catch (err: any) {
    return { error: err };
  }
}

export async function deletePromptFromSupabase(id: string): Promise<{ error: any }> {
  const supabase = getSupabase();
  if (!supabase) return { error: "Supabase client not active" };
  
  try {
    const { error } = await supabase
      .from("prompts")
      .delete()
      .eq("id", id);
      
    return { error };
  } catch (err: any) {
    return { error: err };
  }
}

export async function incrementViewsInSupabase(id: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  try {
    const { data, error } = await supabase.from("prompts").select("views, views_count").eq("id", id).single();
    if (!error && data) {
      const updateData: any = {};
      if (data.views !== undefined) updateData.views = (data.views || 0) + 1;
      if (data.views_count !== undefined) updateData.views_count = (data.views_count || 0) + 1;
      
      if (Object.keys(updateData).length === 0) {
        updateData.views = 1;
        updateData.views_count = 1;
      }
      await supabase.from("prompts").update(updateData).eq("id", id);
    }
  } catch (err) {
    console.error("Increment views error:", err);
  }
}

export async function incrementLikesInSupabase(id: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  try {
    const { data, error } = await supabase.from("prompts").select("likes").eq("id", id).single();
    if (!error && data) {
      await supabase.from("prompts").update({ likes: (data.likes || 0) + 1 }).eq("id", id);
    }
  } catch (err) {
    console.error("Increment likes error:", err);
  }
}

export async function incrementCopiesInSupabase(id: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  try {
    const { data, error } = await supabase.from("prompts").select("copied_count, copy_count").eq("id", id).single();
    if (!error && data) {
      const updateData: any = {};
      if (data.copied_count !== undefined) updateData.copied_count = (data.copied_count || 0) + 1;
      if (data.copy_count !== undefined) updateData.copy_count = (data.copy_count || 0) + 1;
      
      if (Object.keys(updateData).length === 0) {
        updateData.copied_count = 1;
        updateData.copy_count = 1;
      }
      await supabase.from("prompts").update(updateData).eq("id", id);
    }
  } catch (err) {
    console.error("Increment copies error:", err);
  }
}

// Seed helper
export async function seedInitialPromptsToSupabase(prompts: Prompt[]): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  
  try {
    const rows = prompts.map(mapPromptToDbRow);
    const { error } = await supabase
      .from("prompts")
      .upsert(rows, { onConflict: "id" });
      
    if (error) {
      console.warn("Seeding initial prompts failed:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Seeding error:", err);
    return false;
  }
}

// Storage upload helper
export async function uploadImageToSupabaseStorage(file: File): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  
  try {
    // Ensure bucket is available or try to create/upload
    const fileExt = file.name.split('.').pop() || 'jpg';
    const fileName = `prompt-${Date.now()}-${Math.floor(Math.random() * 1000)}.${fileExt}`;
    const filePath = `reference_images/${fileName}`;
    
    const { data, error } = await supabase.storage
      .from("sahara-prompts")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: true
      });
      
    if (error) {
      console.warn("Supabase Storage bucket upload failed (bucket 'sahara-prompts' might need creation):", error.message);
      return null;
    }
    
    const { data: { publicUrl } } = supabase.storage
      .from("sahara-prompts")
      .getPublicUrl(filePath);
      
    return publicUrl;
  } catch (err) {
    console.error("Storage upload error:", err);
    return null;
  }
}
