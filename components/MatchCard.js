"use client";

import { useState } from "react";
import { CATEGORY_LABELS, COMPONENT_LABELS, formatDate } from "@/lib/labels";

const TIER_STYLES = {
  strong: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  possible: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  unlikely: "bg-black/10 text-black/60 dark:bg-white/10 dark:text-white/60",
};

const TIER_LABELS = { strong: "Strong match", possible: "Possible match", unlikely: "Unlikely match" };

function MiniReport({ report }) {
  return (
    <div className="flex-1 min-w-0">
      <p className="font-medium text-sm truncate">{report.itemName}</p>
      <p className="text-xs text-black/60 dark:text-white/60 line-clamp-2">{report.description}</p>
      <p className="text-xs text-black/40 dark:text-white/40 mt-1">
        {CATEGORY_LABELS[report.category] || report.category} · {report.location || "no location"} ·{" "}
        {formatDate(report.date)}
      </p>
    </div>
  );
}

export default function MatchCard({ match }) {
  const [expanded, setExpanded] = useState(false);
  const { lost, found, score, tier, breakdown, itemTypeConflict } = match;

  return (
    <div className="rounded-lg border border-black/10 dark:border-white/15 p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TIER_STYLES[tier]}`}>
          {TIER_LABELS[tier]}
        </span>
        <span className="text-sm font-semibold tabular-nums">{score}%</span>
      </div>

      <div className="flex gap-4">
        <MiniReport report={lost} />
        <div className="w-px bg-black/10 dark:bg-white/15" />
        <MiniReport report={found} />
      </div>

      <button
        onClick={() => setExpanded((v) => !v)}
        className="mt-3 text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
      >
        {expanded ? "Hide" : "Why this score?"}
      </button>

      {expanded && (
        <div className="mt-2 space-y-1 text-xs text-black/70 dark:text-white/70">
          {Object.entries(breakdown).map(([key, info]) => (
            <div key={key} className="flex items-center gap-2">
              <span className="w-36 shrink-0">{COMPONENT_LABELS[key] || key}</span>
              {info.excluded ? (
                <span className="text-black/40 dark:text-white/40">not enough info — excluded</span>
              ) : (
                <div className="flex-1 flex items-center gap-2">
                  <div className="h-1.5 flex-1 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div className="h-full bg-blue-500" style={{ width: `${info.value}%` }} />
                  </div>
                  <span className="tabular-nums w-9 text-right">{info.value}%</span>
                </div>
              )}
            </div>
          ))}
          {itemTypeConflict && (
            <p className="pt-1 text-amber-700 dark:text-amber-400">
              Item types look different, so the score is capped regardless of other signals.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
