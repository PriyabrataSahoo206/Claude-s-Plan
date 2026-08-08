export interface User {
  id: string;
  name: string;
  role: string;
  email: string;
}

export interface Incident {
  id: string;
  title: string;
  summary: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  service: string;
  root_cause: string;
  mitigation: string;
}

export interface Release {
  id: string;
  owner: string;
  repo: string;
  pr_number: number;
  title: string;
  description: string;
  files_changed: number;
  pr_size: number;
  coverage: number;
  failed_tests: number;
  critical_service: boolean;
  risk_score: number;
  failure_probability: number;
  decision: "APPROVE" | "REVIEW" | "BLOCK";
  created_at: string;
  agents_feedback?: {
    architect: { complexity: number; reason: string };
    quality: { confidence: number; reason: string };
    blast: { rating: "HIGH" | "MEDIUM" | "LOW"; impact: string };
    memory: { similar_count: number; reason: string };
    governance: { decision: "APPROVE" | "REVIEW" | "BLOCK"; explanation: string };
  };
}

export interface Recommendation {
  id: string;
  release_id: string;
  category: "RISK_MITIGATION" | "TESTING" | "INFRASTRUCTURE" | "GOVERNANCE";
  title: string;
  message: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
}
