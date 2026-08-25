// Pure, dependency-free scoring logic. No I/O here — this file only takes
// plain report objects in and returns numbers/objects out, which makes it
// easy to unit-test (see scripts/matching.selftest.js) independent of
// Next.js, the store, or the HTTP layer.

const {
  ITEM_TYPE_ENTRIES,
  COLOR_ENTRIES,
  LOCATION_GROUPS,
  STOPWORDS,
} = require("./lexicon");

const WEIGHTS = {
  itemType: 0.3,
  text: 0.25,
  color: 0.15,
  location: 0.2,
  time: 0.1,
};

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Cache compiled word-boundary regexes since the lexicons are static.
const ITEM_TYPE_REGEXES = ITEM_TYPE_ENTRIES.map(({ type, kw }) => ({
  type,
  re: new RegExp(`\\b${escapeRegExp(kw)}\\b`, "i"),
}));
const COLOR_REGEXES = COLOR_ENTRIES.map(({ family, w }) => ({
  family,
  re: new RegExp(`\\b${escapeRegExp(w)}\\b`, "i"),
}));

/** Returns a Set of canonical item types mentioned in the given free text. */
function detectItemTypes(text) {
  const found = new Set();
  if (!text) return found;
  for (const { type, re } of ITEM_TYPE_REGEXES) {
    if (re.test(text)) found.add(type);
  }
  return found;
}

/** Returns a Set of canonical color families mentioned in the given text. */
function detectColorFamilies(text) {
  const found = new Set();
  if (!text) return found;
  for (const { family, re } of COLOR_REGEXES) {
    if (re.test(text)) found.add(family);
  }
  return found;
}

function normalizeLocation(text) {
  return (text || "").toLowerCase().trim();
}

function findLocationGroup(loc) {
  const idx = LOCATION_GROUPS.findIndex((group) =>
    group.some((member) => loc.includes(member) || member.includes(loc))
  );
  return idx === -1 ? null : idx;
}

/**
 * Compares two free-text locations. Returns 1 for an (approximate) exact
 * match, 0.6 if they fall in the same curated campus "neighborhood", 0 if
 * they're recognized but unrelated, or null if either side is blank (so
 * missing data doesn't count against a match).
 */
function locationScore(locA, locB) {
  const a = normalizeLocation(locA);
  const b = normalizeLocation(locB);
  if (!a || !b) return null;
  if (a === b || a.includes(b) || b.includes(a)) return 1;
  const groupA = findLocationGroup(a);
  const groupB = findLocationGroup(b);
  if (groupA !== null && groupA === groupB) return 0.6;
  return 0;
}

/**
 * Exponential decay based on days between a lost date and a found date.
 * ~1.0 same day, ~0.37 at a week apart, ~0.13 at two weeks. Returns null if
 * either date is missing/invalid.
 */
function timeProximityScore(lostDate, foundDate) {
  if (!lostDate || !foundDate) return null;
  const a = new Date(lostDate);
  const b = new Date(foundDate);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
  const diffDays = Math.abs((b.getTime() - a.getTime()) / 86400000);
  return Math.exp(-diffDays / 7);
}

function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((tok) => tok.length > 1 && !STOPWORDS.has(tok));
}

/** Jaccard similarity (|A∩B| / |A∪B|) of two token lists, or null if either is empty. */
function jaccardSimilarity(tokensA, tokensB) {
  const a = new Set(tokensA);
  const b = new Set(tokensB);
  if (a.size === 0 || b.size === 0) return null;
  let intersection = 0;
  for (const tok of a) {
    if (b.has(tok)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? null : intersection / union;
}

function setsIntersect(a, b) {
  for (const item of a) {
    if (b.has(item)) return true;
  }
  return false;
}

/**
 * Scores a lost report against a found report. Returns a 0-100 score, a
 * tier label, and a per-component breakdown explaining the score. Any
 * component that can't be evaluated (missing color, missing date, ...) is
 * marked `excluded` and simply left out of the weighted average rather than
 * counted as a mismatch — an incomplete report shouldn't be punished twice.
 */
function scoreMatch(lost, found) {
  const lostText = `${lost.itemName || ""} ${lost.description || ""}`;
  const foundText = `${found.itemName || ""} ${found.description || ""}`;

  const lostTypes = detectItemTypes(lostText);
  const foundTypes = detectItemTypes(foundText);
  const itemTypeValue =
    lostTypes.size === 0 || foundTypes.size === 0
      ? null
      : setsIntersect(lostTypes, foundTypes)
      ? 1
      : 0;

  const lostColors = detectColorFamilies(lost.color);
  const foundColors = detectColorFamilies(found.color);
  const colorValue =
    lostColors.size === 0 || foundColors.size === 0
      ? null
      : setsIntersect(lostColors, foundColors)
      ? 1
      : 0;

  const locationValue = locationScore(lost.location, found.location);
  const timeValue = timeProximityScore(lost.date, found.date);
  const textValue = jaccardSimilarity(tokenize(lostText), tokenize(foundText));

  const components = [
    { key: "itemType", weight: WEIGHTS.itemType, value: itemTypeValue },
    { key: "text", weight: WEIGHTS.text, value: textValue },
    { key: "color", weight: WEIGHTS.color, value: colorValue },
    { key: "location", weight: WEIGHTS.location, value: locationValue },
    { key: "time", weight: WEIGHTS.time, value: timeValue },
  ];

  const available = components.filter((c) => c.value !== null);
  const totalWeight = available.reduce((sum, c) => sum + c.weight, 0);
  let score =
    totalWeight === 0
      ? 0
      : (available.reduce((sum, c) => sum + c.value * c.weight, 0) / totalWeight) * 100;

  // A detected, disjoint item type (e.g. "wallet" vs "backpack") is a strong
  // enough signal on its own that we cap the overall score regardless of how
  // well color/location/time happen to line up.
  const itemTypeConflict = itemTypeValue === 0;
  if (itemTypeConflict) {
    score = Math.min(score, 25);
  }

  score = Math.round(Math.max(0, Math.min(100, score)));

  const tier = score >= 70 ? "strong" : score >= 40 ? "possible" : "unlikely";

  const breakdown = {};
  for (const c of components) {
    breakdown[c.key] =
      c.value === null ? { excluded: true } : { excluded: false, value: Math.round(c.value * 100) };
  }

  return { score, tier, breakdown, itemTypeConflict };
}

module.exports = {
  WEIGHTS,
  detectItemTypes,
  detectColorFamilies,
  locationScore,
  timeProximityScore,
  tokenize,
  jaccardSimilarity,
  scoreMatch,
};
