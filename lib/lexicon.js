// Hand-built lexicons used by the matcher. Kept small and readable on purpose:
// this is a rule-based scorer, not an ML model. See README for what a
// production version would swap in instead (embeddings, geocoding, etc).

// Canonical item "types". Free-text item names/descriptions are scanned for
// these keywords so a lost report and a found report can be compared on
// *what the thing is*, not just on shared words in a sentence.
// Order within each list doesn't matter; longer/more specific phrases are
// tried before shorter ones (see ITEM_TYPE_ENTRIES sort below) so "water
// bottle" wins over a bare "bottle" match, etc.
const ITEM_TYPES = {
  earbuds: ["airpod", "airpods", "earbud", "earbuds", "earpiece", "earpods", "ear buds"],
  headphones: ["headphone", "headphones", "headset"],
  phone: ["phone", "iphone", "smartphone", "android phone"],
  laptop: ["laptop", "macbook", "notebook computer", "chromebook"],
  charger: ["charger", "charging cable", "power bank", "powerbank", "adapter"],
  backpack: ["backpack", "bookbag", "book bag", "rucksack", "knapsack"],
  handbag: ["handbag", "purse", "tote bag", "tote"],
  wallet: ["wallet", "billfold"],
  keys: ["keychain", "key fob", "keys", "key ring"],
  idcard: ["id card", "student id", "id badge", "identity card", "campus card"],
  bottle: ["water bottle", "bottle", "flask", "thermos"],
  umbrella: ["umbrella"],
  glasses: ["sunglasses", "glasses", "spectacles", "eyeglasses"],
  jacket: ["jacket", "coat", "hoodie", "sweater", "sweatshirt"],
  book: ["textbook", "book"],
  calculator: ["calculator"],
  jewelry: ["ring", "necklace", "bracelet", "watch"],
  documents: ["document", "folder", "paperwork", "transcript"],
};

// Flat list of {type, kw} pairs, longest keyword first so more specific
// phrases are matched before generic substrings.
const ITEM_TYPE_ENTRIES = Object.entries(ITEM_TYPES)
  .flatMap(([type, keywords]) => keywords.map((kw) => ({ type, kw })))
  .sort((a, b) => b.kw.length - a.kw.length);

// Color families. "dark"/"light" are treated as modifiers that bias toward
// black/white so "dark earbud case" can still line up with "black AirPods
// case" (the example pair from the brief).
const COLOR_FAMILIES = {
  black: ["black", "dark", "charcoal", "ebony", "jet black"],
  white: ["white", "cream", "ivory", "light"],
  grey: ["grey", "gray", "silver"],
  brown: ["brown", "tan", "beige", "khaki"],
  blue: ["blue", "navy", "teal", "turquoise"],
  red: ["red", "maroon", "crimson"],
  green: ["green", "olive"],
  yellow: ["yellow", "gold"],
  pink: ["pink", "magenta", "rose"],
  purple: ["purple", "violet", "lavender"],
  orange: ["orange"],
  multicolor: ["multicolor", "multi-color", "colorful", "patterned", "rainbow"],
};

const COLOR_ENTRIES = Object.entries(COLOR_FAMILIES)
  .flatMap(([family, words]) => words.map((w) => ({ family, w })))
  .sort((a, b) => b.w.length - a.w.length);

// Campus location "neighborhoods" for the demo. Locations in the same group
// are treated as plausibly near each other (e.g. a coffee shop next to the
// cafeteria); locations in different groups are treated as unrelated.
const LOCATION_GROUPS = [
  ["cafeteria", "coffee shop", "student center", "food court", "dining hall"],
  ["library", "library entrance", "study hall", "reading room"],
  ["gym", "fitness center", "sports complex", "football field", "stadium", "track"],
  ["parking lot", "parking garage", "parking structure"],
  ["dorm", "dormitory", "residence hall", "housing"],
  ["lecture hall", "classroom", "auditorium", "science building", "engineering building"],
  ["bus stop", "shuttle stop", "main gate", "campus entrance"],
];

// Suggested locations for the UI's <datalist>, flattened for convenience.
const KNOWN_LOCATIONS = LOCATION_GROUPS.flat();

const STOPWORDS = new Set([
  "a", "an", "the", "is", "was", "were", "be", "been", "i", "my", "me", "it",
  "its", "this", "that", "these", "those", "and", "or", "but", "of", "in",
  "on", "at", "near", "by", "beside", "around", "to", "from", "with", "for",
  "lost", "found", "item", "report", "yesterday", "today", "morning",
  "afternoon", "evening", "night", "week", "weeks", "day", "days", "ago",
  "last", "containing", "contains", "have", "has", "had", "am", "are",
]);

module.exports = {
  ITEM_TYPE_ENTRIES,
  COLOR_ENTRIES,
  LOCATION_GROUPS,
  KNOWN_LOCATIONS,
  STOPWORDS,
};
