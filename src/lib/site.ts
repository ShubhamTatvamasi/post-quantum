export const site = {
  name: "Post-Quantum Atlas",
  short: "PQ Atlas",
  tagline: "Every lock. Every layer. Every deadline.",
  description:
    "A visual field guide to post-quantum cryptography: the NIST standards, the protocols that carry them, and every place in the stack that has to change.",
  updated: "December 2026",
  edition: "2026.12",
  live: "https://shubhamtatvamasi.com/post-quantum/",
  repo: "https://github.com/ShubhamTatvamasi/post-quantum",
};

// Reference year for edition-specific timelines; update alongside site.updated/edition.
export const currentYear = 2026;

export function url(path = "/"): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  if (path === "/") return `${base}/`;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export const nav = [
  { href: "/atlas/", label: "Atlas", note: "every domain" },
  { href: "/algorithms/", label: "Algorithms", note: "the NIST shelf" },
  { href: "/lab/", label: "Lab", note: "run a handshake" },
  { href: "/planner/", label: "Planner", note: "your deadline" },
  { href: "/timeline/", label: "Timeline", note: "1994 → 2035" },
];

export const learn = [
  { href: "/threat/", label: "The threat", note: "Shor, Grover, HNDL" },
  { href: "/paths/", label: "Learning paths", note: "start with your role" },
  { href: "/glossary/", label: "Glossary", note: "every term" },
  { href: "/sizes/", label: "Size explorer", note: "compare every byte" },
  { href: "/review/", label: "Review", note: "flashcards" },
  { href: "/cheatsheet/", label: "Cheat sheet", note: "numbers and commands" },
];
