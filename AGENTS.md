# ReleaseShield AI — Agent Constitution & Code Directives

> **System Constitution for AI Coding Agents and Multi-Agent Runtimes**  
> **Repository**: ReleaseShield AI (AI-Powered Release Governance Platform)  
> **Target Track**: Track B — Developer Productivity Tools (ADLC - Agent-Driven Lifecycle)

---

## 📜 Preamble & Purpose

This document serves as the immutable constitution for all AI agents, multi-agent frameworks, and automated codegen models operating on the **ReleaseShield AI** repository. It defines coding standards, safety constraints, multi-agent collaboration protocols, and architectural guidelines.

---

## 🏛 Core Principles

### 1. Scope Discipline & User Intent Respect
* Build exactly what is specified. Never add unsolicited features, arbitrary navigation tabs, background mock services, or visual noise.
* Simple tools must remain clean, single-view applications with focused utility.
* Craftsmanship comes from visual precision, typography balance, and error-free code execution — never from feature bloat.

### 2. Full-Stack Security & API Key Isolation
* **Server-Side Key Isolation**: All LLM and API interactions (including Google Gemini API) MUST be executed server-side inside Express (`server.ts`) or FastAPI (`backend/main.py`).
* **Zero Client Leakage**: Secrets must NEVER be prefixed with `VITE_` or imported in browser-facing React components (`/src/*`).
* **Secret Configuration**: All environment variables must be declared cleanly in `.env.example`.

### 3. Hybrid Design Philosophy (Heuristics First, LLM Second)
* Maintain the two-tier evaluation model:
  1. **Tier 1 (Pre-Filter)**: Fast deterministic heuristics (Scikit-Learn Random Forest model, Vector Cosine Similarity).
  2. **Tier 2 (Deep Reasoning)**: Multi-agent Gemini LLM analysis triggered when risk parameters exceed baseline thresholds or require qualitative judgment.
* Sub-second evaluation times must be preserved for low-risk changes.

### 4. Deterministic Multi-Agent Collaboration
* All agent outputs MUST adhere strictly to structured JSON schemas defined via the `@google/genai` `Type.OBJECT` schema parameters.
* **Temperature Constraint**: Set system temperature to `0.1` for deterministic, repeatable evaluation across audit runs.
* **No Single Point of Failure**: Every agent response must include fallback handling if network or API keys are unavailable.

---

## 📐 Codebase & Engineering Standards

### TypeScript & React Standards
* **Strict Typing**: Use explicit TypeScript interfaces (`Release`, `Recommendation`, `Incident`, `MultiAgentOutput`). Avoid using `any`.
* **Imports**: Use standard ES module top-level named imports. Never use `import type` for enum values.
* **React Components**: Use React 19 functional components and hooks. Avoid class components.
* **Animations**: Use `motion` from `motion/react` for layout transitions and feedback states.
* **Icons**: Import all icons strictly from `lucide-react`. Do not create custom inline SVGs.

### Styling & Design System
* **Tailwind CSS v4**: Use utility-first Tailwind classes directly in `className`.
* **Anti-Slop Visual Mandate**:
  * Avoid generic AI clichés (no purple/cyan glowing dark mode, no nested card-in-card grids, no arbitrary glassmorphism).
  * Use sophisticated neutral palettes with WCAG AA compliant text contrast.
  * Ensure button horizontal padding is exactly 2x vertical padding.
  * Single-line control labels (no wrapping or truncated pill badges).

### Server Architecture (`server.ts`)
* Express dev server MUST bind to `0.0.0.0:3000`.
* API routes (`/api/*`) must precede Vite middleware mounting.
* Build script compiles `server.ts` to `dist/server.cjs` via `esbuild`.

---

## 🤝 Multi-Agent Role Contracts

All agents must strictly honor their designated role boundaries:

1. **Release Architect Agent**: Evaluates structural change velocity, code churn, and architectural refactoring scope.
2. **Quality Guardian Agent**: Audits unit test coverage, failing test suites, and regression safety margins.
3. **Blast Radius Agent**: Assesses network dependencies, microservice criticality tiers, and downstream impact.
4. **Incident Memory Agent**: Performs vector semantic search against historical incident post-mortems.
5. **Governance Agent**: Synthesizes all outputs, enforces corporate compliance rules, and declares binding release decisions (`APPROVE` / `REVIEW` / `BLOCK`).

---

## 🔒 Security & Prompt Integrity

* **Zero Prompt Injection**: Multi-agent system instructions must never accept unvalidated user strings as system directives. PR titles and descriptions must be passed inside explicit content payloads.
* **Auditability**: Every decision override must produce a permanent audit trail entry logged in the governance ledger.
