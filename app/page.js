"use client";

import { useCallback, useEffect, useState } from "react";
import Tabs from "@/components/Tabs";
import ReportForm from "@/components/ReportForm";
import ReportCard from "@/components/ReportCard";
import MatchCard from "@/components/MatchCard";

const TABS = [
  { id: "submit", label: "Submit report" },
  { id: "browse", label: "Browse reports" },
  { id: "matches", label: "Matches" },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState("submit");
  const [reports, setReports] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showWeak, setShowWeak] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [reportsRes, matchesRes] = await Promise.all([
        fetch("/api/reports"),
        fetch("/api/matches"),
      ]);
      if (!reportsRes.ok || !matchesRes.ok) throw new Error("Request failed");
      setReports(await reportsRes.json());
      setMatches(await matchesRes.json());
    } catch {
      setError("Couldn't load data. Try refreshing the page.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial data load on mount; setState happens inside the async refresh(),
    // not synchronously in the effect body, so this is the standard fetch-on-mount pattern.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  async function handleSubmit(form) {
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const body = await res.json();
    if (!res.ok) return body;
    await refresh();
    return {};
  }

  async function handleToggleStatus(report, status) {
    await fetch(`/api/reports/${report.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await refresh();
  }

  async function handleDelete(report) {
    if (!confirm(`Delete this ${report.type} report for "${report.itemName}"?`)) return;
    await fetch(`/api/reports/${report.id}`, { method: "DELETE" });
    await refresh();
  }

  const lostReports = reports.filter((r) => r.type === "lost");
  const foundReports = reports.filter((r) => r.type === "found");
  const visibleMatches = matches.filter((m) => showWeak || m.tier !== "unlikely");

  return (
    <div className="max-w-5xl w-full mx-auto px-6 py-10 flex-1">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold">Lost &amp; Found Matcher</h1>
        <p className="text-sm text-black/60 dark:text-white/60 mt-1">
          Submit lost and found reports, then let the matcher suggest which ones might be the same item.
        </p>
      </header>

      <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {error && <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>}
      {loading && reports.length === 0 && !error && (
        <p className="text-sm text-black/50 dark:text-white/50">Loading…</p>
      )}

      {activeTab === "submit" && <ReportForm onSubmit={handleSubmit} />}

      {activeTab === "browse" && !loading && (
        <div className="grid md:grid-cols-2 gap-8">
          <section>
            <h2 className="font-medium mb-3">
              Lost reports <span className="text-black/40 dark:text-white/40">({lostReports.length})</span>
            </h2>
            <div className="space-y-3">
              {lostReports.length === 0 && (
                <p className="text-sm text-black/50 dark:text-white/50">No lost reports yet.</p>
              )}
              {lostReports.map((r) => (
                <ReportCard key={r.id} report={r} onToggleStatus={handleToggleStatus} onDelete={handleDelete} />
              ))}
            </div>
          </section>
          <section>
            <h2 className="font-medium mb-3">
              Found reports{" "}
              <span className="text-black/40 dark:text-white/40">({foundReports.length})</span>
            </h2>
            <div className="space-y-3">
              {foundReports.length === 0 && (
                <p className="text-sm text-black/50 dark:text-white/50">No found reports yet.</p>
              )}
              {foundReports.map((r) => (
                <ReportCard key={r.id} report={r} onToggleStatus={handleToggleStatus} onDelete={handleDelete} />
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === "matches" && !loading && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-black/60 dark:text-white/60">
              {visibleMatches.length} of {matches.length} potential pairing{matches.length === 1 ? "" : "s"} shown,
              ranked by score.
            </p>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={showWeak} onChange={(e) => setShowWeak(e.target.checked)} />
              Show unlikely matches
            </label>
          </div>

          {matches.length === 0 && (
            <p className="text-sm text-black/50 dark:text-white/50">
              No open lost and found reports to compare yet. Submit some reports first.
            </p>
          )}
          {matches.length > 0 && visibleMatches.length === 0 && (
            <p className="text-sm text-black/50 dark:text-white/50">
              No strong or possible matches right now. Toggle &quot;Show unlikely matches&quot; to see everything.
            </p>
          )}

          <div className="space-y-4">
            {visibleMatches.map((m) => (
              <MatchCard key={`${m.lost.id}:${m.found.id}`} match={m} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
