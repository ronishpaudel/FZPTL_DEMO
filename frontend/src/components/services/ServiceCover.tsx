import { useState } from "react";
import { ShieldCheck } from "lucide-react";

interface ServiceVisualSpec {
  src: string;
  alt: string;
  accentLabel: string;
}

const categoryVisualMap: Array<{ keywords: string[]; spec: ServiceVisualSpec }> = [
  {
    keywords: ["clean", "sanit", "house", "office"],
    spec: {
      src: "/images/services/home-cleaning.jpg",
      alt: "Freshly cleaned living room and kitchen workspace",
      accentLabel: "Sanitized & Insured",
    },
  },
  {
    keywords: ["plumb", "pipe", "leak", "water", "heater", "drain"],
    spec: {
      src: "/images/services/plumbing.jpg",
      alt: "Modern plumbing fixture and repair tools",
      accentLabel: "Licensed Technician",
    },
  },
  {
    keywords: ["electr", "panel", "circuit", "wiring", "audit"],
    spec: {
      src: "/images/services/electrical.jpg",
      alt: "Organized residential electrical panel and testing meter",
      accentLabel: "Safety Certified",
    },
  },
  {
    keywords: ["it", "laptop", "wifi", "wi-fi", "network", "tech", "malware"],
    spec: {
      src: "/images/services/it-support.jpg",
      alt: "Laptop and home network router on a clean desk",
      accentLabel: "Diagnostic Checklist",
    },
  },
  {
    keywords: ["hvac", "ac", "air", "cooling", "filter"],
    spec: {
      src: "/images/services/hvac.jpg",
      alt: "Modern wall-mounted split air conditioner in a bright room",
      accentLabel: "Performance Checked",
    },
  },
];

export function resolveServiceVisual(category: string, name?: string): ServiceVisualSpec | null {
  const haystack = `${category} ${name ?? ""}`.toLowerCase();
  const matched = categoryVisualMap.find((entry) =>
    entry.keywords.some((kw) => haystack.includes(kw)),
  );
  return matched ? matched.spec : null;
}

export function ServiceCover({
  category,
  name,
  className = "aspect-[16/9]",
  compact = false,
}: {
  category: string;
  name: string;
  className?: string;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const visual = resolveServiceVisual(category, name);

  if (!visual || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#EFECE4] via-[#F7F6F2] to-[#E4F1EE] border-b border-[#E4E2DC] flex items-end p-4 ${className}`}
      >
        <div className="flex items-center gap-2 text-xs font-medium text-[#0F766E]">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{category}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#ECEAE3] ${className}`}>
      <img
        src={visual.src}
        alt={visual.alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      {!compact && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#141413]/45 to-transparent" />
      )}
    </div>
  );
}
