"use client";

import { CATEGORY_LABELS, formatDate } from "@/lib/labels";

export default function ReportCard({ report, onToggleStatus, onDelete }) {
  const isResolved = report.status === "resolved";

  return (
    <div
      className={`rounded-lg border border-black/10 dark:border-white/15 p-4 ${
        isResolved ? "opacity-50" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-medium">{report.itemName}</h3>
        <span
          className={`shrink-0 text-xs px-2 py-0.5 rounded-full ${
            isResolved
              ? "bg-black/10 dark:bg-white/10"
              : report.type === "lost"
              ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
              : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
          }`}
        >
          {isResolved ? "resolved" : report.type}
        </span>
      </div>

      <p className="text-sm text-black/70 dark:text-white/70 mt-1">{report.description}</p>

      <dl className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1 text-xs text-black/60 dark:text-white/60">
        <div>
          <dt className="inline font-medium">Category: </dt>
          <dd className="inline">{CATEGORY_LABELS[report.category] || report.category}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Color: </dt>
          <dd className="inline">{report.color || "—"}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Location: </dt>
          <dd className="inline">{report.location || "—"}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Date: </dt>
          <dd className="inline">{formatDate(report.date)}</dd>
        </div>
      </dl>

      {(report.reporterName || report.reporterContact) && (
        <p className="mt-2 text-xs text-black/50 dark:text-white/50">
          Reported by {report.reporterName || "anonymous"}
          {report.reporterContact ? ` · ${report.reporterContact}` : ""}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <button
          onClick={() => onToggleStatus(report, isResolved ? "open" : "resolved")}
          className="text-xs rounded-md border border-black/15 dark:border-white/20 px-2 py-1 hover:bg-black/[.04] dark:hover:bg-white/[.08] cursor-pointer"
        >
          {isResolved ? "Reopen" : "Mark resolved"}
        </button>
        <button
          onClick={() => onDelete(report)}
          className="text-xs rounded-md border border-black/15 dark:border-white/20 px-2 py-1 hover:bg-red-50 dark:hover:bg-red-950 hover:border-red-300 cursor-pointer"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
