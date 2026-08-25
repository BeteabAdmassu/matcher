"use client";

import { useState } from "react";
import { CATEGORIES } from "@/lib/validation";
import { KNOWN_LOCATIONS } from "@/lib/lexicon";
import { CATEGORY_LABELS } from "@/lib/labels";

const EMPTY_FORM = {
  type: "lost",
  itemName: "",
  category: "other",
  color: "",
  location: "",
  date: "",
  description: "",
  reporterName: "",
  reporterContact: "",
};

export default function ReportForm({ onSubmit }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    setSuccessMessage("");
    try {
      const result = await onSubmit(form);
      if (result.errors) {
        setErrors(result.errors);
      } else {
        setSuccessMessage(
          `${form.type === "lost" ? "Lost" : "Found"} report submitted. Check the Matches tab for potential hits.`
        );
        setForm({ ...EMPTY_FORM, type: form.type });
      }
    } finally {
      setSubmitting(false);
    }
  }

  const field = "block w-full rounded-md border border-black/15 dark:border-white/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-blue-500";
  const label = "block text-sm font-medium mb-1";
  const errorText = "mt-1 text-xs text-red-600 dark:text-red-400";

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-5">
      <div>
        <span className={label}>Report type</span>
        <div className="flex gap-4 mt-1">
          {["lost", "found"].map((t) => (
            <label key={t} className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="radio"
                name="type"
                value={t}
                checked={form.type === t}
                onChange={() => update("type", t)}
              />
              {t === "lost" ? "I lost something" : "I found something"}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className={label} htmlFor="itemName">
          Item name
        </label>
        <input
          id="itemName"
          className={field}
          placeholder="e.g. Black AirPods case"
          value={form.itemName}
          onChange={(e) => update("itemName", e.target.value)}
        />
        {errors.itemName && <p className={errorText}>{errors.itemName}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={label} htmlFor="category">
            Category
          </label>
          <select
            id="category"
            className={field}
            value={form.category}
            onChange={(e) => update("category", e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c] || c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="color">
            Color
          </label>
          <input
            id="color"
            className={field}
            placeholder="e.g. black, dark, blue"
            value={form.color}
            onChange={(e) => update("color", e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={label} htmlFor="location">
            Location
          </label>
          <input
            id="location"
            list="known-locations"
            className={field}
            placeholder="e.g. library entrance"
            value={form.location}
            onChange={(e) => update("location", e.target.value)}
          />
          <datalist id="known-locations">
            {KNOWN_LOCATIONS.map((loc) => (
              <option key={loc} value={loc} />
            ))}
          </datalist>
        </div>
        <div>
          <label className={label} htmlFor="date">
            Date {form.type === "lost" ? "lost" : "found"}
          </label>
          <input
            id="date"
            type="date"
            className={field}
            value={form.date}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => update("date", e.target.value)}
          />
          {errors.date && <p className={errorText}>{errors.date}</p>}
        </div>
      </div>

      <div>
        <label className={label} htmlFor="description">
          Description
        </label>
        <textarea
          id="description"
          className={field}
          rows={4}
          placeholder="Describe the item and the circumstances in a sentence or two."
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
        />
        {errors.description && <p className={errorText}>{errors.description}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={label} htmlFor="reporterName">
            Your name <span className="text-black/40 dark:text-white/40">(optional)</span>
          </label>
          <input
            id="reporterName"
            className={field}
            value={form.reporterName}
            onChange={(e) => update("reporterName", e.target.value)}
          />
        </div>
        <div>
          <label className={label} htmlFor="reporterContact">
            Contact info <span className="text-black/40 dark:text-white/40">(optional)</span>
          </label>
          <input
            id="reporterContact"
            className={field}
            placeholder="email or phone"
            value={form.reporterContact}
            onChange={(e) => update("reporterContact", e.target.value)}
          />
        </div>
      </div>

      {errors.type && <p className={errorText}>{errors.type}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-md bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
      >
        {submitting ? "Submitting..." : `Submit ${form.type} report`}
      </button>

      {successMessage && <p className="text-sm text-green-600 dark:text-green-400">{successMessage}</p>}
    </form>
  );
}
