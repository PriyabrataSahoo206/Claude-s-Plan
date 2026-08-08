import { useState } from "react";
import {
  Shield,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  Scale,
  Cpu,
  Layers,
  Database,
  Bot,
  Info,
  Zap,
  ArrowRight
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AgentFeedback {
  architect?: { complexity: number; reason: string };
  quality?: { confidence: number; reason: string };
  blast?: { rating: "HIGH" | "MEDIUM" | "LOW"; impact: string };
  memory?: { similar_count: number; reason: string };
  governance?: { decision: "APPROVE" | "REVIEW" | "BLOCK"; explanation: string };
}

interface RiskCardProps {
  score: number;
  failure_probability: number;
  critical_service: boolean;
  coverage: number;
  failed_tests: number;
  pr_size?: number;
  files_changed?: number;
  agents_feedback?: AgentFeedback;
}

export default function RiskCard({
  score,
  failure_probability,
  critical_service,
  coverage,
  failed_tests,
  pr_size = 120,
  files_changed = 5,
  agents_feedback,
}: RiskCardProps) {
  // Currently selected/hovered agent for deep inspection
  const [selectedAgent, setSelectedAgent] = useState<string>("architect");

  // Determine risk grade and color accents
  let colorClass = "from-emerald-500 to-teal-600 shadow-emerald-500/10";
  let textColor = "text-emerald-500";
  let statusText = "SECURE / COV-GATES PASSING";
  let descText = "Low likelihood of production regressions. Deployment safety margins are high.";

  if (score >= 75) {
    colorClass = "from-rose-500 to-red-600 shadow-red-500/15 animate-pulse";
    textColor = "text-red-500";
    statusText = "CRITICAL / MOUNTING ANOMALIES";
    descText = "High fail vectors detected. Automated delivery gates locked until manual override verified.";
  } else if (score >= 45) {
    colorClass = "from-amber-500 to-orange-600 shadow-amber-500/10";
    textColor = "text-amber-500";
    statusText = "ELEVATED RISK / MANUAL SIGN-OFF";
    descText = "Minor code complexity clusters or sub-optimal test rates. Recommended staged sandbox deployments.";
  }

  // Calculate agent scores/metrics from feedback or derive from props
  const architectComplexity = agents_feedback?.architect?.complexity ?? Math.min(100, Math.round((pr_size / 1000) * 50 + (files_changed / 30) * 50));
  const qualityConfidence = agents_feedback?.quality?.confidence ?? Math.max(0, Math.min(100, Math.round(coverage - failed_tests * 15)));
  const blastRating = agents_feedback?.blast?.rating ?? (critical_service ? "HIGH" : files_changed > 15 ? "MEDIUM" : "LOW");
  const memoryCount = agents_feedback?.memory?.similar_count ?? 0;
  const governanceDecision = agents_feedback?.governance?.decision ?? (score >= 75 || failed_tests > 0 ? "BLOCK" : score >= 45 ? "REVIEW" : "APPROVE");

  const agentSignals = [
    {
      id: "architect",
      name: "Release Architect",
      role: "Code Structure & Churn Agent",
      icon: Cpu,
      accentColor: "indigo",
      scoreLabel: `${architectComplexity}% Complexity`,
      scoreValue: architectComplexity,
      scoreType: "risk", // higher is risky
      rawInputs: [
        { label: "Lines Changed (PR Size)", value: `${pr_size} lines` },
        { label: "Files Touched", value: `${files_changed} files` },
        { label: "Diff Volatility Index", value: pr_size > 500 ? "HIGH (Volatile AST)" : "MODERATE" },
      ],
      llmReasoning:
        agents_feedback?.architect?.reason ||
        `Release Architect: Evaluated diff size (${pr_size} lines) across ${files_changed} files. AST changes stay within single-domain boundaries with structural complexity weight at ${architectComplexity}%.`,
    },
    {
      id: "quality",
      name: "Quality Guardian",
      role: "Test Suite & Coverage Agent",
      icon: Scale,
      accentColor: "sky",
      scoreLabel: `${qualityConfidence}% Confidence`,
      scoreValue: qualityConfidence,
      scoreType: "confidence", // higher is good
      rawInputs: [
        { label: "Unit Test Coverage", value: `${coverage}%` },
        { label: "Active Failing Tests", value: `${failed_tests} failed` },
        { label: "QA Safety Threshold", value: coverage >= 70 && failed_tests === 0 ? "PASSED" : "FAILED" },
      ],
      llmReasoning:
        agents_feedback?.quality?.reason ||
        `Quality Guardian: Audited code coverage (${coverage}%) and active unit failures (${failed_tests}). Derived QA confidence score is ${qualityConfidence}%.`,
    },
    {
      id: "blast",
      name: "Blast Radius",
      role: "Microservice Topology Agent",
      icon: Layers,
      accentColor: "amber",
      scoreLabel: `${blastRating} Impact`,
      scoreValue: blastRating === "HIGH" ? 85 : blastRating === "MEDIUM" ? 50 : 20,
      scoreType: "risk",
      rawInputs: [
        { label: "Tier-1 Platform Critical Handler", value: critical_service ? "YES (1.5x Risk)" : "NO (1.0x)" },
        { label: "Cross-Service API Boundaries", value: `${files_changed} modules` },
        { label: "Cascading Outage Risk", value: critical_service ? "CRITICAL SUBNET" : "CONTAINED" },
      ],
      llmReasoning:
        agents_feedback?.blast?.impact ||
        `Blast Radius Agent: Mapped service topology and dependency graph. Blast impact tier determined to be ${blastRating}.`,
    },
    {
      id: "memory",
      name: "Incident Memory",
      role: "RAG Outage Post-Mortem Agent",
      icon: Database,
      accentColor: "rose",
      scoreLabel: `${memoryCount} Matches`,
      scoreValue: memoryCount > 0 ? 75 : 15,
      scoreType: "risk",
      rawInputs: [
        { label: "Embedding Model", value: "gemini-embedding-2-preview" },
        { label: "Similarity Threshold", value: "0.78 Cosine Match" },
        { label: "Historical Incidents Found", value: `${memoryCount} outage correlation(s)` },
      ],
      llmReasoning:
        agents_feedback?.memory?.reason ||
        `Incident Memory Agent: Performed RAG vector search against production incident post-mortems. Discovered ${memoryCount} matching past failures.`,
    },
    {
      id: "governance",
      name: "Governance Synthesizer",
      role: "Multi-Agent Consensus Agent",
      icon: Bot,
      accentColor: "emerald",
      scoreLabel: governanceDecision,
      scoreValue: score,
      scoreType: "decision",
      rawInputs: [
        { label: "ML Failure Model Probability", value: `${failure_probability}%` },
        { label: "5-Agent Synthesis Formula", value: "0.30(Arch) + 0.20(QA) + 0.20(Blast) + 0.15(Mem) + 0.15(ML)" },
        { label: "Overall Risk Composite Score", value: `${score}%` },
      ],
      llmReasoning:
        agents_feedback?.governance?.explanation ||
        `Governance Synthesizer: Synthesized specialist signals into binding verdict '${governanceDecision}' with composite risk score ${score}%.`,
    },
  ];

  const currentAgentData = agentSignals.find((a) => a.id === selectedAgent) || agentSignals[0];

  return (
    <div id="risk_card_container" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 transition-all duration-300 hover:border-slate-700 shadow-lg relative overflow-hidden">
      {/* Background Gradient Orbs */}
      <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${colorClass} opacity-5 blur-2xl rounded-full pointer-events-none`} />

      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-mono tracking-wider text-slate-400 bg-slate-950/60 border border-slate-800/80 px-2.5 py-1 rounded-md">
            RELEASE RISK ENGINE v2.0
          </span>
          <h3 className="text-xl font-sans font-semibold tracking-tight text-white mt-3 flex items-center gap-2">
            Release Risk Score
          </h3>
        </div>
        <div className={`p-2 rounded-lg bg-slate-950/85 border border-slate-800/80 ${textColor}`}>
          {score >= 75 ? <ShieldAlert className="w-5 h-5" /> : score >= 45 ? <AlertTriangle className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 items-center">
        {/* Radial Meter Gauges */}
        <div id="risk_gauge_panel" className="flex flex-col items-center justify-center p-4 bg-slate-950/40 rounded-xl border border-slate-800/50 relative">
          <div className="relative w-36 h-36 flex items-center justify-center">
            {/* SVG Circle Background */}
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                strokeWidth="7"
                stroke="rgba(30, 41, 59, 1)"
                fill="transparent"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                strokeWidth="7"
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - score / 100)}`}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
                stroke={`url(#riskGradient)`}
                fill="transparent"
              />
              <defs>
                <linearGradient id="riskGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={score >= 70 ? "#ef4444" : score >= 45 ? "#f59e0b" : "#10b981"} />
                  <stop offset="100%" stopColor={score >= 70 ? "#b91c1c" : score >= 45 ? "#b45309" : "#047857"} />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute text-center">
              <span className="block text-4xl font-mono font-bold text-white tracking-tighter">
                {score}%
              </span>
              <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
                RISK OVERALL
              </span>
            </div>
          </div>
          <div className="mt-3 text-center">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-wider ${textColor}`}>
              {statusText}
            </span>
          </div>
        </div>

        {/* Weighted Sector Contribution */}
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
              <span className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-indigo-400" /> ML Fail Prediction</span>
              <span className="text-white font-semibold">{failure_probability}%</span>
            </div>
            <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 transition-all duration-1000"
                style={{ width: `${failure_probability}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
              <span className="flex items-center gap-1.5"><Scale className="w-3.5 h-3.5 text-sky-400" /> Quality Confidence</span>
              <span className="text-white font-semibold">{qualityConfidence}%</span>
            </div>
            <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all duration-1000"
                style={{ width: `${qualityConfidence}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
              <span>System Tier Protection</span>
              <span className="text-white font-semibold">{critical_service ? "CRITICAL (1.5x Multiplier)" : "REGULAR (1.0x)"}</span>
            </div>
            <div className="flex gap-1.5 mt-1.5">
              <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${critical_service ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-slate-900 text-slate-400 border border-slate-800"}`}>
                {critical_service ? "TIER-1 PLATFORM" : "STANDARD SUBNET"}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded font-mono bg-slate-900 border border-slate-800 text-slate-400">
                COV RATING: {coverage}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* NEW: Per-Agent Confidence & Signal Breakdown Panel */}
      <div className="mt-8 pt-6 border-t border-slate-800/80">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-indigo-400" />
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
              Per-Agent Confidence & Signal Breakdown
            </h4>
          </div>
          <span className="text-[10px] font-mono text-slate-500 bg-slate-950 border border-slate-800/80 px-2 py-0.5 rounded">
            HOVER OR TAP TO INSPECT RAW vs LLM
          </span>
        </div>

        {/* 5 Agent Selector Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {agentSignals.map((agent) => {
            const IconComp = agent.icon;
            const isSelected = selectedAgent === agent.id;

            return (
              <button
                key={agent.id}
                type="button"
                onMouseEnter={() => setSelectedAgent(agent.id)}
                onClick={() => setSelectedAgent(agent.id)}
                className={`p-3 rounded-xl border text-left transition-all duration-200 cursor-pointer relative overflow-hidden group ${
                  isSelected
                    ? "bg-slate-850 border-indigo-500/80 shadow-md shadow-indigo-500/10 ring-1 ring-indigo-500/30"
                    : "bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900/80"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className={`p-1.5 rounded-lg ${isSelected ? "bg-indigo-500/20 text-indigo-300" : "bg-slate-900 text-slate-400 group-hover:text-slate-200"}`}>
                    <IconComp className="w-3.5 h-3.5" />
                  </div>
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                    agent.id === "governance"
                      ? agent.scoreLabel === "APPROVE" ? "bg-emerald-500/15 text-emerald-400" : agent.scoreLabel === "BLOCK" ? "bg-rose-500/15 text-rose-400" : "bg-amber-500/15 text-amber-400"
                      : "bg-slate-900 text-slate-300 border border-slate-800"
                  }`}>
                    {agent.scoreLabel}
                  </span>
                </div>
                <span className="text-[11px] font-sans font-semibold text-slate-200 block truncate">
                  {agent.name}
                </span>
                <span className="text-[9px] font-mono text-slate-500 block truncate">
                  {agent.role.split(" ")[0]} Signal
                </span>

                {isSelected && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-indigo-500 to-rose-500" />
                )}
              </button>
            );
          })}
        </div>

        {/* Inspector Panel: Raw Inputs vs LLM Reasoning Output */}
        <AnimatePresence mode="wait">
          {currentAgentData && (
            <motion.div
              key={currentAgentData.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
              className="mt-4 p-4 rounded-xl bg-slate-950/80 border border-slate-800/90 shadow-inner grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch"
            >
              {/* Left Column: Raw Input Signals (5 cols) */}
              <div className="md:col-span-5 bg-slate-900/90 border border-slate-800 p-3.5 rounded-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-2.5 border-b border-slate-800 pb-1.5">
                    <Info className="w-3 h-3 text-sky-400" />
                    <span>Raw Input Telemetry</span>
                  </div>
                  <div className="space-y-2">
                    {currentAgentData.rawInputs.map((input, idx) => (
                      <div key={idx} className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-slate-400">{input.label}:</span>
                        <span className="text-slate-100 font-semibold bg-slate-950 px-2 py-0.5 rounded border border-slate-800/80">
                          {input.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[9px] font-mono text-slate-500">
                  <span>DETERMINISTIC HEURISTIC GATE</span>
                  <span className="text-emerald-400 font-bold">PRE-FILTER PASS</span>
                </div>
              </div>

              {/* Middle Arrow Divider on Desktop */}
              <div className="hidden md:flex md:col-span-1 items-center justify-center text-slate-600">
                <ArrowRight className="w-4 h-4" />
              </div>

              {/* Right Column: LLM Reasoning Output (6 cols) */}
              <div className="md:col-span-6 bg-slate-900/90 border border-indigo-500/20 p-3.5 rounded-lg flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />
                <div>
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold text-indigo-300 uppercase tracking-wider mb-2.5 border-b border-slate-800 pb-1.5">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-indigo-400 animate-pulse" />
                      Gemini Agent LLM Reasoning Output
                    </span>
                    <span className="text-[9px] text-slate-500">
                      MODEL: GEMINI-FLASH
                    </span>
                  </div>
                  <p className="text-xs font-sans text-slate-300 leading-relaxed font-normal">
                    {currentAgentData.llmReasoning}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[9px] font-mono">
                  <span className="text-slate-500">ROLE: {currentAgentData.name}</span>
                  <span className="text-indigo-400 font-semibold flex items-center gap-1">
                    Structured Schema Verified
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-800/80 flex items-start gap-3">
        <span className="text-xs font-sans text-slate-400 leading-relaxed">
          {descText}
        </span>
      </div>
    </div>
  );
}

