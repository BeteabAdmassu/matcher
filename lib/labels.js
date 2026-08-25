// Small display-label helpers shared by client components.

const CATEGORY_LABELS = {
  electronics: "Electronics",
  bag: "Bag / Backpack",
  wallet: "Wallet",
  keys: "Keys",
  clothing: "Clothing",
  documents: "Documents",
  jewelry: "Jewelry",
  other: "Other",
};

const COMPONENT_LABELS = {
  itemType: "Item type",
  text: "Description wording",
  color: "Color",
  location: "Location",
  time: "Timing",
};

function formatDate(iso) {
  if (!iso) return "Unknown date";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

module.exports = { CATEGORY_LABELS, COMPONENT_LABELS, formatDate };
