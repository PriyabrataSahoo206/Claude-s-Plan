import { ShieldCheck, Crosshair, HelpCircle, HardDrive, Settings, Star } from "lucide-react";

interface AgentStatusProps {
  agents_feedback?: {
    architect: { complexity: number; reason: string };
    quality: { confidence: number; reason: string };
    blast: { rating: "HIGH" | "MEDIUM" | "LOW"; impact: string };
    memory: { similar_count: number; reason: string };
    governance: { decision: "APPROVE" | "REVIEW" | "BLOCK"; explanation: string };
  };
}

export default function AgentStatus({ agents_feedback }: AgentStatusProps) {
  // Default fallback values if analysis is executing / not loaded
  const architectObj = agents_feedback?.architect || { complexity: 0, reason: "Awaiting workspace payload..." };
  const qualityObj = agents_feedback?.quality || { confidence: 100, reason: "Awaiting test suite logs..." };
  const blastObj = agents_feedback?.blast || { rating: "LOW", impact: "Awaiting dependency mapping..." };
  const memoryObj = agents_feedback?.memory || { similar_count: 0, reason: "Awaiting vector similarity scan..." };
  const governanceObj = agents_feedback?.governance || { decision: "APPROVE", explanation: "Awaiting master agent evaluation sequence..." };

  // Agent cards configs
  const agentList = [
    {
      id: "agent_architect",
      name: "Agent 01: Release Architect",
      role: "Complexity & Diff Parsing",
      icon: <HelpCircle className="w-4 h-4 text-emerald-400" />,
      metric: `Complexity: ${architectObj.complexity}%`,
      metricLevel: architectObj.complexity > 75 ? "bg-red-500/10 text-red-400" : architectObj.complexity > 45 ? "bg-amber-500/10 text-amber-400" : "bg-emerald-500/10 text-emerald-400",
      reasoning: architectObj.reason,
    },
    {
      id: "agent_quality",
      name: "Agent 02: Quality Guardian",
      role: "Coverage & Pipeline Integrity",
      icon: <ShieldCheck className="w-4 h-4 text-cyan-400" />,
      metric: `Confidence: ${qualityObj.confidence}%`,
      metricLevel: qualityObj.confidence < 50 ? "bg-red-500/10 text-red-400" : qualityObj.confidence < 75 ? "bg-amber-500/10 text-amber-400" : "bg-emerald-500/10 text-emerald-400",
      reasoning: qualityObj.reason,
    },
    {
      id: "agent_blast",
      name: "Agent 03: Blast Radius Shield",
      role: "Microservices Dependency Study",
      icon: <Crosshair className="w-4 h-4 text-orange-400" />,
      metric: `Blast: ${blastObj.rating}`,
      metricLevel: blastObj.rating === "HIGH" ? "bg-red-500/10 text-red-400" : blastObj.rating === "MEDIUM" ? "bg-amber-500/10 text-amber-400" : "bg-slate-900 text-slate-400",
      reasoning: blastObj.impact,
    },
    {
      id: "agent_memory",
      name: "Agent 04: Incident Memory Ledger",
      role: "Semantic Similarity vector search",
      icon: <HardDrive className="w-4 h-4 text-purple-400" />,
      metric: `Matches Overlap: ${memoryObj.similar_count}`,
      metricLevel: memoryObj.similar_count > 2 ? "bg-red-500/10 text-red-400 animate-pulse" : memoryObj.similar_count > 0 ? "bg-amber-500/10 text-amber-400" : "bg-slate-900 text-slate-400",
      reasoning: memoryObj.reason,
    },
    {
      id: "agent_governance",
      name: "Agent 05: Master Governance",
      role: "Decision Synthesis Block",
      icon: <Star className="w-4 h-4 text-amber-400" />,
      metric: `Verdict: ${governanceObj.decision}`,
      metricLevel: governanceObj.decision === "BLOCK" ? "bg-red-500/10 text-red-400 border border-red-500/20" : governanceObj.decision === "REVIEW" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
      reasoning: governanceObj.explanation,
    },
  ];

  return (
    <div id="agent_mesh_panel" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 transition-all duration-300 hover:border-slate-700 shadow-lg">
      <div className="flex items-center gap-2.5 mb-5.5">
        <div className="p-1.5 bg-slate-950 rounded-lg border border-slate-800/80 text-teal-400">
          <Settings className="w-4 h-4 animate-spin" style={{ animationDuration: "10s" }} />
        </div>
        <div>
          <h3 className="text-lg font-sans font-semibold tracking-tight text-white">
            Multi-Agent AI reasoning Mesh
          </h3>
          <p className="text-[11px] font-mono text-slate-500">
            5 AUTONOMOUS AGENTS EXECUTING COOPERATIVE CONSENSUS
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {agentList.map((agent) => (
          <div
            key={agent.id}
            className="bg-slate-950/45 border border-slate-800/80 rounded-xl p-4 hover:bg-slate-950/70 transition-all duration-200"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-slate-900 border border-slate-800 rounded-lg">
                  {agent.icon}
                </div>
                <div>
                  <h4 className="text-xs font-mono font-bold text-slate-200 uppercase">
                    {agent.name}
                  </h4>
                  <p className="text-[10px] text-slate-500 font-sans tracking-tight">
                    {agent.role}
                  </p>
                </div>
              </div>

              <div>
                <span className={`text-[10px] font-mono uppercase font-bold px-2.5 py-1 rounded-md ${agent.metricLevel}`}>
                  {agent.metric}
                </span>
              </div>
            </div>

            <div className="mt-3.5 bg-slate-900/40 p-3 rounded-lg border border-slate-800/30">
              <span className="text-[10px] font-mono text-slate-500 block uppercase tracking-widest mb-1">
                ANALYSIS LOGS
              </span>
              <p className="text-xs text-slate-300 leading-relaxed font-sans font-normal">
                {agent.reasoning}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
