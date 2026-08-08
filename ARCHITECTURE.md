# ReleaseShield AI — System Architecture Specification

> **Track B: Developer Productivity Tools**  
> **Hackathon**: "Deploy or Die" (HowToAlgo x GDG on Campus KIIT)  
> **Theme**: Agent-Driven Lifecycle (ADLC)  
> **Core Mission**: Prevent risky deployments before they reach production through hybrid heuristic pre-filtering and multi-agent LLM reasoning.

---

## 🏗 Executive System Architecture Overview

ReleaseShield AI is an enterprise-grade Release Governance Platform that automates Pull Request (PR) risk assessment and gate decisions before deployment to production. It implements a **Hybrid Multi-Agent Architecture**: combining deterministic machine learning (Random Forest Regression) and vector cosine similarity with a collaborative mesh of specialized Google Gemini AI agents.

```
                           ┌─────────────────────────────────────────┐
                           │      GitHub PR / CI/CD Webhook Payload  │
                           └────────────────────┬────────────────────┘
                                                │
                                                ▼
     ┌─────────────────────────────────────────────────────────────────────────────────────┐
     │ TIER 1: FAST PRE-FILTER LAYER (Sub-50ms Heuristics & Deterministic Safety)           │
     ├──────────────────────────────────────────┬──────────────────────────────────────────┤
     │  Scikit-Learn Random Forest Classifier   │  Vector Embedding Cosine Similarity Search│
     │  (Calculates ML Failure Probability %)   │  (Matches Historical Production Outages) │
     └────────────────────┬─────────────────────┴────────────────────┬─────────────────────┘
                          │                                          │
                          └─────────────────────┬────────────────────┘
                                                │
                                                ▼
     ┌─────────────────────────────────────────────────────────────────────────────────────┐
     │ TIER 2: GEMINI MULTI-AGENT REASONING MESH (Gemini 2.5/3.6 Flash Structured Orchestration)│
     ├─────────────────────────────────────────────────────────────────────────────────────┤
     │                                                                                     │
     │   ┌───────────────────────────┐                ┌───────────────────────────┐        │
     │   │  Release Architect Agent  │                │   Quality Guardian Agent  │        │
     │   │ (Code Complexity & Churn) │                │  (Test Coverage & QA)     │        │
     │   └─────────────┬─────────────┘                └─────────────┬─────────────┘        │
     │                 │                                            │                      │
     │                 └─────────────────────┬──────────────────────┘                      │
     │                                       │                                             │
     │                 ┌─────────────────────┴──────────────────────┐                      │
     │                 │                                            │                      │
     │   ┌─────────────▼─────────────┐                ┌─────────────▼─────────────┐        │
     │   │     Blast Radius Agent    │                │   Incident Memory Agent   │        │
     │   │ (Dependency Graph & Impact│                │(RAG Post-Mortem Matcher)  │        │
     │   └─────────────┬─────────────┘                └─────────────┬─────────────┘        │
     │                 │                                            │                      │
     │                 └─────────────────────┬──────────────────────┘                      │
     │                                       │                                             │
     │                                       ▼                                             │
     │                       ┌────────────────────────────────┐                            │
     │                       │    Governance Agent Synthesizer│                            │
     │                       │   (Composite Verdict Calculation│                            │
     │                       └───────────────┬────────────────┘                            │
     │                                       │                                             │
     └───────────────────────────────────────┼─────────────────────────────────────────────┘
                                             │
                                             ▼
     ┌─────────────────────────────────────────────────────────────────────────────────────┐
     │ TIER 3: GOVERNANCE DECISION & ACTION ENGINE                                         │
     ├─────────────────────────────────────────────────────────────────────────────────────┤
     │  Verdict: [ APPROVE ] | [ MANUAL REVIEW ] | [ CATASTROPHIC BLOCK ]                 │
     │  Actionable Gate Recommendations & Human-in-the-Loop Waiver Audit Trail             │
     └─────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🤖 Multi-Agent Ecosystem Breakdown

The reasoning pipeline consists of 5 distinct AI Agent Personas running under an orchestrated multi-agent contract powered by **Google Gemini API** (`@google/genai` SDK):

| Agent Name | Primary Responsibility | Input Context | Decision Contribution |
| :--- | :--- | :--- | :--- |
| **Release Architect Agent** | Evaluates code churn, lines changed, file spread, and structural complexity. | `files_changed`, `pr_size`, PR title/description | Calculates **Complexity Weight (0-100)** |
| **Quality Guardian Agent** | Audits test suite health, code coverage percentages, and active unit failures. | `coverage`, `failed_tests`, unit test logs | Calculates **Quality Confidence Score (0-100)** |
| **Blast Radius Agent** | Maps service dependency tiers, downstream subnets, and critical path propagation. | `critical_service`, microservice registry | Assigns **Blast Tier (`HIGH` / `MEDIUM` / `LOW`)** |
| **Incident Memory Agent** | Performs RAG semantic matching against historical production post-mortems. | Cosine similarity vectors (`gemini-embedding-2-preview`) | Identifies **Similar Incident Correlations** |
| **Governance Consensus Agent** | Synthesizes all 4 agent outputs, applies corporate compliance policies, and issues binding verdict. | Combined agent telemetry & ML predictions | Issues **`APPROVE` / `REVIEW` / `BLOCK`** |

### 5-Factor Composite Risk Formula
$$\text{Risk Score} = (0.30 \times \text{Architect Risk}) + (0.20 \times \text{Quality Risk}) + (0.20 \times \text{Blast Risk}) + (0.15 \times \text{Incident Similarity Risk}) + (0.15 \times \text{ML Failure Prob})$$

* **Gate Thresholds**:
  * $\text{Risk Score} < 45$ $\rightarrow$ **`APPROVE`** (Automated pass to deployment)
  * $45 \le \text{Risk Score} < 75$ $\rightarrow$ **`REVIEW`** (Assigned to manual release manager sign-off)
  * $\text{Risk Score} \ge 75$ OR $\text{failing\_tests} > 0$ $\rightarrow$ **`BLOCK`** (Automated pipeline stoppage)

---

## 🛠 Technology Stack

### Frontend Architecture
* **Framework**: React 19 + TypeScript (Vite bundler)
* **Styling & UI**: Tailwind CSS v4, Lucide React icons, Motion (`motion/react`) animations
* **Data Visualizations**: Recharts (Risk distribution pie, ML parameter charts)
* **Markdown Rendering**: `react-markdown` with syntax highlighting

### Backend Architecture & Services
* **Server**: Node.js 22 + Express (`server.ts`) with Vite SPA dev middleware
* **Python Microservice**: FastAPI 2.0 (`backend/main.py`) for Python-native ML pipelines
* **LLM Engine**: Google Gemini API (`@google/genai` SDK)
* **Vector Search**: Cosine similarity embedding pipeline using `gemini-embedding-2-preview`
* **ML Model**: Scikit-Learn style Random Forest Classifier simulation (`server/ml/predict.ts`)
* **Persistence**: In-memory relational ledger with JSON seed data and session storage

### CI/CD & Infrastructure
* **CI Pipeline**: GitHub Actions (`.github/workflows/ci.yml`) enforcing automated build, type-checking, and test validation
* **Containerization**: Docker multi-stage builds (`infra/Dockerfile.frontend`, `infra/Dockerfile.backend`)
* **Orchestration**: Docker Compose (`infra/docker-compose.yml`) & Kubernetes Manifests (`infra/k8s-manifests.yaml`)

---

## 🗄 Relational Database Schema Specification

```sql
-- Relational Database Schema representation for ReleaseShield Governance Engine

CREATE TABLE users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'Release Manager'
);

CREATE TABLE incidents (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    summary TEXT NOT NULL,
    severity VARCHAR(20) CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    service VARCHAR(100) NOT NULL,
    root_cause TEXT NOT NULL,
    mitigation TEXT NOT NULL,
    embedding VECTOR(768) -- Vector embedding field for semantic RAG search
);

CREATE TABLE releases (
    id VARCHAR(50) PRIMARY KEY,
    owner VARCHAR(100) NOT NULL,
    repo VARCHAR(100) NOT NULL,
    pr_number INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    files_changed INTEGER DEFAULT 1,
    pr_size INTEGER DEFAULT 10,
    coverage DECIMAL(5,2) DEFAULT 80.00,
    failed_tests INTEGER DEFAULT 0,
    critical_service BOOLEAN DEFAULT FALSE,
    risk_score INTEGER NOT NULL CHECK (risk_score BETWEEN 0 AND 100),
    failure_probability INTEGER NOT NULL CHECK (failure_probability BETWEEN 0 AND 100),
    decision VARCHAR(20) CHECK (decision IN ('APPROVE', 'REVIEW', 'BLOCK')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE recommendations (
    id VARCHAR(50) PRIMARY KEY,
    release_id VARCHAR(50) REFERENCES releases(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    priority VARCHAR(20) CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW'))
);
```

---

## 💡 Key Architectural Decisions & Design Trade-offs

1. **Hybrid Heuristic + LLM Pipeline**:
   * *Rationale*: Running LLM calls for trivial or non-risk PRs wastes resources and adds latency. Pre-filtering via Random Forest heuristics ensures sub-50ms evaluations for routine safe changes, while triggering deep Gemini multi-agent analysis for complex changes.
2. **Deterministic Gemini System Instructions**:
   * *Rationale*: Release governance requires reproducible decisions. The system operates with `temperature: 0.1` and explicit `responseSchema` JSON constraints (`Type.OBJECT`) to eliminate output formatting defects.
3. **Graceful Offline Fallback Strategy**:
   * *Rationale*: In sandbox or restricted network environments, the system seamlessly degrades to deterministic local heuristics without crashing, guaranteeing continuous developer productivity.
4. **Server-Side API Key Security**:
   * *Rationale*: Gemini API keys are maintained exclusively in server-side environment variables (`GEMINI_API_KEY`). No secrets are ever exposed to the client bundle.
