import fs from "fs";
import path from "path";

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
  embedding?: number[];
}

export interface Release {
  id: string;
  owner: string;
  repo: string;
  pr_number: number;
  title: string;
  description: string;
  files_changed: number;
  pr_size: number; // lines of code changed
  coverage: number; // percentage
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

const DB_FILE = path.join(process.cwd(), "server_db.json");

// Helper class for Local Database
class Database {
  private data: {
    users: User[];
    incidents: Incident[];
    releases: Release[];
    recommendations: Recommendation[];
  } = {
    users: [],
    incidents: [],
    releases: [],
    recommendations: [],
  };

  constructor() {
    this.load();
    if (this.data.incidents.length === 0) {
      this.seed();
    }
  }

  private load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, "utf-8");
        this.data = JSON.parse(fileContent);
        // Clean out any cached legacy demo entries so the database is pristine
        this.data.releases = (this.data.releases || []).filter(r => r.id !== "rel_001" && r.id !== "rel_002");
        this.data.recommendations = (this.data.recommendations || []).filter(r => r.release_id !== "rel_001" && r.release_id !== "rel_002");
      }
    } catch (e) {
      console.error("Failed to load local DB, resetting:", e);
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (e) {
      console.error("Failed to write local DB:", e);
    }
  }

  private seed() {
    // Seed users
    this.data.users = [
      { id: "u1", name: "Sarah Jenkins", role: "Release Manager", email: "sarah.jenkins@releaseshield.ai" },
      { id: "u2", name: "David Chen", role: "Principal Architect", email: "david.chen@releaseshield.ai" },
      { id: "u3", name: "Elena Rostova", role: "QA Director", email: "elena.rostova@releaseshield.ai" },
    ];

    // Seed historical production incidents
    this.data.incidents = [
      {
        id: "inc_001",
        title: "Database connection pool exhaustion on payment gateway",
        summary: "A heavy microservice deployment triggered database connection exhaustion under load due to missing timeout variables in postgres connection pool configs.",
        severity: "CRITICAL",
        service: "payment-service",
        root_cause: "Missing connection pool timeouts and unlimited maximum connection configuration combined with elevated load.",
        mitigation: "Strictly limit max pool sizes to 20, set connection acquisition timeout of 5000ms, and implemented exponential backoff retries."
      },
      {
        id: "inc_002",
        title: "Memory leak in user session cache service",
        summary: "Unclosed session streams during WebSocket handshake caused native heap allocation memory leak leading to Pod OOMKilled errors in Kubernetes.",
        severity: "HIGH",
        service: "auth-service",
        root_cause: "WebSocket handshake streams were not properly disposed of on unexpected client terminations, leaking memory addresses inside Redis socket wrapper library.",
        mitigation: "Upgraded socket-wrapper reference, added global heartbeat checks, and strict resource disposal blocks inside try-finally."
      },
      {
        id: "inc_003",
        title: "Slow API responses on product catalog search queries",
        summary: "Query planner fallback to full table scan on catalogs due to dropped database composite index during migrations.",
        severity: "MEDIUM",
        service: "catalog-service",
        root_cause: "Migration script drop-index clause failed to rebuild the multi-column composite index on lookup parameters.",
        mitigation: "Re-created composite index on key columns and added database static analysis verification to CI gates."
      },
      {
        id: "inc_004",
        title: "Corrupted auth tokens due to missing cipher keys rotation handling",
        summary: "Rotating cryptographic secret keys invalidated existing live persistent access tokens because decryptor did not support multi-version key decryption fallbacks.",
        severity: "CRITICAL",
        service: "auth-service",
        root_cause: "Cryptographic cipher utility assumed single-version symmetric key decryption, causing complete system login failures upon config refresh.",
        mitigation: "Implemented multi-key vault version resolution and backward compatibility decryption fallbacks."
      },
      {
        id: "inc_005",
        title: "Kubernetes ingress route mapping path mismatch",
        summary: "Updating ingress route paths in gateway templates broke reverse proxy routing to notification-service, resulting in HTTP 502 Bad Gateway responses.",
        severity: "HIGH",
        service: "notification-service",
        root_cause: "Mismatched regex pattern in rewrite configurations caused gateway routes to drop original URI heads.",
        mitigation: "Reverted ingress changes and updated gateway validation manifests."
      }
    ];

    // Seed historical analyzed releases
    this.data.releases = [];

    // Seed recommendations for releases
    this.data.recommendations = [];

    this.save();
  }

  public getUsers(): User[] {
    return this.data.users;
  }

  public getIncidents(): Incident[] {
    return this.data.incidents;
  }

  public getReleases(): Release[] {
    return this.data.releases;
  }

  public getRecommendations(releaseId?: string): Recommendation[] {
    if (releaseId) {
      return this.data.recommendations.filter(r => r.release_id === releaseId);
    }
    return this.data.recommendations;
  }

  public addRelease(release: Release): void {
    this.data.releases.unshift(release);
    this.save();
  }

  public addRecommendations(recs: Recommendation[]): void {
    this.data.recommendations.push(...recs);
    this.save();
  }

  public updateRelease(release: Release): void {
    const idx = this.data.releases.findIndex(r => r.id === release.id);
    if (idx !== -1) {
      this.data.releases[idx] = release;
      this.save();
    }
  }

  public resetDatabase(): void {
    this.data.releases = [];
    this.data.recommendations = [];
    this.seed();
    this.save();
  }
}

export const db = new Database();
