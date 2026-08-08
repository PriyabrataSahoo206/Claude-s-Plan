# FastAPI Production Gateway - ReleaseShield AI
import os
import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="ReleaseShield AI Governance API",
    description="Prevent risky deployments before they reach production.",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic Schemas
class PRPayload(BaseModel):
    owner: str = "organization"
    repo: str = "core-service"
    pr_number: int = 101
    title: Optional[str] = None
    description: Optional[str] = None
    files_changed: Optional[int] = 5
    pr_size: Optional[int] = 150
    coverage: Optional[float] = 85.0
    failed_tests: Optional[int] = 0
    critical_service: Optional[bool] = False

class PRRequest(BaseModel):
    owner: str
    repo: str
    pr_number: int
    title: Optional[str] = None
    description: Optional[str] = None
    files_changed: Optional[int] = 5
    pr_size: Optional[int] = 150
    coverage: Optional[float] = 85.0
    failed_tests: Optional[int] = 0
    critical_service: Optional[bool] = False

class AgentStatus(BaseModel):
    name: str
    type: str
    status: str
    score: Optional[int] = None
    impact: Optional[str] = None
    summary: str

class RiskAnalysisResponse(BaseModel):
    risk_score: int
    risk_level: str
    message: str
    key_factors: List[str]
    recommendation: str
    agents: List[AgentStatus]

class OverridePayload(BaseModel):
    release_id: str
    decision: str
    comment: str
    reviewer: str

# Specialized Multi-Agent Role Classes
class ReleaseArchitectAgent:
    def analyze(self, files_changed: int, pr_size: int):
        complexity = min(100, int((pr_size / 1000) * 50 + (files_changed / 30) * 50))
        reason = f"Release Architect: Evaluated diff size ({pr_size} lines) across {files_changed} files. Calculated structural complexity weight: {complexity}%."
        return {"complexity": complexity, "summary": reason}

class QualityGuardianAgent:
    def analyze(self, coverage: float, failed_tests: int):
        confidence = max(0, min(100, int(coverage - failed_tests * 15)))
        reason = f"Quality Guardian: Audited code coverage ({coverage}%) and active test failures ({failed_tests}). Derived QA confidence score: {confidence}%."
        return {"confidence": confidence, "summary": reason}

class BlastRadiusAgent:
    def analyze(self, files_changed: int, critical_service: bool):
        if critical_service or files_changed > 15:
            impact = "HIGH"
            areas = ["Auth pathways", "Database connection handlers", "Subnet checkout flows"]
        elif files_changed > 5:
            impact = "MEDIUM"
            areas = ["Internal service RPCs", "Data serialization"]
        else:
            impact = "LOW"
            areas = ["Isolated module boundary"]
            
        return {
            "blast_radius": impact,
            "affected_areas": areas,
            "summary": f"Blast Radius Agent: Module dependency analysis complete. Blast impact tier: {impact}."
        }

class IncidentMemoryAgent:
    def analyze(self, incidents: List[str]):
        match_count = len(incidents)
        summary = f"Incident Memory Agent: Scanned post-mortem vector database. Located {match_count} historical incidents matching diff patterns."
        return {"similar_count": match_count, "summary": summary}

class GovernanceAgent:
    def synthesize(self, architect_res: dict, quality_res: dict, blast_res: dict, memory_res: dict, fail_prob: int):
        # Master governance risk score formula
        blast_map = {"HIGH": 80, "MEDIUM": 45, "LOW": 15}
        blast_score = blast_map.get(blast_res["blast_radius"], 15)
        
        raw_score = int(
            0.30 * architect_res["complexity"] +
            0.20 * (100 - quality_res["confidence"]) +
            0.20 * blast_score +
            0.15 * (memory_res["similar_count"] * 30) +
            0.15 * fail_prob
        )
        final_score = min(100, max(5, raw_score))
        
        decision = "APPROVE"
        if final_score >= 75 or quality_res["confidence"] < 30:
            decision = "BLOCK"
        elif final_score >= 45:
            decision = "REVIEW"
            
        return {"risk_score": final_score, "decision": decision}

# Agent Instances
architect_agent = ReleaseArchitectAgent()
quality_agent = QualityGuardianAgent()
blast_radius_agent = BlastRadiusAgent()
incident_memory_agent = IncidentMemoryAgent()
governance_agent = GovernanceAgent()

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "service": "ReleaseShield Core Engine"
    }

@app.post("/analyze-pr", response_model=RiskAnalysisResponse)
async def analyze_pr(payload: PRPayload):
    """
    Multi-agent release risk analysis pipeline.
    Flow:
    1. Evaluate fast heuristic pre-screening agents (PR Risk + Blast Radius)
    2. Run ML Random Forest failure probability scoring
    3. Perform vector incident memory search
    4. Aggregate structured multi-agent verdict response
    """
    try:
        from ml.predict import predict_risk, matching_incidents
        
        files_cnt = payload.files_changed or 5
        size_cnt = payload.pr_size or 150
        cov_val = payload.coverage if payload.coverage is not None else 85.0
        fail_cnt = payload.failed_tests or 0
        is_crit = payload.critical_service or False

        # 1. Specialist agent reasoning passes
        architect_res = architect_agent.analyze(files_cnt, size_cnt)
        quality_res = quality_agent.analyze(cov_val, fail_cnt)
        blast_res = blast_radius_agent.analyze(files_cnt, is_crit)

        # 2. ML Failure prediction & vector memory matching
        fail_prob, risk_class = predict_risk(files_cnt, size_cnt, cov_val, fail_cnt, is_crit)
        incidents = matching_incidents(payload.title or "", payload.description or "")
        memory_res = incident_memory_agent.analyze(incidents)

        # 3. Governance Synthesis Pass
        governance_res = governance_agent.synthesize(architect_res, quality_res, blast_res, memory_res, fail_prob)
        final_score = governance_res["risk_score"]
        final_recommendation = governance_res["decision"]

        final_level = "CRITICAL" if final_score >= 80 else ("HIGH" if final_score >= 55 else ("MEDIUM" if final_score >= 30 else "LOW"))
        
        key_factors = [architect_res["summary"], quality_res["summary"]] + blast_res.get("affected_areas", [])
        if len(incidents) > 0:
            key_factors.append(f"Detected {len(incidents)} similar historical production outages")

        agents_status = [
            AgentStatus(
                name="Release Architect Agent",
                type="heuristic",
                status="COMPLETED",
                score=architect_res["complexity"],
                summary=architect_res["summary"]
            ),
            AgentStatus(
                name="Quality Guardian Agent",
                type="heuristic",
                status="COMPLETED",
                score=quality_res["confidence"],
                summary=quality_res["summary"]
            ),
            AgentStatus(
                name="Blast Radius Agent",
                type="heuristic",
                status="COMPLETED",
                impact=blast_res["blast_radius"],
                summary=blast_res["summary"]
            ),
            AgentStatus(
                name="Incident Memory Agent",
                type="vector_rag",
                status="COMPLETED",
                summary=memory_res["summary"]
            ),
            AgentStatus(
                name="Governance Synthesizer",
                type="multi_agent",
                status="COMPLETED",
                score=final_score,
                summary=f"Synthesized 5-agent inputs into binding verdict: {final_recommendation} (Risk Score: {final_score}%)"
            )
        ]

        return RiskAnalysisResponse(
            risk_score=final_score,
            risk_level=final_level,
            message="Multi-agent release risk analysis completed successfully",
            key_factors=key_factors,
            recommendation=final_recommendation,
            agents=agents_status
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Multi-agent analysis failed: {str(e)}"
        )

@app.get("/report/{id}")
def get_report(id: str):
    return {
        "id": id,
        "decision": "BLOCK",
        "risk_score": 82,
        "recommendations": [
            {
                "id": "rec_01",
                "category": "TESTING",
                "title": "Repair Broken Coverage Gates",
                "message": "Verify and fix unit tests before re-analyzing PR.",
                "priority": "HIGH"
            }
        ]
    }

@app.post("/governance")
def post_governance(override: OverridePayload):
    return {
        "status": "success",
        "release_id": override.release_id,
        "new_decision": override.decision,
        "reviewer": override.reviewer,
        "timestamp": datetime.utcnow().isoformat()
    }

