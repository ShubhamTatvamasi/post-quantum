import { slugify } from "@/lib/slug";

export type EventKind = "standard" | "policy" | "deploy" | "research";

export interface TimelineSource {
  label: string;
  href: string;
}

export interface TimelineEvent {
  date: string;
  year: number;
  kind: EventKind;
  title: string;
  body: string;
  tag?: string;
  sources: TimelineSource[];
}

type TimelineEventInput = Omit<TimelineEvent, "sources">;

export function timelineEventId(event: Pick<TimelineEvent, "date" | "title">) {
  return `ev-${event.date}-${slugify(event.title)}`;
}

export const kindMeta: Record<EventKind, { label: string; color: string }> = {
  standard: { label: "Standard", color: "var(--kem)" },
  policy: { label: "Policy", color: "var(--sig)" },
  deploy: { label: "Deployment", color: "var(--sym)" },
  research: { label: "Research", color: "var(--threat)" },
};

const events: TimelineEventInput[] = [
  {
    date: "1994",
    year: 1994,
    kind: "research",
    title: "Shor's algorithm",
    body: "Peter Shor shows that a quantum computer can factor integers and solve discrete logarithms in polynomial time. Every RSA, Diffie-Hellman and elliptic-curve system becomes a countdown.",
    tag: "The threat",
  },
  {
    date: "2016-12-20",
    year: 2016,
    kind: "standard",
    title: "NIST calls for post-quantum proposals",
    body: "After publishing NIST IR 8105 in April, NIST issues the formal public call for quantum-resistant key establishment and signature proposals, modeled on the AES and SHA-3 processes.",
    tag: "NIST PQC",
  },
  {
    date: "2017-12-21",
    year: 2017,
    kind: "standard",
    title: "69 submissions accepted for round one",
    body: "NIST receives 82 submission packages and accepts 69 as complete and proper. The field will be narrowed over three rounds and several years.",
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
    body: "Signal adds CRYSTALS-Kyber to its X3DH handshake, before the final FIPS 203 encoding existed. PQXDH protects new sessions against recorded-today, quantum-decrypted-later attacks; its authentication remains classical.",
    tag: "Messaging",
  },
  {
    date: "2024-02",
    year: 2024,
    kind: "deploy",
    title: "Apple ships PQ3 for iMessage",
    body: "PQ3 combines pre-standard Kyber-1024 establishment, Kyber-768 rekeying and classical primitives. Apple calls this Level 3: post-quantum protection for both initial establishment and ongoing rekeying.",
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
    title: "Chrome switches to standardized ML-KEM",
    body: "Chrome 131 replaces the earlier X25519Kyber768 draft, deployed since 2023, with X25519MLKEM768 by default. Within two years, roughly 70% of human HTTPS traffic to major edges negotiates a post-quantum group.",
    tag: "HTTPS",
  },
  {
    date: "2024-11",
    year: 2024,
    kind: "policy",
    title: "NIST publishes the first IR 8547 draft",
    body: "The transition report proposes deprecating RSA and elliptic-curve algorithms after 2030 and disallowing them under NIST standards and guidelines after 2035.",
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
    date: "2025-10-02",
    year: 2025,
    kind: "deploy",
    title: "Signal adds a post-quantum ratchet",
    body: "Signal's Triple Ratchet combines the Double Ratchet with SPQR, so message keys keep rotating under post-quantum assumptions rather than only at session setup.",
    tag: "Messaging",
  },
  {
    date: "2026-04-13",
    year: 2026,
    kind: "standard",
    title: "Smaller SLH-DSA variants proposed for limited use",
    body: "Draft SP 800-230 proposes six parameter sets with smaller signatures and faster verification for software, firmware and certificates. The trade-off is a strict lifetime limit of 2²⁴ signatures per key; these are not general-purpose replacements for FIPS 205.",
    tag: "Hash-based signatures",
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
    body: "The final report deprecates quantum-vulnerable public-key algorithms after 2030 and disallows them after 2035. It also incorporates accelerated federal deadlines: high-value and high-impact systems need PQC key establishment by 2030 and signatures by 2031.",
    tag: "Transition",
  },
  {
    date: "2026-09-10",
    year: 2026,
    kind: "deploy",
    title: "Cloudflare enables ML-DSA-44 DNSSEC validation",
    body: "Cloudflare's 1.1.1.1 resolver starts validating ML-DSA-44 DNSSEC signatures, an early production test of post-quantum authentication for naming infrastructure.",
    tag: "DNSSEC",
  },
  {
    date: "2026-11-09",
    year: 2026,
    kind: "standard",
    title: "HQC v5.1 updates the candidate encodings",
    body: "The revised HQC specification adopts HQC-1/3/5 names, 32-byte decapsulation seeds, and smaller public keys and ciphertexts than the earlier round-four table. FIPS 207 is still in development, so these values can change.",
    tag: "Diversity",
  },
  {
    date: "2026-11",
    year: 2026,
    kind: "deploy",
    title: "Post-quantum authenticator beta arrives",
    body: "Yubico opens a post-quantum authenticator beta with ML-DSA and ML-KEM, giving hardware-backed identity an early migration path while WebAuthn algorithm work continues.",
    tag: "Hardware",
  },
  {
    date: "2026-12-02",
    year: 2026,
    kind: "policy",
    title: "NSA calls for immediate PQC action",
    body: "NSA tells National Security System owners and vendors to accelerate inventories, risk triage, quantum-resistant firmware roots and CNSA 2.0 procurement now rather than waiting for the final transition deadlines.",
    tag: "CNSA 2.0",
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
    title: "FIPS 207 expected; FIPS 206 still pending",
    body: "HQC's final FIPS 207 standard is targeted for 2027. FN-DSA (FIPS 206) has no announced date; NIST was still revising its plan in late 2026.",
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
    body: "US federal high-value and high-impact systems must adopt PQC key establishment. NIST deprecation begins after this date; CNSA 2.0 networking and software/firmware signing become exclusive, EU high-risk use cases are targeted for completion, and equipment that cannot support CNSA 2.0 is phased out of NSS unless excepted.",
    tag: "Deadline",
  },
  {
    date: "2031-12-31",
    year: 2031,
    kind: "policy",
    title: "Federal signatures, CNSA 2.0 and UK priorities",
    body: "US federal high-value and high-impact systems must adopt PQC signatures. CNSA 2.0 becomes mandatory across NSS unless excepted, and the NCSC's indicative milestone calls for the highest-priority migrations to be complete.",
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
    title: "Legacy public-key algorithms disallowed",
    body: "After 2035, NIST disallows quantum-vulnerable public-key algorithms under its standards and guidelines. EU medium-risk use cases and broader US and UK migration targets complete by this date; exceptions and legacy-use rules remain context-specific.",
    tag: "Deadline",
  },
];

const nistTransition: TimelineSource = {
  label: "NIST IR 8547",
  href: "https://csrc.nist.gov/pubs/ir/8547/final",
};
const cnsa: TimelineSource = {
  label: "NSA PQC resource hub",
  href: "https://www.nsa.gov/cybersecurity/post-quantum-cryptography-resource-hub/",
};
const ncsc: TimelineSource = {
  label: "UK NCSC migration timelines",
  href: "https://www.ncsc.gov.uk/guidance/pqc-migration-timelines",
};
const eu: TimelineSource = {
  label: "EU coordinated PQC roadmap",
  href: "https://digital-strategy.ec.europa.eu/en/policies/post-quantum-cryptography",
};
const nistTimeline: TimelineSource = {
  label: "NIST workshops and timeline",
  href: "https://csrc.nist.gov/projects/post-quantum-cryptography/workshops-and-timeline",
};
const hqcSelection: TimelineSource = {
  label: "NIST selects HQC",
  href: "https://www.nist.gov/news-events/news/2025/03/nist-selects-hqc-fifth-algorithm-post-quantum-encryption",
};

const sourcesByTitle: Record<string, TimelineSource[]> = {
  "Shor's algorithm": [
    { label: "Shor's 1997 journal paper", href: "https://doi.org/10.1137/S0097539795293172" },
  ],
  "NIST calls for post-quantum proposals": [nistTimeline],
  "69 submissions accepted for round one": [nistTimeline],
  "SP 800-208 approves LMS and XMSS": [
    { label: "NIST SP 800-208", href: "https://csrc.nist.gov/pubs/sp/800/208/final" },
  ],
  "OpenSSH 9.0 turns on hybrid key exchange": [
    { label: "OpenSSH 9.0 release notes", href: "https://openssh.com/txt/release-9.0" },
  ],
  "NIST selects Kyber, Dilithium, Falcon and SPHINCS+": [
    { label: "NIST IR 8413", href: "https://csrc.nist.gov/pubs/ir/8413/final" },
  ],
  "CISA, NSA and NIST publish a migration playbook": [
    { label: "CISA Quantum Readiness", href: "https://cisa.gov/resources-tools/resources/quantum-readiness-migration-post-quantum-cryptography" },
  ],
  "Signal deploys PQXDH": [
    { label: "Signal PQXDH announcement", href: "https://signal.org/blog/pqxdh/" },
    { label: "PQXDH specification", href: "https://signal.org/docs/specifications/pqxdh/" },
  ],
  "Apple ships PQ3 for iMessage": [
    { label: "Apple PQ3 security research", href: "https://security.apple.com/blog/imessage-pq3" },
  ],
  "FIPS 203, 204 and 205 are final": [
    { label: "NIST standards announcement", href: "https://www.nist.gov/news-events/news/2024/08/nist-releases-first-3-finalized-post-quantum-encryption-standards" },
  ],
  "Chrome switches to standardized ML-KEM": [
    { label: "Chromium Q4 2024 update", href: "https://chromium.org/Home/chromium-security/quarterly-updates/" },
    { label: "Cloudflare Radar adoption", href: "https://radar.cloudflare.com/post-quantum" },
  ],
  "NIST publishes the first IR 8547 draft": [
    { label: "NIST IR 8547 draft history", href: "https://csrc.nist.gov/pubs/ir/8547/ipd" },
  ],
  "HQC selected as the backup KEM": [hqcSelection],
  "OpenSSH 10.0 makes ML-KEM the default": [
    { label: "OpenSSH 10.0 release notes", href: "https://openssh.com/txt/release-10.0" },
  ],
  "Cloud KMS adds ML-DSA signing": [
    { label: "AWS KMS ML-DSA announcement", href: "https://aws.amazon.com/about-aws/whats-new/2025/06/aws-kms-post-quantum-ml-dsa-digital-signatures/" },
  ],
  "Signal adds a post-quantum ratchet": [
    { label: "Signal post-quantum ratchets", href: "https://signal.org/blog/spqr/" },
  ],
  "Smaller SLH-DSA variants proposed for limited use": [
    { label: "Draft NIST SP 800-230", href: "https://csrc.nist.gov/pubs/sp/800/230/ipd" },
  ],
  "Nine additional signature candidates advance": [
    { label: "NIST IR 8610", href: "https://csrc.nist.gov/pubs/ir/8610/final" },
  ],
  "Post-quantum OpenPGP and engineering guidance": [
    { label: "RFC 9980 · OpenPGP", href: "https://www.rfc-editor.org/rfc/rfc9980" },
    { label: "RFC 9958 · engineering guidance", href: "https://www.rfc-editor.org/rfc/rfc9958" },
  ],
  "RFC 10042 standardizes hybrid SSH": [
    { label: "RFC 10042", href: "https://www.rfc-editor.org/rfc/rfc10042" },
  ],
  "OpenSSH 10.6 adds hybrid ML-DSA signatures": [
    { label: "OpenSSH 10.6 release notes", href: "https://openssh.com/txt/release-10.6" },
  ],
  "NIST IR 8547 is finalized": [nistTransition],
  "Cloudflare enables ML-DSA-44 DNSSEC validation": [
    { label: "Cloudflare post-quantum DNSSEC", href: "https://blog.cloudflare.com/post-quantum-dnssec-1111/" },
  ],
  "HQC v5.1 updates the candidate encodings": [
    { label: "HQC v5.1 specification", href: "https://pqc-hqc.org/doc/hqc_specifications_v5.1.pdf" },
  ],
  "Post-quantum authenticator beta arrives": [
    { label: "Yubico PQC beta program", href: "https://yubico.com/pqc-beta-program" },
  ],
  "NSA calls for immediate PQC action": [
    { label: "NSA immediate PQC advisory", href: "https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/" },
  ],
  "CNSA 2.0 required for new NSS acquisitions": [cnsa],
  "FIPS 207 expected; FIPS 206 still pending": [hqcSelection],
  "UK discovery deadline": [ncsc],
  "The first hard wall": [nistTransition, cnsa, eu],
  "Federal signatures, CNSA 2.0 and UK priorities": [nistTransition, cnsa, ncsc],
  "Browsers, servers and operating systems": [cnsa],
  "Legacy public-key algorithms disallowed": [nistTransition, ncsc, eu],
};

const sortableDate = (date: string) => (date.length === 4 ? `${date}-12-31` : date);

export const timeline: TimelineEvent[] = events
  .map((event) => ({
    ...event,
    sources: sourcesByTitle[event.title] ?? [],
  }))
  .sort((a, b) => sortableDate(a.date).localeCompare(sortableDate(b.date)) || a.title.localeCompare(b.title));
