"use client";

export default function StrudTrackLogo({ variant = "light", size = "md" }) {
  const sizes = {
    sm: { text: "text-base" },
    md: { text: "text-xl" },
    lg: { text: "text-2xl" },
  };
  const s = sizes[size] || sizes.md;
  const textColor = variant === "light" ? "text-white" : "text-slate-900";
  const accentColor = variant === "light" ? "text-green-300" : "text-green-600";
  return (
    <div className="inline-flex items-center gap-2.5">
      <span className={`${s.text} font-bold tracking-tight ${textColor}`}>
        Strud<span className={accentColor}>Track</span>
      </span>
    </div>
  );
}
