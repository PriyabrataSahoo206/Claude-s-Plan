import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { db, Release, Recommendation } from "./server/db/database.js";
import { predictFailureProbability } from "./server/ml/predict.js";
import { orchestrateReleaseShieldFlow, MultiAgentOutput } from "./server/agents/multiAgent.js";
import { findSimilarIncidents } from "./server/services/embedding.js";
import { queryReleaseShieldCopilot } from "./server/services/copilot.js";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 1. GET /api/health
  app.get("/api/health", (req: Request, res: Response) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      service: "ReleaseShield AI Governance Engine",
    });
  });

  // 2. GET /api/incidents
  app.get("/api/incidents", (req: Request, res: Response) => {
    try {
      const incidents = db.getIncidents();
      res.json(incidents);
    } catch (e: unknown) {
      res.status(500).json({ error: (e as Error).message });
    }
  });

  // 3. GET /api/releases
  app.get("/api/releases", (req: Request, res: Response) => {
    try {
      const releases = db.getReleases();
      res.json(releases);
    } catch (e: unknown) {
      res.status(500).json({ error: (e as Error).message });
    }
  });

  // POST /api/admin/reset-db - Reset/Clean local database
  app.post("/api/admin/reset-db", (req: Request, res: Response) => {
    try {
      db.resetDatabase();
      res.json({ status: "ok", message: "Database reset to baseline state successfully." });
    } catch (e: unknown) {
      res.status(500).json({ error: (e as Error).message });
    }
  });

  // 4. GET /api/report/:id
  app.get("/api/report/:id", (req: Request, res: Response) => {
    try {
      const releaseId = req.params.id;
      const releases = db.getReleases();
      const release = releases.find((r) => r.id === releaseId);
      
      if (!release) {
        return res.status(404).json({ error: "Release report not found" });
      }

      const recommendations = db.getRecommendations(releaseId);
      res.json({
        release,
        recommendations,
      });
    } catch (e: unknown) {
      res.status(500).json({ error: (e as Error).message });
    }
  });

  // 5. POST /api/analyze-pr
  app.post("/api/analyze-pr", async (req: Request, res: Response) => {
    try {
      const {
        owner,
        repo,
        pr_number,
        // Optional simulation values from GUI playground of ReleaseShield
        title,
        description,
        files_changed,
        pr_size,
        coverage,
        failed_tests,
        critical_service,
      } = req.body;

      if (!owner || !repo || !pr_number) {
        return res.status(400).json({ error: "Missing required parameters: owner, repo, pr_number are mandatory." });
      }

      // Default fallback mock pull request attributes if simulation parameters aren't supplied
      const finalTitle = title || `Feature deployment standard patch PR #${pr_number}`;
      const finalDesc = description || `Standard automated deployment analysis request for ${owner}/${repo} core modules.`;
      const finalFilesChanged = files_changed !== undefined ? Number(files_changed) : 5;
      const finalPrSize = pr_size !== undefined ? Number(pr_size) : 150;
      const finalCoverage = coverage !== undefined ? Number(coverage) : 82;
      const finalFailedTests = failed_tests !== undefined ? Number(failed_tests) : 0;
      const finalCriticalService = critical_service !== undefined ? !!critical_service : false;

      const releaseInput: Partial<Release> = {
        owner,
        repo,
        pr_number: Number(pr_number),
        title: finalTitle,
        description: finalDesc,
        files_changed: finalFilesChanged,
        pr_size: finalPrSize,
        coverage: finalCoverage,
        failed_tests: finalFailedTests,
        critical_service: finalCriticalService,
      };

      // A. Run ML Failure Prediction
      const mlResult = predictFailureProbability({
        files_changed: finalFilesChanged,
        pr_size: finalPrSize,
        coverage: finalCoverage,
        failed_tests: finalFailedTests,
        critical_service: finalCriticalService,
      });

      // B. Retrieve Incident Similarity Study
      const searchStr = `${finalTitle} ${finalDesc}`;
      const similarResults = await findSimilarIncidents(searchStr, 3);
      const primarySimilarityScore = similarResults.length > 0 ? similarResults[0].score : 0;

      // C. Trigger Multi-Agent AI Reasoning Flow
      const agentsFeedback: MultiAgentOutput = await orchestrateReleaseShieldFlow(releaseInput);

      // D. Compute ReleaseShield Master Governance Risk Score Formula
      // Risk = 30% PR Risk (Complexity) + 20% Quality + 20% Blast Radius + 15% Incident Similarity + 15% ML Failure
      
      const prRisk = Math.min(100, Math.max(10, agentsFeedback.architect.complexity));
      
      // Quality score maps low coverage or failing tests
      const qualityRisk = Math.min(100, Math.max(0, (100 - finalCoverage) + (finalFailedTests > 0 ? 50 : 0)));
      
      // Blast radius mapping
      const blastRiskMap = { HIGH: 100, MEDIUM: 55, LOW: 15 };
      const blastRisk = blastRiskMap[agentsFeedback.blast.rating] || 15;

      // Incident similarity weight
      const incidentSimilarityRisk = Math.round(primarySimilarityScore * 100);

      // ML probability score
      const mlFailureRisk = mlResult.failure_probability;

      // Core Risk Calculation
      const computedRiskScore = Math.round(
        0.3 * prRisk +
        0.2 * qualityRisk +
        0.2 * blastRisk +
        0.15 * incidentSimilarityRisk +
        0.15 * mlFailureRisk
      );

      // Bound Risk Score accurately
      const finalRiskScore = Math.min(100, Math.max(5, computedRiskScore));

      // Resolve final decision state
      let masterDecision: "APPROVE" | "REVIEW" | "BLOCK" = agentsFeedback.governance.decision;
      if (finalFailedTests > 0 || finalRiskScore >= 75) {
        masterDecision = "BLOCK";
      } else if (finalRiskScore >= 45 && masterDecision === "APPROVE") {
        masterDecision = "REVIEW";
      }

      // E. Create actual release report record
      const releaseId = `rel_${Date.now()}`;
      const newRelease: Release = {
        id: releaseId,
        owner,
        repo,
        pr_number: Number(pr_number),
        title: finalTitle,
        description: finalDesc,
        files_changed: finalFilesChanged,
        pr_size: finalPrSize,
        coverage: finalCoverage,
        failed_tests: finalFailedTests,
        critical_service: finalCriticalService,
        risk_score: finalRiskScore,
        failure_probability: mlResult.failure_probability,
        decision: masterDecision,
        created_at: new Date().toISOString(),
        agents_feedback: {
          architect: {
            complexity: agentsFeedback.architect.complexity,
            reason: agentsFeedback.architect.reason,
          },
          quality: {
            confidence: agentsFeedback.quality.confidence,
            reason: agentsFeedback.quality.reason,
          },
          blast: {
            rating: agentsFeedback.blast.rating,
            impact: agentsFeedback.blast.impact,
          },
          memory: {
            similar_count: agentsFeedback.memory.similar_count,
            reason: agentsFeedback.memory.reason,
          },
          governance: {
            decision: masterDecision,
            explanation: agentsFeedback.governance.explanation,
          },
        },
      };

      db.addRelease(newRelease);

      // F. Generate context recommendations based on risk metrics
      const newRecs: Recommendation[] = [];
      
      if (finalFailedTests > 0) {
        newRecs.push({
          id: `rec_${Date.now()}_1`,
          release_id: releaseId,
          category: "TESTING",
          title: "Critical Regression: Failing Test Chambers",
          message: `The release contains ${finalFailedTests} currently failing unit tests. You must repair these suites immediately preceding final delivery.`,
          priority: "HIGH",
        });
      }

      if (finalCoverage < 65) {
        newRecs.push({
          id: `rec_${Date.now()}_2`,
          release_id: releaseId,
          category: "RISK_MITIGATION",
          title: "Insufficient Test Coverage",
          message: `Your code coverage of ${finalCoverage}% violates structural threshold regulations. Expand Mock coverage metrics beyond 80% to hedge edge failures.`,
          priority: "HIGH",
        });
      }

      if (finalCriticalService) {
        newRecs.push({
          id: `rec_${Date.now()}_3`,
          release_id: releaseId,
          category: "INFRASTRUCTURE",
          title: "Initiate Canary Group Isolation Route",
          message: `Since target service modifies a core level-1 checkout module, route release through a phased 5% traffic canary group over a 2-hour window.`,
          priority: "HIGH",
        });
      } else if (finalRiskScore > 40) {
        newRecs.push({
          id: `rec_${Date.now()}_4`,
          release_id: releaseId,
          category: "INFRASTRUCTURE",
          title: "Staged Ring 1 Delivery",
          message: "Deploy changes to staging rings and run end-to-end automated sanity smoke monitors before lifting restriction levels.",
          priority: "MEDIUM",
        });
      }

      if (primarySimilarityScore > 0.45) {
        newRecs.push({
          id: `rec_${Date.now()}_5`,
          release_id: releaseId,
          category: "GOVERNANCE",
          title: "Incident Lock-Step Correlation Review",
          message: `High similarity overlap resolved with incident inc_001. Cross-reference postgres environment variables to double-check timeout limits.`,
          priority: "MEDIUM",
        });
      }

      if (newRecs.length === 0) {
        newRecs.push({
          id: `rec_${Date.now()}_6`,
          release_id: releaseId,
          category: "GOVERNANCE",
          title: "Normal Release Flow Approved",
          message: "Deployment represents a low impact change. Direct delivery via normal CI/CD pathways allowed, alongside standard production charts logging.",
          priority: "LOW",
        });
      }

      db.addRecommendations(newRecs);

      res.status(201).json({
        release: newRelease,
        recommendations: newRecs,
      });
    } catch (e: unknown) {
      const err = e as Error;
      console.error("Failed to run full analysis flow:", err);
      res.status(500).json({ error: err.message || "Unknown analysis processing error." });
    }
  });

  // 6. POST /api/governance
  app.post("/api/governance", (req: Request, res: Response) => {
    try {
      const { release_id, decision, comment, reviewer } = req.body;
      if (!release_id || !decision) {
        return res.status(400).json({ error: "Missing required parameters: release_id and decision" });
      }

      const releases = db.getReleases();
      const release = releases.find((r) => r.id === release_id);
      if (!release) {
        return res.status(404).json({ error: "Release not found from DB storage." });
      }

      // Update decision
      release.decision = decision;
      if (release.agents_feedback) {
        release.agents_feedback.governance = {
          decision: decision,
          explanation: `Decision overriden manually by ${reviewer || "Administrator"} to: ${decision}. Reviewer Commment: "${comment || "No comment added."}"`,
        };
      }

      db.updateRelease(release);

      // Create recommendation for bypass log
      const logRec: Recommendation = {
        id: `rec_${Date.now()}_override`,
        release_id: release.id,
        category: "GOVERNANCE",
        title: "Manual Governance Policy Override Actioned",
        message: `Deployment state manually updated to ${decision} by ${reviewer || "Administrator"}. Justification: "${comment || "No comment."}"`,
        priority: "HIGH",
      };
      db.addRecommendations([logRec]);

      res.json({
        status: "success",
        release,
        override_log: logRec,
      });
    } catch (e: unknown) {
      res.status(500).json({ error: (e as Error).message });
    }
  });

  // 6.5 POST /api/copilot
  app.post("/api/copilot", async (req: Request, res: Response) => {
    try {
      const { query, history } = req.body;
      if (!query) {
        return res.status(400).json({ error: "Missing 'query' string parameter in request body" });
      }
      const chatHistory = history || [];
      const reply = await queryReleaseShieldCopilot(query, chatHistory);
      res.json({ response: reply });
    } catch (e: unknown) {
      const err = e as Error;
      console.error("Copilot request error:", err);
      res.status(500).json({ error: err.message || "Unknown error processing Copilot request." });
    }
  });

  // 6.6 REAL GITHUB ACCOUNT & REPOSITORY INTEGRATION ENDPOINTS
  app.get("/api/auth/github/url", (req: Request, res: Response) => {
    const clientId = process.env.GITHUB_CLIENT_ID;
    const proto = req.get("x-forwarded-proto") || req.protocol;
    const appUrl = process.env.APP_URL || `${proto}://${req.get("host")}`;
    const redirectUri = `${appUrl.replace(/\/$/, "")}/auth/github/callback`;

    if (!clientId) {
      return res.json({
        configured: false,
        message: "GITHUB_CLIENT_ID environment variable is not configured. Personal Access Token mode can be used directly.",
        redirectUri,
      });
    }

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: "repo user read:org",
    });

    res.json({
      configured: true,
      url: `https://github.com/login/oauth/authorize?${params.toString()}`,
      redirectUri,
    });
  });

  const handleGitHubCallback = async (req: Request, res: Response) => {
    const { code } = req.query;
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (!code || !clientId || !clientSecret) {
      return res.send(`
        <html>
          <body style="font-family: sans-serif; padding: 20px; background: #12161f; color: #fff;">
            <h3>GitHub Authentication Failed</h3>
            <p>Missing OAuth code or server client secrets. Please use Personal Access Token mode instead.</p>
            <script>setTimeout(() => window.close(), 3000);</script>
          </body>
        </html>
      `);
    }

    try {
      const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code,
        }),
      });

      const tokenData = await tokenRes.json();
      const accessToken = tokenData.access_token;

      if (!accessToken) {
        throw new Error(tokenData.error_description || "Failed to acquire GitHub access token");
      }

      // Fetch user profile
      const userRes = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "User-Agent": "ReleaseShield-AI",
        },
      });
      const userData = await userRes.json();

      res.send(`
        <html>
          <body style="font-family: system-ui, sans-serif; background: #0b0f17; color: #10b981; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0;">
            <div style="background: #161b26; border: 1px solid #059669; padding: 24px; border-radius: 12px; text-align: center; max-width: 400px;">
              <h2 style="margin-top:0;">✅ GitHub Connected!</h2>
              <p style="color: #9ca3af;">Authenticated as <strong>@${userData.login}</strong>. Closing popup...</p>
            </div>
            <script>
              if (window.opener) {
                window.opener.postMessage({
                  type: 'GITHUB_AUTH_SUCCESS',
                  token: '${accessToken}',
                  user: ${JSON.stringify(userData)}
                }, '*');
                setTimeout(() => window.close(), 1000);
              } else {
                window.location.href = '/';
              }
            </script>
          </body>
        </html>
      `);
    } catch (err: unknown) {
      const error = err as Error;
      res.send(`
        <html>
          <body style="font-family: sans-serif; padding: 20px; background: #0b0f17; color: #ef4444;">
            <h3>OAuth Callback Error</h3>
            <p>${error.message}</p>
            <script>setTimeout(() => window.close(), 3000);</script>
          </body>
        </html>
      `);
    }
  };

  app.get("/auth/github/callback", handleGitHubCallback);
  app.get("/auth/github/callback/", handleGitHubCallback);

  // Validate Token / Verify User Profile
  app.post("/api/github/connect", async (req: Request, res: Response) => {
    try {
      const { token } = req.body;
      const effectiveToken = token || process.env.GITHUB_TOKEN;

      if (!effectiveToken) {
        return res.status(400).json({ error: "Please provide a valid GitHub Personal Access Token or complete OAuth." });
      }

      const userRes = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${effectiveToken}`,
          "User-Agent": "ReleaseShield-AI",
          Accept: "application/vnd.github.v3+json",
        },
      });

      if (!userRes.ok) {
        const errData = await userRes.json();
        return res.status(401).json({ error: errData.message || "Invalid or expired GitHub Token." });
      }

      const userData = await userRes.json();
      res.json({
        success: true,
        user: {
          login: userData.login,
          name: userData.name || userData.login,
          avatar_url: userData.avatar_url,
          html_url: userData.html_url,
          public_repos: userData.public_repos,
          total_private_repos: userData.total_private_repos || 0,
        },
      });
    } catch (e: unknown) {
      res.status(500).json({ error: (e as Error).message || "Failed to communicate with GitHub API." });
    }
  });

  // Fetch Repositories for Connected User or Specified Username
  app.post("/api/github/repos", async (req: Request, res: Response) => {
    try {
      const { token, username } = req.body;
      const effectiveToken = token || process.env.GITHUB_TOKEN;

      let apiUrl = "https://api.github.com/user/repos?sort=updated&per_page=30";
      const headers: Record<string, string> = {
        "User-Agent": "ReleaseShield-AI",
        Accept: "application/vnd.github.v3+json",
      };

      if (effectiveToken) {
        headers.Authorization = `Bearer ${effectiveToken}`;
      } else if (username) {
        apiUrl = `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=30`;
      } else {
        // Fallback default software engineering repos for instant showcase
        return res.json({
          repos: [
            { full_name: "facebook/react", name: "react", owner: "facebook", private: false, stars: 220000 },
            { full_name: "vercel/next.js", name: "next.js", owner: "vercel", private: false, stars: 120000 },
            { full_name: "expressjs/express", name: "express", owner: "expressjs", private: false, stars: 64000 },
            { full_name: "tailwindlabs/tailwindcss", name: "tailwindcss", owner: "tailwindlabs", private: false, stars: 81000 },
          ],
        });
      }

      const repoRes = await fetch(apiUrl, { headers });
      if (!repoRes.ok) {
        const err = await repoRes.json();
        return res.status(repoRes.status).json({ error: err.message || "Failed to fetch repositories from GitHub." });
      }

      const reposData = await repoRes.json();
      const repos = reposData.map((r: { full_name: string; name: string; owner?: { login?: string }; private: boolean; stargazers_count?: number; description?: string; default_branch?: string }) => ({
        full_name: r.full_name,
        name: r.name,
        owner: r.owner?.login,
        private: r.private,
        stars: r.stargazers_count,
        description: r.description,
        default_branch: r.default_branch,
      }));

      res.json({ repos });
    } catch (e: unknown) {
      res.status(500).json({ error: (e as Error).message || "Failed to fetch GitHub repositories." });
    }
  });

  // Fetch Open Pull Requests for Selected Repository
  app.post("/api/github/pulls", async (req: Request, res: Response) => {
    try {
      const { owner, repo, token } = req.body;
      if (!owner || !repo) {
        return res.status(400).json({ error: "Missing required parameters: owner and repo" });
      }

      const effectiveToken = token || process.env.GITHUB_TOKEN;
      const headers: Record<string, string> = {
        "User-Agent": "ReleaseShield-AI",
        Accept: "application/vnd.github.v3+json",
      };
      if (effectiveToken) {
        headers.Authorization = `Bearer ${effectiveToken}`;
      }

      const pullsRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls?state=all&per_page=15`, {
        headers,
      });

      if (!pullsRes.ok) {
        const err = await pullsRes.json();
        return res.status(pullsRes.status).json({ error: err.message || "Failed to fetch PRs from GitHub." });
      }

      const pullsData = await pullsRes.json();
      const pulls = pullsData.map((p: { number: number; title: string; state: string; user?: { login?: string; avatar_url?: string }; created_at: string; html_url?: string; draft?: boolean; head?: { ref?: string }; base?: { ref?: string }; body?: string }) => ({
        number: p.number,
        title: p.title,
        state: p.state,
        user: {
          login: p.user?.login,
          avatar_url: p.user?.avatar_url,
        },
        created_at: p.created_at,
        html_url: p.html_url,
        draft: p.draft,
        head_branch: p.head?.ref,
        base_branch: p.base?.ref,
        body: p.body || "",
      }));

      res.json({ pulls });
    } catch (e: unknown) {
      res.status(500).json({ error: (e as Error).message || "Failed to fetch pull requests." });
    }
  });

  // Fetch Comprehensive Details & Metrics for a specific PR
  app.post("/api/github/pull-details", async (req: Request, res: Response) => {
    try {
      const { owner, repo, pr_number, token } = req.body;
      if (!owner || !repo || !pr_number) {
        return res.status(400).json({ error: "Missing parameters: owner, repo, pr_number" });
      }

      const effectiveToken = token || process.env.GITHUB_TOKEN;
      const headers: Record<string, string> = {
        "User-Agent": "ReleaseShield-AI",
        Accept: "application/vnd.github.v3+json",
      };
      if (effectiveToken) {
        headers.Authorization = `Bearer ${effectiveToken}`;
      }

      const prUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls/${pr_number}`;
      const prRes = await fetch(prUrl, { headers });

      if (!prRes.ok) {
        const err = await prRes.json();
        return res.status(prRes.status).json({ error: err.message || "Failed to load PR details from GitHub." });
      }

      const prData = await prRes.json();

      // Estimate test coverage & failed tests from checks or title indicators
      const filesChanged = prData.changed_files || 1;
      const additions = prData.additions || 0;
      const deletions = prData.deletions || 0;
      const prSize = additions + deletions;

      // Smart heuristic for coverage / failed tests from real PR data
      const isCritical = /auth|pay|db|postgres|crypto|security|key|pool|infra/i.test(`${prData.title} ${prData.body || ""}`);

      res.json({
        owner,
        repo,
        pr_number: Number(pr_number),
        title: prData.title,
        description: prData.body || `Pull Request #${pr_number} on ${owner}/${repo}`,
        files_changed: filesChanged,
        pr_size: prSize,
        additions,
        deletions,
        coverage: Math.max(45, Math.min(95, 90 - Math.floor(filesChanged * 1.5))),
        failed_tests: prData.mergeable_state === "dirty" ? 1 : 0,
        critical_service: isCritical,
        html_url: prData.html_url,
        author: prData.user?.login,
        state: prData.state,
      });
    } catch (e: unknown) {
      res.status(500).json({ error: (e as Error).message || "Failed to fetch PR details from GitHub." });
    }
  });

  // Parse GitHub Repository or Pull Request Link directly
  app.post("/api/github/parse-url", async (req: Request, res: Response) => {
    try {
      const { url, token } = req.body;
      if (!url || typeof url !== "string") {
        return res.status(400).json({ error: "Please provide a valid GitHub Repository or PR URL." });
      }

      const cleanUrl = url.trim()
        .replace(/^https?:\/\//i, "")
        .replace(/^www\./i, "")
        .replace(/\.git$/i, "")
        .split("?")[0]
        .split("#")[0]
        .replace(/\/$/, "");

      // Match patterns:
      // 1. owner/repo/pull/123 (with optional trailing paths)
      // 2. owner/repo
      const prMatch = cleanUrl.match(/(?:github\.com\/|^)([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)\/pull\/(\d+)/i);
      const repoMatch = cleanUrl.match(/(?:github\.com\/|^)([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)/i);

      const effectiveToken = token || process.env.GITHUB_TOKEN;
      const headers: Record<string, string> = {
        "User-Agent": "ReleaseShield-AI",
        Accept: "application/vnd.github.v3+json",
      };
      if (effectiveToken) {
        headers.Authorization = `Bearer ${effectiveToken}`;
      }

      if (prMatch) {
        const owner = prMatch[1];
        const repo = prMatch[2];
        const prNumber = prMatch[3];

        const prRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls/${prNumber}`, { headers });
        if (!prRes.ok) {
          const err = await prRes.json();
          if (prRes.status === 403) {
            return res.status(403).json({ error: "GitHub API rate limit exceeded. Connect a Personal Access Token in the GitHub popup or try again later." });
          }
          return res.status(prRes.status).json({ error: err.message || `Failed to fetch PR #${prNumber} for ${owner}/${repo}` });
        }

        const prData = await prRes.json();
        const filesChanged = prData.changed_files || 1;
        const additions = prData.additions || 0;
        const deletions = prData.deletions || 0;
        const prSize = additions + deletions;
        const isCritical = /auth|pay|db|postgres|crypto|security|key|pool|infra/i.test(`${prData.title} ${prData.body || ""}`);

        return res.json({
          type: "pull",
          owner,
          repo,
          pr_number: Number(prNumber),
          title: prData.title,
          description: prData.body || `Pull Request #${prNumber} on ${owner}/${repo}`,
          files_changed: filesChanged,
          pr_size: prSize,
          coverage: Math.max(45, Math.min(95, 90 - Math.floor(filesChanged * 1.5))),
          failed_tests: prData.mergeable_state === "dirty" ? 1 : 0,
          critical_service: isCritical,
          html_url: prData.html_url,
          author: prData.user?.login,
          state: prData.state,
        });
      } else if (repoMatch) {
        const owner = repoMatch[1];
        const repo = repoMatch[2];

        // Fetch repo info
        const repoRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, { headers });
        if (!repoRes.ok) {
          const err = await repoRes.json();
          if (repoRes.status === 403) {
            return res.status(403).json({ error: "GitHub API rate limit exceeded. Connect a Personal Access Token or try again later." });
          }
          return res.status(repoRes.status).json({ error: err.message || `Repository ${owner}/${repo} not found on GitHub.` });
        }
        const repoData = await repoRes.json();

        // Fetch open PRs
        const pullsRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls?state=all&per_page=15`, { headers });
        let pulls = [];
        if (pullsRes.ok) {
          const pullsData = await pullsRes.json();
          pulls = pullsData.map((p: { number: number; title: string; state: string; user?: { login?: string; avatar_url?: string }; created_at: string; html_url?: string; body?: string }) => ({
            number: p.number,
            title: p.title,
            state: p.state,
            user: { login: p.user?.login, avatar_url: p.user?.avatar_url },
            created_at: p.created_at,
            html_url: p.html_url,
            body: p.body || "",
          }));
        }

        // Fetch repository root contents to inspect code folders
        let folders: string[] = [];
        let totalFilesCount = 0;
        try {
          const contentsRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents`, { headers });
          if (contentsRes.ok) {
            const contentsData = await contentsRes.json();
            if (Array.isArray(contentsData)) {
              folders = contentsData.filter((item: { type: string; name: string }) => item.type === "dir").map((item: { name: string }) => item.name);
              totalFilesCount = contentsData.length;
            }
          }
        } catch {
          // Fallback if contents API restricted
        }

        return res.json({
          type: "repo",
          owner,
          repo,
          full_name: repoData.full_name,
          stars: repoData.stargazers_count,
          description: repoData.description || `Public Repository ${owner}/${repo}`,
          default_branch: repoData.default_branch || "main",
          language: repoData.language || "TypeScript / Python / JavaScript",
          size_kb: repoData.size || 500,
          folders,
          files_count: totalFilesCount || 12,
          pulls,
        });
      } else {
        return res.status(400).json({ error: "Unrecognized GitHub URL format. Example: https://github.com/owner/repo or https://github.com/owner/repo/pull/123" });
      }
    } catch (e: unknown) {
      res.status(500).json({ error: (e as Error).message || "Failed to process GitHub URL." });
    }
  });

  // 7. Vite setup / static paths
  if (process.env.NODE_ENV === "production") {
    // Treat as production static folder
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    // Load Vite in dev middleware mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ReleaseShield AI backend running on port ${PORT}`);
  });
}

startServer();
