import { useState, FormEvent } from "react";
import { CheckCircle2, ShieldAlert, AlertCircle, RefreshCw, Send, ChevronRight } from "lucide-react";

interface DecisionCardProps {
  releaseId: string;
  decision: "APPROVE" | "REVIEW" | "BLOCK";
  explanation: string;
  onOverride: (decision: "APPROVE" | "REVIEW" | "BLOCK", comment: string, reviewer: string) => Promise<void>;
  isOverriding: boolean;
}

export default function DecisionCard({
  releaseId,
  decision,
  explanation,
  onOverride,
  isOverriding,
}: DecisionCardProps) {
  const [showOverridePanel, setShowOverridePanel] = useState(false);
  const [selectedDecision, setSelectedDecision] = useState<"APPROVE" | "REVIEW" | "BLOCK">("APPROVE");
  const [reviewerComment, setReviewerComment] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [validationError, setValidationError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim()) {
      setValidationError("Reviewer name/credentials are required.");
      return;
    }
    if (!reviewerComment.trim()) {
      setValidationError("Justification remarks must be detailed to satisfy audit protocols.");
      return;
    }

    setValidationError("");
    await onOverride(selectedDecision, reviewerComment, reviewerName);
    setReviewerComment("");
    setReviewerName("");
    setShowOverridePanel(false);
  };

  // Resolve Visual State properties
  let icon = <CheckCircle2 className="w-8 h-8 text-emerald-500" />;
  let borderClass = "border-emerald-500/30";
  let bgClass = "bg-emerald-950/20";
  let badgeClass = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
  let title = "AUTOMATED GATE: PASSED";

  if (decision === "BLOCK") {
    icon = <ShieldAlert className="w-8 h-8 text-red-500" />;
    borderClass = "border-red-500/30";
    bgClass = "bg-red-950/20";
    badgeClass = "bg-red-500/10 text-red-400 border-red-500/20";
    title = "AUTOMATED GATE: BLOCKED";
  } else if (decision === "REVIEW") {
    icon = <AlertCircle className="w-8 h-8 text-amber-500" />;
    borderClass = "border-amber-500/30";
    bgClass = "bg-amber-950/20";
    badgeClass = "bg-amber-500/10 text-amber-400 border-amber-500/20";
    title = "AUTOMATED GATE: MANUAL STAGE";
  }

  return (
    <div id="decision_card_panel" className={`border ${borderClass} ${bgClass} rounded-2xl p-6 transition-all duration-300 relative overflow-hidden backdrop-blur-sm`}>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-[10px] uppercase font-mono tracking-wider font-bold px-2 py-0.5 border rounded-full ${badgeClass}`}>
                {decision}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                ID: {releaseId}
              </span>
            </div>
            <h4 className="text-lg font-sans font-semibold tracking-tight text-white mt-1">
              {title}
            </h4>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowOverridePanel(!showOverridePanel)}
          className="text-xs font-mono px-4 py-2 border border-slate-700 bg-slate-900/60 transition-colors duration-200 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          MANUAL GATE OVERRIDE
        </button>
      </div>

      <div className="mt-5 bg-slate-950/50 rounded-xl p-4.5 border border-slate-800/40">
        <span className="text-xs font-mono text-slate-400 block uppercase tracking-wider mb-1.5">
          GOVERNANCE RECOMMENDATION SYNTHESIS
        </span>
        <p className="text-sm text-slate-300 leading-relaxed font-sans font-normal">
          {explanation}
        </p>
      </div>

      {/* Manual Override Action Form Panel */}
      {showOverridePanel && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 pt-6 border-t border-slate-800/80 space-y-4 animate-fadeIn"
        >
          <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl">
            <h5 className="text-sm font-sans font-semibold text-white flex items-center gap-2">
              <ChevronRight className="w-4 h-4 text-emerald-500" />
              Bypass Policy Guardrails & Signoff Overrides
            </h5>
            <p className="text-xs text-slate-400 mt-1">
              Actions taken here are captured directly in the immutable audit Trail and piped to Microsoft Entra SIEM logging models.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase mb-1.5">
                Target Exemption State
              </label>
              <select
                value={selectedDecision}
                onChange={(e) => setSelectedDecision(e.target.value as "APPROVE" | "REVIEW" | "BLOCK")}
                className="w-full bg-slate-950 border border-slate-800 text-sm text-white rounded-lg px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="APPROVE">FORCE APPROVE (Emergent Dispatch)</option>
                <option value="REVIEW">ASSIGN DELEGATOR REVIEW (Manual Audit)</option>
                <option value="BLOCK">HARD BLOCK (Emergency Intervention)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase mb-1.5">
                Reviewer Credentials / Email Address
              </label>
              <input
                type="text"
                placeholder="e.g. sarah.jenkins@releaseshield.ai"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-600 rounded-lg px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 uppercase mb-1.5">
              Justification Waiver Comment (Audited)
            </label>
            <textarea
              placeholder="Provide robust technical details justifying this release waiver..."
              rows={3}
              value={reviewerComment}
              onChange={(e) => setReviewerComment(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-600 rounded-lg p-3.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          {validationError && (
            <div className="text-xs text-red-400 bg-red-500/5 border border-red-500/10 px-3.5 py-2.5 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {validationError}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowOverridePanel(false)}
              className="px-4 py-2 text-xs font-mono text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isOverriding}
              className="px-4 py-2 text-xs font-mono bg-emerald-600 hover:bg-emerald-550 active:bg-emerald-700 font-semibold text-white rounded-lg transition-all shadow-md shadow-emerald-950/40 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isOverriding ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              {isOverriding ? "PROBING..." : "COMMIT OVERRIDE"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
