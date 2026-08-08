import { GoogleGenAI } from "@google/genai";
import { db, Incident, Release, Recommendation } from "../db/database.js";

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

export async function queryReleaseShieldCopilot(query: string, chatHistory: { sender: "user" | "bot"; text: string }[]): Promise<string> {
  const incidents = db.getIncidents();
  const releases = db.getReleases();
  const recommendations = db.getRecommendations();

  // Create highly structured context strings to feed Copilot
  const incidentsCtx = incidents.map(inc => 
    `- Incident [ID: ${inc.id}] at ${inc.service}: "${inc.title}". Severity: ${inc.severity}. Root Cause: ${inc.root_cause}. Mitigation: ${inc.mitigation}`
  ).join("\n");

  const releasesCtx = releases.map(rel => {
    const feedback = rel.agents_feedback;
    const feedbackSummary = feedback ? 
      `Architect Score: ${feedback.architect.complexity} (${feedback.architect.reason}), QA Confidence: ${feedback.quality.confidence} (${feedback.quality.reason}), Blast: ${feedback.blast.rating} (${feedback.blast.impact}), Memory incident warnings: ${feedback.memory.similar_count} (${feedback.memory.reason}), Governance verdict: ${feedback.governance.decision}` 
      : "No detailed agent telemetry logs present.";
    return `- Release [ID: ${rel.id}] Repo: ${rel.owner}/${rel.repo} PR #${rel.pr_number} Title: "${rel.title}". Description: "${rel.description}". Risk Score: ${rel.risk_score}%. Failure Probability: ${rel.failure_probability}%. Verdict/Decision: ${rel.decision}. Active recommendations counts: ${db.getRecommendations(rel.id).length}. Telemetry: ${feedbackSummary}`;
  }).join("\n");

  const recsCtx = recommendations.map(rec => 
    `- Recommendation [ID: ${rec.id}] for Release: ${rec.release_id}. Category: ${rec.category}. "${rec.title}" Priority: ${rec.priority}. Details: "${rec.message}"`
  ).join("\n");

  const formattedHistory = chatHistory.map(item => 
    `${item.sender === "user" ? "User" : "ReleaseShield Copilot"}: ${item.text}`
  ).join("\n");

  const systemInstructions = `You are ReleaseShield Copilot, an advanced AI Assistant powering the Release Governance Dashboard.
You help engineers and release managers investigate risk, understand release gates, compare active pull requests against historical production failure incidents, and locate recommended remediations.

Here is the entire current operational database (RAG Grounding):

---
PRODUCTION FAILURES & HISTORICAL INCIDENTS DATABASE:
${incidentsCtx || "No historical incidents seeded in database."}

---
ANALYZED PULL REQUESTS & RELEASES LEDGER:
${releasesCtx || "No releases analyzed yet."}

---
ACTIVE GATE RECOMMENDATIONS:
${recsCtx || "No active recommendations."}
---

Your goal is to answer developer and release manager queries accurately and objectively, referencing exact IDs in the database where appropriate (e.g. rel_001, inc_001, etc.).
Keep your explanations highly technical, friendly, human, and structured using clean Markdown.
Be proactive in proposing mitigation suggestions or explaining how the current risk is derived.

If the query is a simple text greet, respond politely and introduce yourself and what you can do (e.g., list risky deployments, explain db pool incidents, etc.).`;

  const prompt = `Chat History:\n${formattedHistory}\n\nUser Query: ${query}\n\nReleaseShield Copilot response:`;

  const ai = getAiClient();
  if (!ai) {
    // Elegant fallback response when API keys are not supplied (essential for local run testability)
    console.log("Gemini API key not found for copilot. Generating intelligent offline response.");
    return generateOfflineCopilotReply(query, incidents, releases, recommendations);
  }

  const candidateModels = ["gemini-3.6-flash", "gemini-3.1-flash-lite"];
  let attempts = candidateModels.length;
  let replyText = "";

  for (let i = 0; i < candidateModels.length; i++) {
    const targetModel = candidateModels[i];
    try {
      const response = await ai.models.generateContent({
        model: targetModel,
        contents: prompt,
        config: {
          systemInstruction: systemInstructions,
          temperature: 0.2,
        }
      });
      if (response && response.text) {
        replyText = response.text;
        break; // Success!
      }
    } catch (error: unknown) {
      const errObj = error as Error;
      console.warn(`[Copilot Attempt ${i + 1}/${attempts}] Gemini chat call (${targetModel}) failed with error: ${errObj.message || error}`);
      if (i === candidateModels.length - 1) {
        console.warn("All retry attempts exhausted for Gemini Copilot. Reverting to sandbox rules.");
        return generateOfflineCopilotReply(query, incidents, releases, recommendations);
      }
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }

  return replyText || "I was unable to compile a response from Copilot backend. Let me know if you want me to retry.";
}

// Generate high quality rule-based responses if Gemini is offline
function generateOfflineCopilotReply(query: string, incidents: Incident[], releases: Release[], recommendations: Recommendation[]): string {
  const normQuery = query.toLowerCase();

  if (normQuery.includes("hi") || normQuery.includes("hello") || normQuery.includes("who are you") || normQuery.includes("help")) {
    return `### Hello! I am your **ReleaseShield AI Copilot** (Running in Sandbox mode).

I can help you audit release pipelines, analyze risks, and research historical production failures. Since my live LLM pipeline is offline, here is a list of prompt targets you can query me on:
1. **"list releases"** - View all analyzed PRs and their current decision status.
2. **"risky deployments"** - Audit which release holds the highest danger score.
3. **"incidents search"** - View historical production incident details index.
4. **"database connections"** or **"pool config"** - Examine connections pool mitigation steps.
5. **"remediations"** - List active gate recommendations.

How can I help you safeguard your staging delivery today?`;
  }

  if (normQuery.includes("list releases") || normQuery.includes("show releases") || normQuery.includes("all releases")) {
    let rep = `### Current Analyzed Releases Ledger (${releases.length} records found)\n\n`;
    releases.forEach(rel => {
      rep += `* **PR #${rel.pr_number}**: *${rel.title}* inside repo \`${rel.owner}/${rel.repo}\`.\n`;
      rep += `  - **ID**: \`${rel.id}\`\n`;
      rep += `  - **Risk Score**: \`${rel.risk_score}%\` (ML Failure Probability: \`${rel.failure_probability}%\`)\n`;
      rep += `  - **Status verdict**: \`${rel.decision}\`\n\n`;
    });
    return rep;
  }

  if (normQuery.includes("risk") || normQuery.includes("risky") || normQuery.includes("worst") || normQuery.includes("danger")) {
    const riskiest = [...releases].sort((a, b) => b.risk_score - a.risk_score)[0];
    if (!riskiest) {
      return "There are no releases analyzed inside the database yet! Please run an audit on the Workspace page.";
    }
    return `### Risk Analysis Audit: Riskiest Deployment found

The riskiest deployment in our ledger is **\`${riskiest.id}\`** with a risk rating of **${riskiest.risk_score}%** (Status: \`${riskiest.decision}\`).

- **Target Repo**: \`${riskiest.owner}/${riskiest.repo} (PR #${riskiest.pr_number})\`
- **Focus Topic**: *${riskiest.title}*
- **Primary Failure Risk**: Low code coverage of **${riskiest.coverage}%** paired with **${riskiest.failed_tests}** failing unit test chambers.

#### Recommendations Action Plan:
${db.getRecommendations(riskiest.id).map(r => `1. **${r.title}** (${r.priority} priority): ${r.message}`).join("\n") || "- No recommendations active."}
`;
  }

  if (normQuery.includes("incident") || normQuery.includes("failure") || normQuery.includes("reproduce") || normQuery.includes("inc_")) {
    let rep = `### Historical Outage Incidents DB (${incidents.length} records matches)\n\n`;
    incidents.forEach(inc => {
      rep += `#### [${inc.id}] : ${inc.title}\n`;
      rep += `- **Affected service**: \`${inc.service}\` (Severity: \`${inc.severity}\`)\n`;
      rep += `- **Root cause**: *${inc.root_cause}*\n`;
      rep += `- **Mitigation**: \`${inc.mitigation}\`\n\n`;
    });
    return rep;
  }

  if (normQuery.includes("pool") || normQuery.includes("database") || normQuery.includes("connection") || normQuery.includes("postgres")) {
    const dbInc = incidents.find(i => i.id === "inc_001") || incidents[0];
    return `### Connection Pool Outage Investigation

In relation to connection pools, we have documented incident **\`${dbInc.id}\`**: **"${dbInc.title}"**.

- **Incident Severity**: \`${dbInc.severity}\`
- **Root Cause**: ${dbInc.root_cause}
- **Mitigation Check**: ${dbInc.mitigation}

#### Guard Rails for PRs:
When designing pool settings, ReleaseShield enforces:
1. Limiting maximum pool size threshold strictly based on DB performance envelopes.
2. Mandating connection acquisition timeouts (e.g., 5000ms max query pool block length).
3. Throwing explicit, readable errors and performing circuit-breakers fallback.`;
  }

  if (normQuery.includes("remediation") || normQuery.includes("recommendation") || normQuery.includes("remediations")) {
    let rep = "### Active Gate Remediation Rules\n\n";
    if (recommendations.length === 0) {
      return "All systems optimal. No recommendations logged.";
    }
    recommendations.forEach(rec => {
      rep += `- **[${rec.priority}]** *${rec.title}* inside Release \`${rec.release_id}\`: ${rec.message}\n`;
    });
    return rep;
  }

  return `### ReleaseShield Copilot Sandbox Response

I parsed your query: *"${query}"*.

To help you get the best outcomes, I suggest inspecting:
- **Deployments / Releases**: Try analyzing a Pull Request using the "Workspace" tab controller on the left.
- **Incident correlations**: Try searching our seeded production incidents library inside the "Incidents DB" tab search bar.
- **Waivers / Manual overrides**: Use the manual waiver sign-off forms on your reports.

If you would like to test this Copilot with real AI intelligence, simply add your **\`GEMINI_API_KEY\`** inside the settings secret panel!`;
}
