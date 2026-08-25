const CATEGORIES = [
  "electronics",
  "bag",
  "wallet",
  "keys",
  "clothing",
  "documents",
  "jewelry",
  "other",
];

function isPlainString(v) {
  return typeof v === "string";
}

/**
 * Validates and normalizes a report submission. Returns { errors } with a
 * field -> message map if anything is wrong, otherwise { data } with the
 * cleaned payload ready to persist.
 */
function validateReportInput(input) {
  const errors = {};
  const raw = input && typeof input === "object" ? input : {};

  const type = raw.type;
  if (type !== "lost" && type !== "found") {
    errors.type = "Type must be either 'lost' or 'found'.";
  }

  const itemName = isPlainString(raw.itemName) ? raw.itemName.trim() : "";
  if (itemName.length < 2) {
    errors.itemName = "Item name must be at least 2 characters.";
  } else if (itemName.length > 120) {
    errors.itemName = "Item name must be under 120 characters.";
  }

  const description = isPlainString(raw.description) ? raw.description.trim() : "";
  if (description.length < 3) {
    errors.description = "Description must be at least 3 characters.";
  } else if (description.length > 1000) {
    errors.description = "Description must be under 1000 characters.";
  }

  let category = isPlainString(raw.category) ? raw.category.trim().toLowerCase() : "other";
  if (!CATEGORIES.includes(category)) category = "other";

  const color = isPlainString(raw.color) ? raw.color.trim().slice(0, 200) : "";
  const location = isPlainString(raw.location) ? raw.location.trim().slice(0, 200) : "";
  const reporterName = isPlainString(raw.reporterName) ? raw.reporterName.trim().slice(0, 200) : "";
  const reporterContact = isPlainString(raw.reporterContact)
    ? raw.reporterContact.trim().slice(0, 200)
    : "";

  let date = null;
  if (isPlainString(raw.date) && raw.date.trim() !== "") {
    const parsed = new Date(raw.date);
    if (Number.isNaN(parsed.getTime())) {
      errors.date = "Date is not valid.";
    } else {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (parsed.getTime() > today.getTime()) {
        errors.date = "Date can't be in the future.";
      } else {
        date = raw.date.trim();
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    data: {
      type,
      itemName,
      category,
      color,
      description,
      location,
      date,
      reporterName,
      reporterContact,
    },
  };
}

module.exports = { CATEGORIES, validateReportInput };
