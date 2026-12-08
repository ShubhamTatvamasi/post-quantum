import { domains } from "@/data/domains";
import { algorithms } from "@/data/algorithms";
import { glossary } from "@/data/glossary";
import { timeline, timelineEventId } from "@/data/timeline";
import { slugify } from "@/lib/slug";
import { layers } from "@/lib/types";

export interface SearchItem {
  title: string;
  kind: "Domain" | "Algorithm" | "Term" | "Page" | "Date";
  href: string;
  text: string;
  tag?: string;
}

export interface SearchResults {
  items: SearchItem[];
  total: number;
}

const pages: SearchItem[] = [
  {
    title: "The Atlas",
    kind: "Page",
    href: "/atlas/",
    text: "Every domain in the stack: silicon, host, transport, naming, messaging, identity, data, supply chain, ledgers.",
    tag: "map",
  },
  {
    title: "The NIST shelf",
    kind: "Page",
    href: "/algorithms/",
    text: "ML-KEM, ML-DSA, SLH-DSA, FN-DSA, HQC, LMS and XMSS compared by size, speed and status.",
    tag: "algorithms",
  },
  {
    title: "The handshake lab",
    kind: "Page",
    href: "/lab/",
    text: "Step through ML-KEM encapsulation and ML-DSA signing, with byte counts and a hybrid combiner.",
    tag: "interactive",
  },
  {
    title: "Migration planner",
    kind: "Page",
    href: "/planner/",
    text: "Use Mosca's inequality with your own data lifetime, migration speed and Q-day estimate.",
    tag: "interactive",
  },
  {
    title: "The deadline wall",
    kind: "Page",
    href: "/timeline/",
    text: "NIST, CNSA 2.0, UK and EU timelines from Shor to 2035.",
    tag: "policy",
  },
  {
    title: "The threat model",
    kind: "Page",
    href: "/threat/",
    text: "Shor, Grover, harvest now decrypt later, and the difference between confidentiality and authenticity risk.",
    tag: "threat",
  },
  {
    title: "Size explorer",
    kind: "Page",
    href: "/sizes/",
    text: "Compare key, ciphertext and signature sizes across post-quantum and classical algorithms.",
    tag: "data",
  },
  {
    title: "Glossary",
    kind: "Page",
    href: "/glossary/",
    text: "Every term on the site, from CRQC to implicit rejection to X-Wing.",
    tag: "reference",
  },
  {
    title: "Learning paths",
    kind: "Page",
    href: "/paths/",
    text: "Curated routes for executives, engineers, builders, cryptographers and compliance teams.",
    tag: "learning",
  },
  {
    title: "Review",
    kind: "Page",
    href: "/review/",
    text: "Flashcards for every chapter and protocol.",
    tag: "learning",
  },
  {
    title: "Cheat sheet",
    kind: "Page",
    href: "/cheatsheet/",
    text: "Sizes, dates, verification commands and the questions to ask vendors.",
    tag: "reference",
  },
];

export const searchIndex: SearchItem[] = [
  ...pages,
  ...domains.map((d) => ({
    title: d.name,
    kind: "Domain" as const,
    href: `/atlas/${d.slug}/`,
    text: [
      d.short,
      d.statusNote,
      d.headline,
      d.threat,
      d.today,
      ...d.steps,
      d.reality,
      d.verify?.caption,
      d.verify?.code,
      layers.find((item) => item.id === d.layer)?.name ?? d.layer,
      d.tools.map((tool) => algorithms.find((a) => a.id === tool)?.name ?? tool).join(" "),
      d.standards.join(" "),
    ].filter(Boolean).join(" "),
    tag: d.status,
  })),
  ...algorithms.map((a) => ({
    title: a.name,
    kind: "Algorithm" as const,
    href: `/algorithms/${a.id}/`,
    text: `${a.aka} ${a.summary} ${a.family} ${a.useCases.join(" ")}`,
    tag: a.standard,
  })),
  ...glossary.map((g) => ({
    title: g.term,
    kind: "Term" as const,
    href: `/glossary/#${slugify(g.term)}`,
    text: `${g.short} ${g.body}`,
    tag: g.group,
  })),
  ...timeline.map((t) => ({
    title: `${t.year} · ${t.title}`,
    kind: "Date" as const,
    href: `/timeline/#${timelineEventId(t)}`,
    text: `${t.date} ${t.body} ${t.tag ?? ""}`,
    tag: t.kind,
  })),
];

export function search(query: string, limit = 22): SearchResults {
  const q = query.trim().toLowerCase();
  if (!q) return { items: [], total: 0 };
  const tokens = q.split(/\s+/).filter(Boolean);
  const scored = searchIndex
    .map((item) => {
      const title = item.title.toLowerCase();
      const text = item.text.toLowerCase();
      const tag = (item.tag ?? "").toLowerCase();
      const haystack = `${title} ${text} ${tag}`;
      if (!tokens.every((token) => haystack.includes(token))) return { item, score: 0 };

      let score = 0;
      if (title === q) score += 120;
      if (title.startsWith(q)) score += 60;
      if (title.includes(q)) score += 35;
      if (text.includes(q)) score += 12;
      if (tag.includes(q)) score += 8;
      for (const t of tokens) {
        if (title.includes(t)) score += 16;
        if (text.includes(t)) score += 4;
        if (tag.includes(t)) score += 3;
      }
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return {
    items: scored.slice(0, limit).map((s) => s.item),
    total: scored.length,
  };
}
