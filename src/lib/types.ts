export type Status = "deployed" | "available" | "drafting" | "gap" | "watch";

export const statusMeta: Record<
  Status,
  { label: string; blurb: string; className: string }
> = {
  deployed: {
    label: "Deployed",
    blurb: "On by default in mainstream stacks. You may already have it.",
    className: "st-deployed",
  },
  available: {
    label: "Available",
    blurb: "Standards and shipping implementations exist. Opt-in, often vendor-dependent.",
    className: "st-available",
  },
  drafting: {
    label: "Drafting",
    blurb: "Standards work is open and moving. Pilot now, but expect wire-format changes.",
    className: "st-drafting",
  },
  gap: {
    label: "Gap",
    blurb: "No interoperable NIST-standard path yet. Plan a compensating control.",
    className: "st-gap",
  },
  watch: {
    label: "Watch",
    blurb: "Research, non-NIST, or structurally hard. Do not bet a migration on it yet.",
    className: "st-watch",
  },
};

export type LayerId =
  | "silicon"
  | "host"
  | "transport"
  | "naming"
  | "comms"
  | "identity"
  | "data"
  | "supply"
  | "ledger";

export interface Layer {
  id: LayerId;
  name: string;
  index: string;
  blurb: string;
  color: string;
}

export const layers: Layer[] = [
  {
    id: "silicon",
    name: "Silicon & firmware",
    index: "00",
    blurb: "The trust anchor everything else inherits. Hardest to change, longest to live.",
    color: "var(--risk)",
  },
  {
    id: "host",
    name: "Host & runtime",
    index: "01",
    blurb: "Operating systems, shells, disks, secrets and the code that boots them.",
    color: "var(--sig)",
  },
  {
    id: "transport",
    name: "Transport & network",
    index: "02",
    blurb: "The wires: TLS, IPsec, MACsec, radio links. Where harvest-now-decrypt-later lands.",
    color: "var(--kem)",
  },
  {
    id: "naming",
    name: "Naming & trust",
    index: "03",
    blurb: "DNS, routing and certificates. Integrity services with very long memories.",
    color: "var(--threat)",
  },
  {
    id: "comms",
    name: "Messaging & media",
    index: "04",
    blurb: "Conversations, mail, calls and the metadata around them.",
    color: "var(--kem)",
  },
  {
    id: "identity",
    name: "Identity & access",
    index: "05",
    blurb: "Who you are, what you hold, and how you prove it a decade from now.",
    color: "var(--sig)",
  },
  {
    id: "data",
    name: "Data & storage",
    index: "06",
    blurb: "Objects, backups, archives and enclaves. The longest confidentiality clocks.",
    color: "var(--sym)",
  },
  {
    id: "supply",
    name: "Supply chain & platform",
    index: "07",
    blurb: "Build systems, artifacts, clusters and models. Trust that is inherited at deploy time.",
    color: "var(--threat)",
  },
  {
    id: "ledger",
    name: "Ledgers & long-lived records",
    index: "08",
    blurb: "Immutability turns a signature migration into an archaeology problem.",
    color: "var(--risk)",
  },
];

export interface Domain {
  slug: string;
  name: string;
  short: string;
  layer: LayerId;
  glyph: string;
  status: Status;
  statusNote: string;
  exposure: "confidentiality" | "authenticity" | "both";
  urgency: 1 | 2 | 3;
  shelfLife: string;
  headline: string;
  threat: string;
  today: string;
  steps: string[];
  verify?: { lang: string; caption: string; code: string };
  reality: string;
  tools: string[];
  standards: string[];
  related: string[];
}

export const domains: Domain[] = [];
