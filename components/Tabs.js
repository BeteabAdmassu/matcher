"use client";

export default function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex gap-1 border-b border-black/10 dark:border-white/15 mb-6">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`px-4 py-2 text-sm font-medium rounded-t-md transition-colors cursor-pointer ${
            active === tab.id
              ? "bg-black/[.05] dark:bg-white/[.08] border border-b-0 border-black/10 dark:border-white/15 -mb-px"
              : "text-black/60 dark:text-white/60 hover:text-black dark:hover:text-white"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
