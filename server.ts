import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8080;

app.use(express.json());

// Lazy-initialized Gemini Client to prevent crashes on startup if key is missing
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required to generate prompts. Please configure it in your Secrets panel.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Prompt expansion endpoint using gemini-3.5-flash
app.post("/api/generate-prompt", async (req, res) => {
  try {
    const { userPrompt } = req.body;
    if (!userPrompt || typeof userPrompt !== "string" || userPrompt.trim() === "") {
      res.status(400).json({ error: "userPrompt is required and must be a valid string" });
      return;
    }

    const ai = getGeminiClient();

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "Elegant title of the artwork" },
        promptText: { type: Type.STRING, description: "Highly detailed art prompt in the Sahara AI aesthetic: warm tones, beautiful lighting like golden hour or soft window light, warm textures like terracotta, rammed earth, linen, sienna, sandstone, minimalist and curated composition." },
        negativePrompt: { type: Type.STRING, description: "Detailed negative prompt specifying elements to exclude (e.g. cold tones, modern busy structures, clutter, noise)." },
        category: { type: Type.STRING, description: "Must be exactly one of: Realistic Portrait, Cinematic, Photography, 3D Character, Anime, Logo Design, Wallpaper" },
        tags: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "List of 3-4 simple descriptive words or tags for the piece (e.g., Minimalist, Golden Hour, Sandstone, Linen)"
        },
        model: { type: Type.STRING, description: "Must be exactly 'Sahara V2.1'" },
        sampler: { type: Type.STRING, description: "Must be exactly 'DPM++ 2M Karras'" },
        steps: { type: Type.INTEGER, description: "Must be 40" },
        dimensions: { type: Type.STRING, description: "Must be exactly '1920x1080' or '1024x1024'" }
      },
      required: ["title", "promptText", "negativePrompt", "category", "tags", "model", "sampler", "steps", "dimensions"]
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Expand this user request into a pristine, high-quality art prompt following the Sahara aesthetic: "${userPrompt}"`,
      config: {
        systemInstruction: "You are a prompt engineering expert for Sahara AI, a luxurious, warm-minimalism art gallery. You take user ideas and expand them into stunning, high-contrast, editorial-quality AI art prompts centered around warm earthy tones, sienna accents, natural window/sunset lighting, linen textures, and spacious minimalist layouts. Always respond in valid JSON matching the requested schema.",
        responseMimeType: "application/json",
        responseSchema: responseSchema
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No text content returned from Gemini API");
    }

    // Parse the JSON response
    const expandedData = JSON.parse(text);
    res.json(expandedData);
  } catch (error: any) {
    console.error("Error generating prompt via Gemini:", error);
    res.status(500).json({
      error: error.message || "Failed to generate prompt. Please check your Gemini API key configuration."
    });
  }
});

// Configure Vite middleware or static files depending on environment
async function initServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          host: "localhost",
          port: PORT,
          protocol: "ws",
        },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

initServer().catch((err) => {
  console.error("Failed to initialize server:", err);
});
