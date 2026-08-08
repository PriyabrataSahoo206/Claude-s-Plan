import { ListTodo, GitFork, ShieldEllipsis, AlertCircle, Sparkles, CheckSquare } from "lucide-react";
import { Recommendation } from "../types.js";

interface RecommendationCardProps {
  recommendations: Recommendation[];
}

export default function RecommendationCard({ recommendations }: RecommendationCardProps) {
  // Helpers for category visualizers
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "RISK_MITIGATION":
        return <GitFork className="w-4 h-4 text-amber-400" />;
      case "TESTING":
        return <CheckSquare className="w-4 h-4 text-indigo-400" />;
      case "INFRASTRUCTURE":
        return <Sparkles className="w-4 h-4 text-sky-400" />;
      default:
        return <ShieldEllipsis className="w-4 h-4 text-purple-400" />;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "HIGH":
        return (
          <span className="text-[9px] font-mono uppercase bg-red-500/10 text-red-400 border border-red-500/15 px-2 py-0.5 rounded">
            CRITICAL SEVERITY
          </span>
        );
      case "MEDIUM":
        return (
          <span className="text-[9px] font-mono uppercase bg-amber-500/10 text-amber-400 border border-amber-500/15 px-2 py-0.5 rounded">
            ELEVATED
          </span>
        );
      default:
        return (
          <span className="text-[9px] font-mono uppercase bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded">
            ROUTINE
          </span>
        );
    }
  };

  return (
    <div id="recommendations_panel" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 transition-all duration-300 hover:border-slate-700 shadow-lg">
      <div className="flex items-center gap-2.5 mb-5.5">
        <div className="p-1.5 bg-slate-950 rounded-lg border border-slate-800/80 text-violet-400">
          <ListTodo className="w-4 h-4" />
        </div>
        <h3 className="text-lg font-sans font-semibold tracking-tight text-white">
          Active Mitigations & Action Plan
        </h3>
      </div>

      <div className="space-y-4">
        {recommendations.length === 0 ? (
          <div className="text-center py-8 text-xs font-mono text-slate-500 border border-dashed border-slate-800 rounded-xl">
            No active mitigation steps requested. System report matches safe profiles.
          </div>
        ) : (
          recommendations.map((rec) => (
            <div
              key={rec.id}
              className="group bg-slate-950/45 hover:bg-slate-950/70 border border-slate-800/80 hover:border-slate-700/80 rounded-xl p-4.5 transition-all duration-200"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-slate-900 border border-slate-800/50 rounded">
                    {getCategoryIcon(rec.category)}
                  </div>
                  <span className="text-xs font-mono font-semibold text-slate-300 tracking-wider">
                    {rec.category.replace("_", " ")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {getPriorityBadge(rec.priority)}
                </div>
              </div>

              <h4 className="text-sm font-sans font-medium text-white tracking-tight mt-3">
                {rec.title}
              </h4>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                {rec.message}
              </p>
            </div>
          ))
        )}
      </div>

      <div className="mt-5.5 pt-4.5 border-t border-slate-800/80 flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
        <AlertCircle className="w-3.5 h-3.5" /> All mitigations must be signed-off by the release authority prior to staging rings escalation.
      </div>
    </div>
  );
}
