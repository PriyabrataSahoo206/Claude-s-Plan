# ReleaseShield AI  
> **"Prevent risky deployments before they reach production."**

An AI-Powered Release Governance Platform built for the **"Deploy or Die" Hackathon (HowToAlgo x GDG on Campus KIIT - Track B: Developer Productivity Tools)**. It evaluates risk, maps dependencies, matches historic incidents, and predicts release failure probabilities prior to production ingress.

---

> ℹ️ **Architecture & Deployment Note**:  
> The working demo runs on the high-performance Node.js / Express engine with direct Google Gemini multi-agent reasoning and local persistence (`server.ts`). The `backend/` (Python FastAPI) and `infra/` (Docker Compose & Kubernetes) directories represent the production microservice path.

---

## 🚀 Mission Overview

Manual release reviews are slow, prone to oversight, and review teams suffer from approval fatigue. ReleaseShield AI automates safety gates by acting as an autonomous release board of **5 Specialist Cooperative Agents** coupled with a **Machine Learning Risk Classifier** and **Operational Incident memory matching**.

---

## 🛠️ Unified System Architecture

```
                                  [ GitHub Pull Request Hook ]
                                               │
                                               ▼
                                 ┌───────────────────────────┐
                                 │ ReleaseShield Risk Engine │
                                 └─────────────┬─────────────┘
                                               │
              ┌──────────────────┬─────────────┴───────┬─────────────────────┐
              ▼                  ▼                     ▼                     ▼
     ┌────────────────┐  ┌───────────────┐     ┌────────────────┐   ┌────────────────┐
     │  Cooperative   │  │  ML Failure   │     │ Vector Search  │   │  CI/CD Pipeline │
     │  AI Agents     │  │  Classifier   │     │ Similar Overlap│   │    Signals     │
     └────────┬───────┘  └───────┬───────┘     └───────┬────────┘   └────────┬───────┘
              │                  │                     │                     │
              └──────────────────┼─────────────────────┴─────────────────────┘
                                 ▼
                    ┌───────────────────────────┐
                    │ Risk Formula Weighting    │  ==> [ APPROVE | REVIEW | BLOCK ]
                    └───────────────────────────┘
```

The system computes a master **Deployment Risk Score** using a multi-factor formula:
$$\text{Risk Score} = 30\% (\text{PR Complexity}) + 20\% (\text{QA/Coverage}) + 20\% (\text{Blast Radius}) + 15\% (\text{Similar Incidents}) + 15\% (\text{ML Fail Prob})$$

---

## 🤖 The 5 Cooperative AI Agents

1. **Release Architect Agent**: Parses PR diffs to evaluate cyclomatic complexity, code churn, and API signature impacts.
2. **Quality Guardian Agent**: Audits unit code coverage, mock assertions, and active integration/e2e pipeline failures.
3. **Blast Radius Agent**: Maps downstream subnets, database transaction gateways, and maps service impact tiers.
4. **Incident Memory Agent**: Searches historical incident logs using vector embeddings to alert teams to similar root-cause patterns.
5. **Governance Agent**: Collects agent analytics, reviews ML results, and declares the decisive release status (`APPROVE`, `REVIEW`, `BLOCK`).

---

## 📁 Repository Workspaces Directory Layout

*   `src/` - React 19 + Tailwind CSS v4 governance dashboard client.
*   `server/` - Express server-side Gemini AI multi-agent orchestration (`server/agents/multiAgent.ts`), vector embedding cosine similarity (`server/services/embedding.ts`), and ML prediction pipeline (`server/ml/predict.ts`).
*   `backend/` - FastAPI Python standalone gateway microservice (`main.py`, `predict.py`).
*   `infra/` - Dockerfiles, Docker Compose, and Kubernetes manifests for standalone production container deployment.
*   `docs/` - System architecture blueprints (`ARCHITECTURE.md`) and documentation.
*   `tests/` - Playwright end-to-end testing suite for CI/CD verification.

---

## ⚡ Setup & Launching

### Full-Stack Express & Gemini Sandbox
1. Install dependencies:  
   `npm install`
2. Start the application server:  
   `npm run dev`
3. Browse the application at **`http://localhost:3000`**

### Standalone FastAPI & Docker Production Path
To inspect or deploy the standalone Python & Docker stack, refer to `/docs/ARCHITECTURE.md` or deploy using the manifests inside `/infra/`.
