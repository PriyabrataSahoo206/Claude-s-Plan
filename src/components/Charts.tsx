import { useState } from "react";
import { TrendingUp, ShieldCheck } from "lucide-react";
import { Release } from "../types.js";

interface ChartsProps {
  releases: Release[];
}

export default function Charts({ releases }: ChartsProps) {
  const [activeTab, setActiveTab] = useState<"risk" | "comparison">("risk");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Reverse releases to read in chronological order, taking last 7 records
  const chartData = [...releases]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .slice(-7);

  // Fallback defaults if list is empty
  const defaultData = [
    { title: "rel_1", risk_score: 34, failure_probability: 21, pr_size: 190, decision: "APPROVE" as const },
    { title: "rel_2", risk_score: 42, failure_probability: 32, pr_size: 240, decision: "APPROVE" as const },
    { title: "rel_3", risk_score: 28, failure_probability: 15, pr_size: 90, decision: "APPROVE" as const },
    { title: "rel_4", risk_score: 82, failure_probability: 78, pr_size: 1950, decision: "BLOCK" as const },
    { title: "rel_5", risk_score: 55, failure_probability: 51, pr_size: 410, decision: "REVIEW" as const },
    { title: "rel_6", risk_score: 30, failure_probability: 18, pr_size: 120, decision: "APPROVE" as const },
  ];

  const dataToUse = chartData.length > 0 ? chartData.map((r) => ({
    title: `PR #${r.pr_number}`,
    risk_score: r.risk_score,
    failure_probability: r.failure_probability,
    pr_size: r.pr_size,
    decision: r.decision,
  })) : defaultData;

  // Chart boundaries & scales
  const chartHeight = 160;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;
  const totalWidth = 500;

  const pointsCount = dataToUse.length;
  const stepX = (totalWidth - paddingLeft - paddingRight) / (pointsCount - 1 || 1);

  // Generate coordinate lists for SVG charts
  const getCoordinates = (key: "risk_score" | "failure_probability") => {
    return dataToUse.map((d, index) => {
      const x = paddingLeft + index * stepX;
      // Invert Y direction for SVG coordinates
      const y = paddingTop + (chartHeight - paddingTop - paddingBottom) * (1 - d[key] / 100);
      return { x, y, val: d[key] };
    });
  };

  const riskCoords = getCoordinates("risk_score");
  const failCoords = getCoordinates("failure_probability");

  // Create SVG path strings for lines
  const generatePathString = (coords: { x: number; y: number }[]) => {
    if (coords.length === 0) return "";
    return coords.reduce((acc, c, i) => {
      return i === 0 ? `M ${c.x} ${c.y}` : `${acc} L ${c.x} ${c.y}`;
    }, "");
  };

  // Create SVG path strings for filled areas
  const generateAreaPathString = (coords: { x: number; y: number }[]) => {
    if (coords.length === 0) return "";
    const mainPath = generatePathString(coords);
    const lastX = coords[coords.length - 1].x;
    const firstX = coords[0].x;
    const zeroY = chartHeight - paddingBottom;
    return `${mainPath} L ${lastX} ${zeroY} L ${firstX} ${zeroY} Z`;
  };

  const riskPath = generatePathString(riskCoords);
  const failPath = generatePathString(failCoords);

  const riskAreaPath = generateAreaPathString(riskCoords);
  const failAreaPath = generateAreaPathString(failCoords);

  return (
    <div id="analytics_charts_panel" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 transition-all duration-300 hover:border-slate-700 shadow-lg select-none">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-sans font-semibold tracking-tight text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            Deployment Risk Analysis Trends
          </h3>
          <p className="text-[11px] font-mono text-slate-500 uppercase">
            Historical Deployment Stability over previous 7 releases
          </p>
        </div>

        <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800/80">
          <button
            type="button"
            onClick={() => setActiveTab("risk")}
            className={`text-[10px] font-mono uppercase px-3.5 py-1 rounded-md transition-all duration-150 cursor-pointer ${activeTab === "risk" ? "bg-slate-900 text-white font-semibold" : "text-slate-500 hover:text-slate-300"}`}
          >
            Risk Trends
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("comparison")}
            className={`text-[10px] font-mono uppercase px-3.5 py-1 rounded-md transition-all duration-150 cursor-pointer ${activeTab === "comparison" ? "bg-slate-900 text-white font-semibold" : "text-slate-500 hover:text-slate-300"}`}
          >
            PR Size Impact
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart Column */}
        <div className="lg:col-span-2 bg-slate-950/40 border border-slate-800/60 rounded-xl p-4.5 relative overflow-hidden">
          {activeTab === "risk" ? (
            <div className="w-full">
              <div className="flex justify-between items-center mb-4">
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">
                  Risk % vs Release Event Sequence
                </span>
                <div className="flex items-center gap-4 text-[10px] font-mono">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-indigo-500 inline-block"></span> Failure Prob</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block"></span> Master Risk</span>
                </div>
              </div>

              {/* Graphic SVG Plot */}
              <div className="relative w-full overflow-x-auto scrollbar-thin">
                <svg className="w-full min-w-[440px]" height={chartHeight} viewBox={`0 0 ${totalWidth} ${chartHeight}`}>
                  {/* Grid Lines */}
                  {[0, 25, 50, 75, 100].map((level, i) => {
                    const y = paddingTop + (chartHeight - paddingTop - paddingBottom) * (1 - level / 100);
                    return (
                      <g key={i}>
                        <line x1={paddingLeft} y1={y} x2={totalWidth - paddingRight} y2={y} stroke="rgba(30, 41, 59, 0.4)" strokeDasharray="4 4" />
                        <text x={paddingLeft - 10} y={y + 3} fill="rgba(100, 116, 139, 0.8)" fontSize="10" fontFamily="monospace" textAnchor="end">{level}%</text>
                      </g>
                    );
                  })}

                  {/* Shaded Areas */}
                  <path d={riskAreaPath} fill="url(#riskAreaGrad)" opacity="0.1" />
                  <path d={failAreaPath} fill="url(#failAreaGrad)" opacity="0.08" />

                  {/* Curves */}
                  <path d={riskPath} fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                  <path d={failPath} fill="none" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" />

                  {/* Hotspots for interactions */}
                  {riskCoords.map((pt, index) => {
                    const isHovered = hoveredIdx === index;
                    return (
                      <g key={index} onMouseEnter={() => setHoveredIdx(index)} onMouseLeave={() => setHoveredIdx(null)} className="cursor-pointer">
                        {/* Hover bar */}
                        {isHovered && (
                          <line x1={pt.x} y1={paddingTop} x2={pt.x} y2={chartHeight - paddingBottom} stroke="rgba(100, 116, 139, 0.25)" strokeWidth="1.5" />
                        )}
                        
                        {/* Circle Hotspots */}
                        <circle cx={pt.x} cy={pt.y} r={isHovered ? 5 : 3.5} fill="#ef4444" stroke="#0f172a" strokeWidth={isHovered ? 2.5 : 1.5} />
                        <circle cx={pt.x} cy={failCoords[index].y} r={isHovered ? 5 : 3.5} fill="#6366f1" stroke="#0f172a" strokeWidth={isHovered ? 2.5 : 1.5} />

                        {/* Event label */}
                        <text x={pt.x} y={chartHeight - 10} fill="rgba(148, 163, 184, 0.9)" fontSize="9" fontFamily="monospace" textAnchor="middle">
                          {dataToUse[index].title}
                        </text>
                      </g>
                    );
                  })}

                  {/* Color Gradients definitions */}
                  <defs>
                    <linearGradient id="riskAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#ef4444" />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="failAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              {/* Dynamic Tooltip context overlay */}
              {hoveredIdx !== null && (
                <div className="mt-3.5 bg-slate-950 border border-slate-800 p-3 rounded-lg flex items-center justify-between text-xs font-mono animate-fadeIn">
                  <div className="flex gap-4">
                    <div>
                      <span className="text-slate-500 block">RELEASE RECORD:</span>
                      <span className="text-white font-semibold">{dataToUse[hoveredIdx].title}</span>
                    </div>
                    <div>
                      <span className="text-rose-400 block">RISK SCORE:</span>
                      <span className="text-rose-500 font-bold">{dataToUse[hoveredIdx].risk_score}%</span>
                    </div>
                    <div>
                      <span className="text-indigo-400 block">ML PROBABILITY:</span>
                      <span className="text-indigo-500 font-bold">{dataToUse[hoveredIdx].failure_probability}%</span>
                    </div>
                  </div>
                  <div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${dataToUse[hoveredIdx].decision === "BLOCK" ? "bg-red-500/10 text-red-400" : dataToUse[hoveredIdx].decision === "REVIEW" ? "bg-amber-500/10 text-amber-400" : "bg-emerald-500/10 text-emerald-400"}`}>
                      {dataToUse[hoveredIdx].decision}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="w-full">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block mb-4">
                Pull Request Size (LOC) vs Risk score correlation
              </span>

              {/* LOC / Size Correlation Plot */}
              <div className="grid grid-cols-1 gap-2.5">
                {dataToUse.map((d, index) => (
                  <div key={index} className="flex items-center justify-between gap-4 p-2.5 bg-slate-950/40 border border-slate-900 rounded-lg hover:border-slate-800 transition-colors">
                    <div className="w-16">
                      <span className="text-xs font-mono text-slate-300 font-bold">{d.title}</span>
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex justify-between text-[10px] font-mono text-slate-500 mb-1">
                        <span>Payload Size: {d.pr_size} LOC</span>
                        <span className="text-rose-400">Risk Score: {d.risk_score}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden flex">
                        {/* PR Size indicator */}
                        <div
                          className="h-full bg-sky-500 transition-all duration-1000"
                          style={{ width: `${Math.min(100, (d.pr_size / 2000) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-right">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${d.decision === "BLOCK" ? "bg-red-500/10 text-red-400" : d.decision === "REVIEW" ? "bg-amber-500/10 text-amber-400" : "bg-emerald-500/10 text-emerald-400"}`}>
                        {d.decision}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Breakdown Panel Column */}
        <div className="space-y-4">
          <div className="bg-slate-950/50 rounded-xl p-4.5 border border-slate-800/40">
            <h4 className="text-xs font-mono text-slate-400 block uppercase tracking-wider mb-2.5">
              Production Statistics Synthesis
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-900 border border-slate-800/60 rounded-lg text-center">
                <span className="text-[11px] font-mono text-slate-500 block uppercase">
                  TOTAL AUDITS
                </span>
                <span className="text-2xl font-mono font-bold text-white mt-1 block">
                  {releases.length}
                </span>
              </div>
              <div className="p-3 bg-slate-900 border border-slate-800/60 rounded-lg text-center">
                <span className="text-[11px] font-mono text-slate-500 block uppercase">
                  ACTIVE BLOCKERS
                </span>
                <span className="text-2xl font-mono font-bold text-rose-500 mt-1 block">
                  {releases.filter(r => r.decision === "BLOCK").length}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-950/40 rounded-xl p-4.5 border border-slate-800/30">
            <h4 className="text-xs font-mono text-slate-400 block uppercase tracking-wider mb-3.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Safety Gate Ratios
            </h4>
            <div className="space-y-2.5">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-slate-500">AUTOMATED APPROVALS</span>
                <span className="text-emerald-400 font-bold">
                  {Math.round((releases.filter(r => r.decision === "APPROVE").length / (releases.length || 1)) * 100)}%
                </span>
              </div>
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-slate-500">MANUAL WAIVERS PENDING</span>
                <span className="text-amber-400 font-bold">
                  {Math.round((releases.filter(r => r.decision === "REVIEW").length / (releases.length || 1)) * 100)}%
                </span>
              </div>
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-slate-500">REJECTIONS & GATES SHUT</span>
                <span className="text-rose-500 font-bold">
                  {Math.round((releases.filter(r => r.decision === "BLOCK").length / (releases.length || 1)) * 100)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
