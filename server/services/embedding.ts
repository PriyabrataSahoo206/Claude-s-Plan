import { GoogleGenAI } from "@google/genai";
import { db, Incident } from "../db/database.js";

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Fallback Cosine text score based on token overlap / similarity
function calculateOfflineScore(text1: string, text2: string): number {
  const clean = (t: string) => t.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/);
  const w1 = new Set(clean(text1));
  const w2 = new Set(clean(text2));
  
  if (w1.size === 0 || w2.size === 0) return 0;
  
  // Intersection size
  const intersection = new Set([...w1].filter(x => w2.has(x)));
  // Cosine overlap approximate
  return intersection.size / Math.sqrt(w1.size * w2.size);
}

// Compute exact cosine similarity of 2 vectors
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length || vecA.length === 0) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function getEmbedding(text: string): Promise<number[] | null> {
  const ai = getAiClient();
  if (!ai) {
    return null;
  }
  const modelsToTry = ["gemini-embedding-2-preview", "text-embedding-004"];
  for (const model of modelsToTry) {
    try {
      const response = await ai.models.embedContent({
        model,
        contents: text,
      });
      // @ts-ignore
      const embedding = response.embedding?.values;
      if (embedding && Array.isArray(embedding)) {
        return embedding;
      }
    } catch {
      // Silently try next model or fallback to offline cosine similarity
    }
  }
  return null;
}

export interface SimilarityResult {
  incident: Incident;
  score: number;
}

export async function findSimilarIncidents(queryText: string, limit = 5): Promise<SimilarityResult[]> {
  const queryEmbed = await getEmbedding(queryText);
  const incidents = db.getIncidents();
  const results: SimilarityResult[] = [];

  for (const incident of incidents) {
    const targetText = `${incident.title} ${incident.summary} ${incident.service}`;
    let score = 0;

    if (queryEmbed) {
      // Calculate or fetch incident embedding
      let incEmbed = incident.embedding;
      if (!incEmbed) {
        incEmbed = await getEmbedding(targetText) || undefined;
        if (incEmbed) {
          incident.embedding = incEmbed;
        }
      }
      
      if (incEmbed) {
        score = cosineSimilarity(queryEmbed, incEmbed);
      } else {
        score = calculateOfflineScore(queryText, targetText);
      }
    } else {
      score = calculateOfflineScore(queryText, targetText);
    }

    results.push({ incident, score });
  }

  // Sort by score descending and return limit
  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}
