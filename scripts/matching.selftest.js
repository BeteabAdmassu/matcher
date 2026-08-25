// Standalone sanity checks for the matching algorithm. No test framework —
// just plain assertions, run with: node scripts/matching.selftest.js
const assert = require("assert");
const { scoreMatch } = require("../lib/matching");

function report(overrides) {
  return {
    itemName: "",
    description: "",
    color: "",
    location: "",
    date: null,
    ...overrides,
  };
}

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

// 1. The brief's backpack/library example should be a strong match.
const lostBackpack = report({
  itemName: "Black backpack",
  description: "Black backpack containing a laptop charger. Lost around the library on Monday afternoon.",
  color: "black",
  location: "library",
  date: "2026-08-03",
});
const foundBackpackLibrary = report({
  itemName: "Dark-colored backpack",
  description: "Dark-colored backpack found near the library entrance Monday evening.",
  color: "dark",
  location: "library entrance",
  date: "2026-08-03",
});
check("backpack near library scores Strong", () => {
  const result = scoreMatch(lostBackpack, foundBackpackLibrary);
  assert.strictEqual(result.tier, "strong", `expected strong, got ${result.tier} (${result.score})`);
  assert.ok(result.score >= 70, `expected score >= 70, got ${result.score}`);
});

// 2. The football-field / two-weeks-later variant should score clearly lower
// than the same-day library match, and should not be a Strong match — the
// brief frames this pair as ambiguous ("may or may not be a good match"),
// not a confident non-match, so we assert relative ordering rather than a
// specific tier.
const foundBackpackField = report({
  itemName: "Black backpack",
  description: "Black backpack found at the football field, about two weeks after it would have been lost.",
  color: "black",
  location: "football field",
  date: "2026-08-17",
});
check("backpack at football field two weeks later scores lower and isn't Strong", () => {
  const strongResult = scoreMatch(lostBackpack, foundBackpackLibrary);
  const fieldResult = scoreMatch(lostBackpack, foundBackpackField);
  assert.notStrictEqual(fieldResult.tier, "strong", `expected not strong, got ${fieldResult.tier}`);
  assert.ok(
    fieldResult.score < strongResult.score,
    `expected field score (${fieldResult.score}) < library score (${strongResult.score})`
  );
});

// 3. AirPods case / earbud case example should also be a strong match.
const lostAirpods = report({
  itemName: "Black AirPods case",
  description: "I lost my black AirPods case yesterday near the cafeteria.",
  color: "black",
  location: "cafeteria",
  date: "2026-08-24",
});
const foundEarbuds = report({
  itemName: "Dark wireless earbud case",
  description: "Found a dark wireless earbud case beside the coffee shop.",
  color: "dark",
  location: "coffee shop",
  date: "2026-08-24",
});
check("AirPods case / earbud case scores Strong", () => {
  const result = scoreMatch(lostAirpods, foundEarbuds);
  assert.strictEqual(result.tier, "strong", `expected strong, got ${result.tier} (${result.score})`);
});

// 4. A detected item-type conflict (wallet vs. backpack) must cap the score
// even when color, location, and date all line up perfectly.
const lostWallet = report({
  itemName: "Black wallet",
  description: "Black wallet with a student ID and some cash inside. Lost near the library on Monday afternoon.",
  color: "black",
  location: "library",
  date: "2026-08-03",
});
check("item-type conflict caps the score despite matching color/location/date", () => {
  const result = scoreMatch(lostWallet, foundBackpackLibrary);
  assert.ok(result.itemTypeConflict, "expected itemTypeConflict to be true");
  assert.ok(result.score <= 25, `expected score <= 25, got ${result.score}`);
});

// 5. Missing optional fields (no color, no date) should not crash and
// should not be treated as a mismatch — they're simply excluded.
check("missing optional fields are excluded, not penalized, and don't throw", () => {
  const sparse = report({ itemName: "Backpack", description: "A backpack I found somewhere on campus." });
  const result = scoreMatch(lostBackpack, sparse);
  assert.ok(result.breakdown.color.excluded, "expected color to be excluded");
  assert.ok(result.breakdown.time.excluded, "expected time to be excluded");
  assert.ok(Number.isFinite(result.score));
});

console.log(`\n${passed} checks passed.`);
