# ReleaseShield AI — Product Requirements Document (PRD)

> **Project**: ReleaseShield AI — Autonomous Release Governance Platform  
> **Track**: Track B: Developer Productivity Tools (ADLC - Agent-Driven Lifecycle)  
> **Hackathon**: "Deploy or Die" (HowToAlgo x GDG on Campus KIIT)

---

## 🎯 Executive Summary & Problem Statement

Modern software development teams ship code at unprecedented speeds, yet release governance remains slow, manual, and error-prone. Release managers face approval fatigue, reviewing hundreds of pull requests without deep visibility into downstream blast radius, historical outage patterns, or subtle test coverage degradation.

**ReleaseShield AI** solves this by inserting an autonomous, multi-agent release board prior to production ingress. By combining deterministic machine learning risk classification with a cooperative mesh of 5 specialized Gemini AI agents, ReleaseShield evaluates risk, matches historical incident vectors, and issues binding release gate decisions (`APPROVE`, `REVIEW`, `BLOCK`).

---

## 👥 Target User Personas

1. **Release Manager (Primary)**: Needs automated risk scoring and clear executive summaries to decide whether to approve complex deployments or demand manual review.
2. **Lead Software Architect**: Requires visibility into cyclomatic complexity, code churn, and API breaking change signatures across microservices.
3. **DevOps & Site Reliability Engineer (SRE)**: Demands downstream blast radius mapping, incident post-mortem matching, and automated pipeline stoppage for failing tests.

---

## 📖 User Stories & Acceptance Criteria

### User Story 1: Automated Pull Request Risk Analysis
**As a** Release Manager,  
**I want to** submit a Pull Request URL or simulation payload to ReleaseShield AI,  
**So that** I receive an instant, objective Deployment Risk Score (0-100) and automated gate verdict.

#### Acceptance Criteria (Gherkin):
* **Given** a pull request with metadata (`files_changed`, `pr_size`, `coverage`, `failed_tests`, `critical_service`),
* **When** the Release Manager initiates the analysis,
* **Then** the platform MUST calculate a multi-factor Deployment Risk Score based on the formula: $30\% \text{ PR Risk} + 20\% \text{ Quality Risk} + 20\% \text{ Blast Risk} + 15\% \text{ Incident Similarity} + 15\% \text{ ML Fail Prob}$.
* **And** return a binding verdict: `APPROVE` (Score < 45), `REVIEW` (45 <= Score < 75), or `BLOCK` (Score >= 75 OR failing tests > 0).

---

### User Story 2: Cooperative Multi-Agent Deep Reasoning
**As an** SRE / Lead Architect,  
**I want to** view individual evaluation feedback from 5 specialized AI agents,  
**So that** I understand the architectural, quality, blast radius, memory, and governance reasoning behind a decision.

#### Acceptance Criteria:
* **Given** an active PR analysis flow,
* **When** the Gemini LLM multi-agent orchestrator executes,
* **Then** the platform MUST generate structured outputs for:
  1. *Release Architect Agent*: Code complexity rating and structural churn breakdown.
  2. *Quality Guardian Agent*: Test confidence score and coverage audit.
  3. *Blast Radius Agent*: Impact classification (`HIGH`, `MEDIUM`, `LOW`) and downstream service mapping.
  4. *Incident Memory Agent*: Historical outage match count and root-cause correlation.
  5. *Governance Agent*: Composite verdict and actionable mitigation explanation.

---

### User Story 3: RAG Historical Incident Matching
**As a** DevOps Engineer,  
**I want** ReleaseShield to search historical incident post-mortems using vector semantic similarity,  
**So that** I am alerted if a new PR touches code patterns or configurations that previously caused outages.

#### Acceptance Criteria:
* **Given** a PR title and description,
* **When** analyzed by the system,
* **Then** the vector embedding module (`gemini-embedding-2-preview`) MUST run cosine similarity matching against the incident database.
* **And** surface matched incidents with similarity scores > 0.40 alongside root-cause and mitigation guidance.

---

### User Story 4: Human-in-the-Loop Governance Override & Audit Trail
**As a** Release Manager,  
**I want to** manually override an automated `BLOCK` or `REVIEW` decision when emergency patches are required,  
**So that** critical hotfixes can proceed while logging a permanent, immutable audit trail entry.

#### Acceptance Criteria:
* **Given** a release record in `BLOCK` or `REVIEW` state,
* **When** an authorized user submits a manual override with reviewer identity and justification comment,
* **Then** the release state MUST update to the new decision state.
* **And** create an audit record in the governance ledger documenting the override action.

---

### User Story 5: Release Governance AI Copilot
**As a** Developer or SRE,  
**I want to** interact with an interactive Release Copilot chat assistant,  
**So that** I can ask natural language questions about active PR risks, policy thresholds, and recommended remediations.

#### Acceptance Criteria:
* **Given** the ReleaseShield Copilot interface,
* **When** a user asks questions about active releases, incident histories, or governance rules,
* **Then** the copilot MUST utilize the `@google/genai` model to answer using real-time database context.

---

## 🛡 Non-Functional & Security Requirements

1. **Sub-second Pre-filtering**: Low-complexity routine PRs must resolve preliminary ML heuristics under 100ms.
2. **Server-Side Key Isolation**: Gemini API keys MUST remain strictly server-side inside `server.ts` / `process.env.GEMINI_API_KEY`.
3. **Graceful Degradation**: If network or API keys are unavailable, offline rule fallbacks must execute without throwing uncaught exceptions.
4. **WCAG AA Compliance**: High-contrast, clean light interface typography and single-line labels.
