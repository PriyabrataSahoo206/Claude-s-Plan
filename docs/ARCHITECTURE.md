# System Architecture Specification — ReleaseShield AI

> **Track B: Developer Productivity Tools**  
> **Hackathon**: "Deploy or Die" (HowToAlgo x GDG on Campus KIIT)  
> **Theme**: Agent-Driven Lifecycle (ADLC)

---

## 🔬 Multi-Agent Reasoning Protocols & Ecosystem

ReleaseShield AI operates an autonomous, cooperating multi-agent mesh running inside structured Gemini LLM execution pipelines:

```
                           ┌──────────────────────────────────────────────┐
                           │            Master Orchestrator               │
                           └──────────────────────┬───────────────────────┘
                                                  │
                  ┌───────────────────────────────┼───────────────────────────────┐
                  ▼                               ▼                               ▼
       ┌──────────────────────┐        ┌──────────────────────┐        ┌──────────────────────┐
       │   Release Architect  │        │   Quality Guardian   │        │     Blast Radius     │
       │        Persona       │        │        Persona       │        │       Persona        │
       └──────────────────────┘        └──────────────────────┘        └──────────────────────┘
                  │                               │                               │
                  └───────────────────────────────┼───────────────────────────────┘
                                                  ▼
                                      ┌──────────────────────┐
                                      │   Incident Memory    │
                                      │       Persona        │
                                      └───────────┬──────────┘
                                                  │
                                                  ▼
                                      ┌──────────────────────┐
                                      │ Governance Consensus │
                                      │      Synthesizer     │
                                      └───────────┬──────────┘
                                                  │
                                                  ▼
                                       [ FINAL GATE DIRECTIVE ]
                                       APPROVE | REVIEW | BLOCK
```

### Model Selection & Configuration
* **Active LLM Model**: `gemini-3.6-flash` (`@google/genai` SDK) for high-speed multi-perspective evaluation and structured JSON schema parsing.
* **System Temperature**: `0.1` (Strict deterministic evaluation).
* **Vector Embeddings Model**: `gemini-embedding-2-preview` (Cosine similarity vector calculations against historical outages).

---

## 🧪 Machine Learning Classifier Model

The risk engine employs a **Random Forest Regression Classifier** profile to score features continuously and derive the baseline deployment vulnerability profile (`failure_probability`):

| Feature | Data Type | Analytical Role / Weights |
| :--- | :--- | :--- |
| `files_changed` | Integer | Volume penalty tracking files churned over a threshold of 10 |
| `pr_size` | Integer | Structural bulk penalty tracking lines modified |
| `coverage` | Percentage | Inversely weighted safety stabilizer (100 - coverage) |
| `failed_tests` | Integer | Catastrophic regression blocker penalty (Multiplied by 10x) |
| `critical_service`| Boolean | Base vulnerability multiplier (Toggled if tier-1 module updated) |

---

## 📊 Relational Database Schema Blueprint

```sql
CREATE TABLE users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    role VARCHAR(50) DEFAULT 'Release Manager'
);

CREATE TABLE incidents (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    summary TEXT NOT NULL,
    severity VARCHAR(20) CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    service VARCHAR(100) NOT NULL,
    root_cause TEXT NOT NULL,
    mitigation TEXT NOT NULL,
    embedding VECTOR(768)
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
    risk_score INTEGER NOT NULL,
    failure_probability INTEGER NOT NULL,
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

## 🌐 FastAPI & Express Service API Definition

```python
# FastAPI Schema representations exposed by backend/main.py

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "ReleaseShield Core Engine"}

@app.post("/analyze-pr")
def analyze_pull_request(payload: PRPayload):
    # Runs Random Forest predict, embedding match, multi-agent AI flow, returns risk
    return {"risk_score": 82, "decision": "BLOCK", "agents_feedback": {...}}

@app.get("/report/{id}")
def get_governance_report(id: str):
    return {"release": {...}, "recommendations": [...]}

@app.post("/governance")
def post_policy_override(override: OverridePayload):
    # Overrides decision state, commits audit logs
    return {"status": "success", "override_record": {...}}
```
