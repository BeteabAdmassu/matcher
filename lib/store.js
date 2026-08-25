// Minimal JSON-file-backed persistence. Good enough for a single-instance
// demo; a real deployment would use a real database (see README).

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "reports.json");
const SEED_FILE = path.join(DATA_DIR, "reports.seed.json");

let cache = null;

function load() {
  if (cache) return cache;

  if (fs.existsSync(DATA_FILE)) {
    cache = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
    return cache;
  }

  if (fs.existsSync(SEED_FILE)) {
    cache = JSON.parse(fs.readFileSync(SEED_FILE, "utf-8"));
  } else {
    cache = [];
  }
  persist();
  return cache;
}

function persist() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(cache, null, 2), "utf-8");
}

function listReports({ type, status } = {}) {
  let reports = load();
  if (type) reports = reports.filter((r) => r.type === type);
  if (status) reports = reports.filter((r) => r.status === status);
  return [...reports].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

function getReport(id) {
  return load().find((r) => r.id === id) || null;
}

function createReport(data) {
  const reports = load();
  const report = {
    id: crypto.randomUUID(),
    ...data,
    status: "open",
    createdAt: new Date().toISOString(),
  };
  reports.push(report);
  persist();
  return report;
}

function updateReportStatus(id, status) {
  const reports = load();
  const report = reports.find((r) => r.id === id);
  if (!report) return null;
  report.status = status;
  persist();
  return report;
}

function deleteReport(id) {
  const reports = load();
  const idx = reports.findIndex((r) => r.id === id);
  if (idx === -1) return false;
  reports.splice(idx, 1);
  persist();
  return true;
}

module.exports = {
  listReports,
  getReport,
  createReport,
  updateReportStatus,
  deleteReport,
};
