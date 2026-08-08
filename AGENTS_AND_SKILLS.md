# ReleaseShield AI — Custom Agents & Skills Documentation

> **Detailed Specification of Agents, Personas, and Operational Capabilities**  
> **Framework**: Agent-Driven Lifecycle (ADLC) for Developer Productivity Tools  
> **Engine**: Google Gemini 3.6 Flash Multi-Agent Mesh & Hybrid ML Classifiers

---

## 🤖 Custom Multi-Agent System Specification

ReleaseShield AI orchestrates 6 distinct AI agent roles to evaluate Pull Requests, predict production risk, and enforce automated deployment release gates.

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│                         RELEASESHIELD MULTI-AGENT MESH ARCHITECTURE                     │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                          │
│  [ PR Metadata & Code Changes ]                                                          │
│              │                                                                           │
│              ├───────────► 1. Release Architect Agent  ──┐                               │
│              │             (Complexity & File Spread)   │                               │
│              │                                          │                               │
│              ├───────────► 2. Quality Guardian Agent   ──┼──► 5. Governance Agent       │
│              │             (Test Coverage & Failures)   │    (Composite Synthesis      │
│              │                                          │     & Binding Gate Verdict)    │
│              ├───────────► 3. Blast Radius Agent       ──┤                               │
│              │             (Critical Path & Subnets)    │                               │
│              │                                          │                               │
│              └───────────► 4. Incident Memory Agent     ──┘                               │
│                            (Vector RAG Post-Mortems)                                     │
│                                                                                          │
│  [ Interactive Query ] ──► 6. ReleaseShield Copilot Agent (RAG Interactive Guidance)    │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

---

### 1. Release Architect Agent
* **Role**: Analyzes code churn, structural diff size, file distribution, and refactoring scope.
* **Input Parameters**: `files_changed`, `pr_size`, PR title, PR description.
* **Evaluation Metric**: **Complexity Rating (0 - 100)**.
* **Reasoning Logic**: High file churn (>20 files) or large PR size (>500 lines) triggers architectural complexity warnings to prevent reviewer fatigue and hidden structural regressions.
* **Structured JSON Output Schema**:
  ```json
  "architect": {
    "complexity": 65,
    "reason": "PR touches 12 files across 4 microservice boundary packages, representing elevated structural complexity."
  }
  ```

---

### 2. Quality Guardian Agent
* **Role**: Audits unit test coverage, verifies passing/failing test suites, and enforces QA release thresholds.
* **Input Parameters**: `coverage` (%), `failed_tests` (count).
* **Evaluation Metric**: **Quality Confidence Score (0 - 100)**.
* **Reasoning Logic**: Any failing unit test (`failed_tests > 0`) drops QA confidence dramatically. Code coverage below 65% triggers mandatory test expansion recommendations.
* **Structured JSON Output Schema**:
  ```json
  "quality": {
    "confidence": 40,
    "reason": "Test coverage at 55% violates the 70% corporate safety threshold with 1 active failing unit test."
  }
  ```

---

### 3. Blast Radius Agent
* **Role**: Evaluates microservice dependency trees, network topology, and downstream subnet blast risk.
* **Input Parameters**: `critical_service` (boolean), service registry metadata.
* **Evaluation Metric**: **Blast Impact Tier (`HIGH` | `MEDIUM` | `LOW`)**.
* **Reasoning Logic**: Changes targeting Tier-1 core modules (e.g. auth-service, payment-gateway) automatically escalate blast radius to `HIGH`, recommending phased canary ring deployments.
* **Structured JSON Output Schema**:
  ```json
  "blast": {
    "rating": "HIGH",
    "impact": "Modifies core payment-service connection handlers. Outflow affects level-1 checkout subnets."
  }
  ```

---

### 4. Incident Memory Agent
* **Role**: Performs vector-based Retrieval-Augmented Generation (RAG) against historical outage post-mortems.
* **Input Parameters**: Vector embeddings (`gemini-embedding-2-preview`) computed from PR title/description.
* **Evaluation Metric**: **Similar Incident Correlation Count & Correlation Reasoning**.
* **Reasoning Logic**: Computes cosine similarity between current PR changes and historical incidents DB (e.g. database connection pool exhaustion incidents).
* **Structured JSON Output Schema**:
  ```json
  "memory": {
    "similar_count": 2,
    "reason": "Detected 82% semantic similarity with incident inc_001 (Postgres connection pool exhaustion under spike load)."
  }
  ```

---

### 5. Governance Agent (Master Synthesizer)
* **Role**: Synthesizes inputs from the 4 specialist agents, computes the composite 5-factor risk score, and issues the binding gate decision.
* **Input Parameters**: Specialist agent outputs + ML Random Forest failure probability score.
* **Evaluation Metric**: **Binding Verdict (`APPROVE` | `REVIEW` | `BLOCK`)**.
* **Decision Rules**:
  * **`BLOCK`**: `failed_tests > 0` OR `risk_score >= 75` OR high ML failure risk vectors.
  * **`REVIEW`**: $45 \le \text{risk\_score} < 75$ OR changes targeting `critical_service`.
  * **`APPROVE`**: `risk_score < 45` AND all unit test suites green.
* **Structured JSON Output Schema**:
  ```json
  "governance": {
    "decision": "BLOCK",
    "explanation": "Automated governance gate blocked deployment of PR #142 due to failing unit tests and 82% semantic overlap with past connection pool outages."
  }
  ```

---

### 6. ReleaseShield Copilot Agent
* **Role**: Interactive conversational assistant for release managers and software engineers.
* **Capabilities**:
  * Answers natural language questions regarding analyzed PRs, risk scores, and active recommendations.
  * Performs live database RAG lookups across production failure incidents, release ledgers, and policy waivers.
  * Provides actionable remediation advice and code fixes.

---

## 🛠 Custom Skills & Capabilities

The system defines 5 specialized internal skills that power the multi-agent mesh:

| Skill ID | Skill Name | Architecture Role & Implementation |
| :--- | :--- | :--- |
| `ml-risk-prediction` | **ML Random Forest Classifier** | Weighted risk estimation model (`predict.ts`) scoring file churn, PR size, coverage penalties, and failing test multipliers. |
| `vector-incident-matching` | **Cosine Vector RAG Search** | Generates 768-dim embeddings (`gemini-embedding-2-preview`) and computes exact cosine similarity against stored post-mortems (`embedding.ts`). |
| `gemini-orchestration` | **Structured Multi-Agent Pipeline** | Uses `@google/genai` with `responseMimeType: "application/json"` and strict `responseSchema` (`Type.OBJECT`) to run the 5-agent reasoning pass (`multiAgent.ts`). |
| `policy-waiver-management` | **Human-in-the-Loop Override** | Handles manual reviewer sign-offs, policy exemption logging, and immutable audit record creation (`/api/governance`). |
| `copilot-rag-grounding` | **Interactive Copilot Grounding** | Constructs structured database context representations and executes conversational reasoning (`copilot.ts`). |
