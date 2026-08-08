import { GoogleGenAI, Type } from "@google/genai";
import { findSimilarIncidents } from "../services/embedding.js";
import { predictFailureProbability } from "../ml/predict.js";
import { Release } from "../db/database.js";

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

export interface MultiAgentOutput {
  architect: {
    complexity: number;
    reason: string;
  };
  quality: {
    confidence: number;
    reason: string;
  };
  blast: {
    rating: "HIGH" | "MEDIUM" | "LOW";
    impact: string;
  };
  memory: {
    similar_count: number;
    reason: string;
  };
  governance: {
    decision: "APPROVE" | "REVIEW" | "BLOCK";
    explanation: string;
  };
}

// Offline high-fidelity generator in case API client isn't configured
function getOfflineFallbacks(releaseInput: Partial<Release>, similarCount: number, mlProb: number): MultiAgentOutput {
  const codeWeight = Math.min(100, Math.round(((releaseInput.pr_size || 0) / 1000) * 50 + ((releaseInput.files_changed || 0) / 30) * 50));
  const testCover = releaseInput.coverage ?? 80;
  const failed = releaseInput.failed_tests ?? 0;
  
  // Decide rating
  const isCritical = releaseInput.critical_service ?? false;
  const blastRating = isCritical ? "HIGH" : (codeWeight > 45 ? "MEDIUM" : "LOW");
  
  // Decision
  let decision: "APPROVE" | "REVIEW" | "BLOCK" = "APPROVE";
  let explanation = "";

  if (failed > 0 || mlProb > 75) {
    decision = "BLOCK";
    explanation = `Automated gate blocked deployment of PR #${releaseInput.pr_number} because there are active failing test suites or high ML failure risk vectors.`;
  } else if (codeWeight > 60 || mlProb > 45 || isCritical || testCover < 65) {
    decision = "REVIEW";
    explanation = `Deployment assigned to Manual Review due to elevated architectural complexity (${codeWeight}%) or microservice critical tier classification.`;
  } else {
    explanation = `All safety checks green. Deployment to normal production channels approved automatically.`;
  }

  return {
    architect: {
      complexity: codeWeight,
      reason: `Offline Evaluator: Determined complexity weight of ${codeWeight}% based on files touched (${releaseInput.files_changed}) and lines of code (${releaseInput.pr_size}).`
    },
    quality: {
      confidence: Math.round(testCover - failed * 12),
      reason: `Offline Evaluator: Test suite reports ${testCover}% test coverage with ${failed} active failures.`
    },
    blast: {
      rating: blastRating,
      impact: `Offline Evaluator: Modifying service target pool. Outflow impact localized to subnets with risk tier labeled ${blastRating}.`
    },
    memory: {
      similar_count: similarCount,
      reason: `Offline Evaluator: Semantic scan resolved ${similarCount} matching index incidents within critical clusters.`
    },
    governance: {
      decision,
      explanation
    }
  };
}

export async function orchestrateReleaseShieldFlow(release: Partial<Release>): Promise<MultiAgentOutput> {
  const pr_title = release.title || "Untitled Pull Request";
  const pr_desc = release.description || "No description provided.";
  const files_changed = release.files_changed || 1;
  const pr_size = release.pr_size || 10;
  const coverage = release.coverage || 100;
  const failed_tests = release.failed_tests || 0;
  const critical_service = release.critical_service || false;

  // 1. Fetch related incidents to pass to the Incident Memory agent context
  const targetSearchStr = `${pr_title} ${pr_desc}`;
  const similarIncidents = await findSimilarIncidents(targetSearchStr, 3);
  const matchedListStr = similarIncidents
    .filter(res => res.score > 0.25)
    .map(res => `[Incident ${res.incident.id} (Similarity: ${Math.round(res.score * 100)}%)]: Title: ${res.incident.title}. Root Cause: ${res.incident.root_cause}. Mitigation: ${res.incident.mitigation}`)
    .join("\n\n");

  const similar_count = similarIncidents.filter(res => res.score > 0.4).length;

  // 2. Fetch ML probability prediction
  const mlResult = predictFailureProbability({
    files_changed,
    pr_size,
    coverage,
    failed_tests,
    critical_service,
  });

  const ai = getAiClient();
  if (!ai) {
    console.log("Gemini API key not found in environment, running offline rule fallbacks.");
    return getOfflineFallbacks(release, similar_count, mlResult.failure_probability);
  }

  // Define structured schema for response
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      architect: {
        type: Type.OBJECT,
        properties: {
          complexity: { type: Type.INTEGER, description: "Calculated code complexity rating from 0 (very clean/simple) to 100 (extreme file count and messy blocks)" },
          reason: { type: Type.STRING, description: "Detailed structural breakdown explanation of the changes" }
        },
        required: ["complexity", "reason"]
      },
      quality: {
        type: Type.OBJECT,
        properties: {
          confidence: { type: Type.INTEGER, description: "Confidence score from 0 to 100 based on code coverage and passing/failing status" },
          reason: { type: Type.STRING, description: "Analytical QA review assessment" }
        },
        required: ["confidence", "reason"]
      },
      blast: {
        type: Type.OBJECT,
        properties: {
          rating: { type: Type.STRING, description: "Must be exactly one of: HIGH, MEDIUM, LOW" },
          impact: { type: Type.STRING, description: "Detailed dependency assessment stating downstream nodes and microservices impacted" }
        },
        required: ["rating", "impact"]
      },
      memory: {
        type: Type.OBJECT,
        properties: {
          similar_count: { type: Type.INTEGER, description: "Number of highly matching historical incidents found" },
          reason: { type: Type.STRING, description: "Contextual correlation study regarding past failures matching file pathways or patterns in this PR" }
        },
        required: ["similar_count", "reason"]
      },
      governance: {
        type: Type.OBJECT,
        properties: {
          decision: { type: Type.STRING, description: "Final release verdict. Must be exactly: APPROVE, REVIEW, BLOCK" },
          explanation: { type: Type.STRING, description: "A highly-professional, objective executive summary synthesizing why this decision was reached and recommendations" }
        },
        required: ["decision", "explanation"]
      }
    },
    required: ["architect", "quality", "blast", "memory", "governance"]
  };

  const systemPrompt = `You are the master coordinator of ReleaseShield AI, a production-grade multi-agent release governance platform for the "Deploy or Die" Hackathon (HowToAlgo x GDG on Campus KIIT).
Collaborate with 5 specialist reasoning personas:
1. Release Architect Agent: Rates code changes and architecture.
2. Quality Guardian Agent: Audits test code coverage and failed test configurations.
3. Blast Radius Agent: Maps network dependencies and downstreams.
4. Incident Memory Agent: Correlates past incident warnings with current changes.
5. Governance Agent: Collects outcomes and declares the decisive release status: APPROVE, REVIEW, or BLOCK.

Analyze the PR metadata completely, along with semantic similarity checks and machine learning indicators.
Fill in each agent block with exact reasoning. Keep the tone human-friendly, technical, and objective. Ensure your output perfectly matches the expected JSON Schema constraint.`;

  const prInputLog = `
PULL REQUEST DETAIL:
Repo: ${release.owner}/${release.repo} (PR #${release.pr_number})
Title: ${pr_title}
Description: ${pr_desc}
Files Modified: ${files_changed} files
Lines of Code (Core size): ${pr_size} lines
Coverage State: ${coverage}% code coverage
Failing Unit Tests count: ${failed_tests}
Target system classification: ${critical_service ? "CRITICAL TIER-1 SERVICE" : "STANDARD REGULAR POOL"}

SIMILAR HISTORIC FAILURES FOUND:
${matchedListStr || "No matches in historical incident database below threshold."}

ML PREDICTION METRICS:
Failure Prediction Rate: ${mlResult.failure_probability}% risk probability score.
Factors detected: ${mlResult.factors.join(", ")}
  `;

  const candidateModels = ["gemini-3.6-flash", "gemini-3.1-flash-lite"];
  let attempts = candidateModels.length;
  let responseText = "";

  for (let i = 0; i < candidateModels.length; i++) {
    const targetModel = candidateModels[i];
    try {
      const response = await ai.models.generateContent({
        model: targetModel,
        contents: prInputLog,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: "application/json",
          responseSchema: responseSchema,
          temperature: 0.1,
        }
      });
      if (response && response.text) {
        responseText = response.text;
        break; // Successfully got response
      }
    } catch (error: unknown) {
      const errObj = error as Error;
      console.warn(`[Orchestration Attempt ${i + 1}/${attempts}] Gemini live model (${targetModel}) call failed with error: ${errObj.message || error}`);
      if (i === candidateModels.length - 1) {
        console.warn("All candidate models exhausted for Gemini orchestration. Safely reverting to backup design engine.");
        return getOfflineFallbacks(release, similar_count, mlResult.failure_probability);
      }
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }

  try {
    const parsedData: MultiAgentOutput = JSON.parse(responseText.trim());
    return parsedData;
  } catch (error) {
    console.warn("Failed to parse Gemini generated agent outputs. Safely fallback to simulation metrics:", error);
    return getOfflineFallbacks(release, similar_count, mlResult.failure_probability);
  }
}
