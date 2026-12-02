import { slugify } from "@/lib/slug";

export type EventKind = "standard" | "policy" | "deploy" | "research";

export interface TimelineEvent {
  date: string;
  year: number;
  kind: EventKind;
  title: string;
  body: string;
  tag?: string;
}

export function timelineEventId(event: Pick<TimelineEvent, "date" | "title">) {
  return `ev-${event.date}-${slugify(event.title)}`;
}

export const kindMeta: Record<EventKind, { label: string; color: string }> = {
  standard: { label: "Standard", color: "var(--kem)" },
  policy: { label: "Policy", color: "var(--sig)" },
  deploy: { label: "Deployment", color: "var(--sym)" },
  research: { label: "Research", color: "var(--threat)" },
};

export const timeline: TimelineEvent[] = [
  {
    date: "1994",
    year: 1994,
    kind: "research",
    title: "Shor's algorithm",
    body: "Peter Shor shows that a quantum computer can factor integers and solve discrete logarithms in polynomial time. Every RSA, Diffie-Hellman and elliptic-curve system becomes a countdown.",
    tag: "The threat",
  },
  {
    date: "2016-04",
    year: 2016,
    kind: "standard",
    title: "NIST calls for post-quantum proposals",
    body: "NIST opens a public competition for quantum-resistant key establishment and signatures, modeled on the AES and SHA-3 processes.",
    tag: "NIST PQC",
  },
  {
    date: "2017-11",
    year: 2017,
    kind: "standard",
    title: "69 submissions arrive",
    body: "The first round begins with 69 candidate schemes from teams around the world. The field will be narrowed over three rounds and several years.",
    tag: "NIST PQC",
  },
  {
    date: "2020-10",
    year: 2020,
    kind: "standard",
    title: "SP 800-208 approves LMS and XMSS",
    body: "NIST approves stateful hash-based signatures for firmware and code signing. These remain the most conservative post-quantum signatures available and are later named in CNSA 2.0.",
    tag: "Firmware",
  },
  {
    date: "2022-04",
    year: 2022,
    kind: "deploy",
    title: "OpenSSH 9.0 turns on hybrid key exchange",
    body: "sntrup761x25519-sha512 becomes the default SSH key exchange — years before most of the web. Recorded SSH sessions stop being a straightforward harvest target.",
    tag: "SSH",
  },
  {
    date: "2022-07",
    year: 2022,
    kind: "standard",
    title: "NIST selects Kyber, Dilithium, Falcon and SPHINCS+",
    body: "The four finalists become the basis of the first post-quantum standards. HQC and others continue in a fourth round for algorithm diversity.",
    tag: "NIST PQC",
  },
  {
    date: "2023-08",
    year: 2023,
    kind: "policy",
    title: "CISA, NSA and NIST publish a migration playbook",
    body: "The joint resource tells organizations to start with inventory, vendor engagement and a roadmap — not with an algorithm choice.",
    tag: "Guidance",
  },
  {
    date: "2023-09",
    year: 2023,
    kind: "deploy",
    title: "Signal deploys PQXDH",
    body: "Signal adds ML-KEM to its X3DH handshake, making post-quantum key establishment the default for one of the most widely used E2EE messengers.",
    tag: "Messaging",
  },
  {
    date: "2024-02",
    year: 2024,
    kind: "deploy",
    title: "Apple ships PQ3 for iMessage",
    body: "PQ3 combines post-quantum key establishment with ongoing rekeying, which Apple calls Level 3 security. It is the first mainstream messenger at that level.",
    tag: "Messaging",
  },
  {
    date: "2024-08-13",
    year: 2024,
    kind: "standard",
    title: "FIPS 203, 204 and 205 are final",
    body: "ML-KEM, ML-DSA and SLH-DSA become official NIST standards. For the first time there is a complete, standardized post-quantum toolkit for key establishment and signatures.",
    tag: "The standards",
  },
  {
    date: "2024-11",
    year: 2024,
    kind: "deploy",
    title: "Chrome enables hybrid post-quantum TLS by default",
    body: "A hybrid X25519 + Kyber group ships to hundreds of millions of browsers. Within two years, roughly 70% of human HTTPS traffic to major edges negotiates a post-quantum group.",
    tag: "HTTPS",
  },
  {
    date: "2024-11",
    year: 2024,
    kind: "policy",
    title: "NIST publishes the first IR 8547 draft",
    body: "The transition report proposes deprecating RSA and elliptic-curve algorithms after 2030 and removing them from NIST standards by 2035.",
    tag: "Transition",
  },
  {
    date: "2025-03-11",
    year: 2025,
    kind: "standard",
    title: "HQC selected as the backup KEM",
    body: "NIST picks the code-based HQC for standardization as a diversity hedge against a lattice break. A draft is expected in 2026 and a final standard around 2027.",
    tag: "Diversity",
  },
  {
    date: "2025-04",
    year: 2025,
    kind: "deploy",
    title: "OpenSSH 10.0 makes ML-KEM the default",
    body: "mlkem768x25519-sha256 replaces sntrup761x25519 as the preferred SSH key exchange. OpenSSH 10.1 later warns loudly when a session is not post-quantum.",
    tag: "SSH",
  },
  {
    date: "2025-06",
    year: 2025,
    kind: "deploy",
    title: "Cloud KMS adds ML-DSA signing",
    body: "AWS KMS makes ML-DSA-44/65/87 generally available for signing, moving post-quantum keys into managed HSMs and out of application config.",
    tag: "Cloud",
  },
  {
    date: "2025-09",
    year: 2025,
    kind: "deploy",
    title: "Signal adds a post-quantum ratchet",
    body: "Signal's Triple Ratchet combines the Double Ratchet with SPQR, so message keys keep rotating under post-quantum assumptions rather than only at session setup.",
    tag: "Messaging",
  },
  {
    date: "2026-05-14",
    year: 2026,
    kind: "standard",
    title: "Nine additional signature candidates advance",
    body: "NIST IR 8610 selects FAEST, HAWK, MAYO, MQOM, QR-UOV, SDitH, SNOVA, SQIsign and UOV for a third round — a hedge against a weakness in ML-DSA or SLH-DSA.",
    tag: "Diversity",
  },
  {
    date: "2026-06",
    year: 2026,
    kind: "standard",
    title: "Post-quantum OpenPGP and engineering guidance",
    body: "RFC 9980 defines ML-KEM and ML-DSA for OpenPGP. RFC 9958 gives protocol engineers practical migration guidance. Email finally has a PQ wire format.",
    tag: "Email",
  },
  {
    date: "2026-08",
    year: 2026,
    kind: "standard",
    title: "RFC 10042 standardizes hybrid SSH",
    body: "The IETF publishes the ML-KEM + ECDH hybrid key exchange for SSH, codifying what OpenSSH had already deployed.",
    tag: "SSH",
  },
  {
    date: "2026-10-06",
    year: 2026,
    kind: "deploy",
    title: "OpenSSH 10.6 adds hybrid ML-DSA signatures",
    body: "ssh-mldsa44-ed25519 becomes available for host and user authentication, closing the last classical gap in a default SSH session.",
    tag: "SSH",
  },
  {
    date: "2026-10-27",
    year: 2026,
    kind: "policy",
    title: "NIST IR 8547 is finalized",
    body: "The transition report makes the timeline explicit: deprecate quantum-vulnerable algorithms after 2030, remove them by 2035, and move high-risk systems earlier. It also confirms FIPS 206 is still in development.",
    tag: "Transition",
  },
  {
    date: "2026-11",
    year: 2026,
    kind: "deploy",
    title: "Post-quantum hardware and DNS arrive",
    body: "Yubico opens a PQ authenticator beta with ML-DSA and ML-KEM. Cloudflare's 1.1.1.1 starts validating ML-DSA-44 DNSSEC signatures. The long tail starts to move.",
    tag: "Hardware",
  },
  {
    date: "2027-01-01",
    year: 2027,
    kind: "policy",
    title: "CNSA 2.0 required for new NSS acquisitions",
    body: "Any new National Security System acquisition must use CNSA 2.0 algorithms — ML-KEM-1024, ML-DSA-87, AES-256, SHA-384/512, and LMS/XMSS for firmware.",
    tag: "CNSA 2.0",
  },
  {
    date: "2027",
    year: 2027,
    kind: "standard",
    title: "HQC final expected; FIPS 206 still pending",
    body: "HQC's final standard is targeted for 2027. FN-DSA (FIPS 206) has no announced date; NIST was still revising its plan in late 2026.",
    tag: "Watch",
  },
  {
    date: "2028",
    year: 2028,
    kind: "policy",
    title: "UK discovery deadline",
    body: "NCSC guidance asks organizations to complete cryptographic discovery and a migration plan by 2028, then execute high-priority upgrades through 2031.",
    tag: "UK",
  },
  {
    date: "2030-12-31",
    year: 2030,
    kind: "policy",
    title: "The first hard wall",
    body: "NIST deprecates RSA and ECC. CNSA 2.0 networking and software/firmware signing become exclusive. EU high-risk use cases must be migrated. Equipment that cannot support PQC is phased out of NSS.",
    tag: "Deadline",
  },
  {
    date: "2031-12-31",
    year: 2031,
    kind: "policy",
    title: "CNSA 2.0 mandated; UK high-priority complete",
    body: "CNSA 2.0 algorithms become mandatory across NSS. UK organizations complete their highest-priority migrations, with a route to full coverage by 2035.",
    tag: "Deadline",
  },
  {
    date: "2033-12-31",
    year: 2033,
    kind: "policy",
    title: "Browsers, servers and operating systems",
    body: "CNSA 2.0 becomes exclusive for web browsers, servers, cloud services and operating systems in NSS.",
    tag: "Deadline",
  },
  {
    date: "2035",
    year: 2035,
    kind: "policy",
    title: "Legacy algorithms removed",
    body: "NIST removes quantum-vulnerable algorithms from its standards. EU medium-risk use cases and the broader US and UK migration targets complete by this date. Anything still classical is outside the standard.",
    tag: "Deadline",
  },
];
