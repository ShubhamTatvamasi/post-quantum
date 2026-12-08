export interface PathStop {
  href: string;
  label: string;
  note: string;
}

export interface Path {
  id: string;
  title: string;
  audience: string;
  time: string;
  blurb: string;
  stops: PathStop[];
}

export const paths: Path[] = [
  {
    id: "briefing",
    title: "The 45-minute briefing",
    audience: "Executives, architects, anyone who needs the shape of the problem",
    time: "45 min · 6 stops",
    blurb:
      "Why this is urgent, what the standards actually are, and which parts of your estate are already covered. No mathematics required.",
    stops: [
      { href: "/threat/", label: "The threat model", note: "Shor, Grover and the harvest-now problem in plain terms." },
      { href: "/algorithms/", label: "The NIST shelf", note: "Five algorithms, three of them final. What each is for." },
      { href: "/atlas/", label: "The ecosystem atlas", note: "Every domain in one map, with an honest maturity label." },
      { href: "/timeline/", label: "The deadline wall", note: "2027, 2030, 2033, 2035 — and who each date binds." },
      { href: "/planner/", label: "Your own deadline", note: "Put your data lifetime and migration speed into the inequality." },
      { href: "/cheatsheet/", label: "The one-page summary", note: "Sizes, dates and the first five actions." },
    ],
  },
  {
    id: "engineer",
    title: "The engineer's migration",
    audience: "SREs, platform and network engineers",
    time: "2 hours · 9 stops",
    blurb:
      "A bottom-up route: start with what is already deployed, then work through transport, identity and data. Every stop has a command you can run.",
    stops: [
      { href: "/threat/", label: "Threat model", note: "Know which of your risks is confidentiality and which is authenticity." },
      { href: "/lab/", label: "Run a KEM handshake", note: "See exactly what ML-KEM adds to a connection." },
      { href: "/atlas/ssh/", label: "SSH", note: "The fastest win. Verify your fleet is already hybrid." },
      { href: "/atlas/tls/", label: "TLS", note: "Client-to-edge is done; check edge-to-origin." },
      { href: "/atlas/ipsec-vpn/", label: "IPsec VPN", note: "RFC 9370, both peers, and the MTU trap." },
      { href: "/atlas/pki/", label: "Private PKI", note: "Build the PQ root before you need it." },
      { href: "/atlas/secrets-kms/", label: "KMS & secrets", note: "Find the KEKs and re-wrap them." },
      { href: "/atlas/backups/", label: "Backups", note: "The longest-lived data, and the biggest harvest target." },
      { href: "/planner/", label: "Plan the sequence", note: "Turn the inventory into an ordered program." },
    ],
  },
  {
    id: "builder",
    title: "The builder's route",
    audience: "Application and protocol developers",
    time: "1 hour 40 min · 8 stops",
    blurb:
      "How to add post-quantum cryptography to a product without breaking interoperability or shipping your own crypto.",
    stops: [
      { href: "/algorithms/ml-kem/", label: "ML-KEM in depth", note: "The KEM you will actually call." },
      { href: "/algorithms/ml-dsa/", label: "ML-DSA in depth", note: "Sizes, contexts and the signing API." },
      { href: "/lab/", label: "The lab", note: "Encapsulate, decapsulate, sign and verify step by step." },
      { href: "/atlas/tls/", label: "TLS integration", note: "What to configure and what to verify." },
      { href: "/atlas/messaging/", label: "Messaging protocols", note: "PQXDH, PQ3 and MLS as design patterns." },
      { href: "/atlas/code-signing/", label: "Artifact signing", note: "Dual signatures and a migration window." },
      { href: "/atlas/kubernetes-mtls/", label: "Workload identity", note: "Short-lived certs and PQ trust anchors." },
      { href: "/cheatsheet/", label: "Commands", note: "The exact one-liners for verification." },
    ],
  },
  {
    id: "deep",
    title: "The cryptography deep dive",
    audience: "Cryptographers, security researchers, the incurably curious",
    time: "2 hours 20 min · 8 stops",
    blurb:
      "The assumptions behind each standard, why the parameter sets look the way they do, and where the open problems are.",
    stops: [
      { href: "/threat/", label: "Quantum algorithms", note: "What Shor and Grover actually do to each primitive." },
      { href: "/algorithms/ml-kem/", label: "ML-KEM", note: "MLWE, Fujisaki–Okamoto, implicit rejection." },
      { href: "/algorithms/ml-dsa/", label: "ML-DSA", note: "Rejection sampling, hedged signing, context strings." },
      { href: "/algorithms/slh-dsa/", label: "SLH-DSA", note: "Hypertrees, one-time signatures, statelessness." },
      { href: "/algorithms/fn-dsa/", label: "FN-DSA", note: "NTRU lattices and the fixed-point controversy." },
      { href: "/algorithms/hqc/", label: "HQC", note: "Codes, diversity and why NIST wanted a backup." },
      { href: "/algorithms/lms-xmss/", label: "LMS & XMSS", note: "Stateful hash-based signatures and the state problem." },
      { href: "/atlas/dnssec/", label: "DNSSEC", note: "The best case study in post-quantum size constraints." },
    ],
  },
  {
    id: "compliance",
    title: "The compliance & policy route",
    audience: "GRC, CISOs, procurement, public-sector program leads",
    time: "1 hour 15 min · 7 stops",
    blurb:
      "Which deadline binds you, what evidence to ask vendors for, and how to write a migration plan that survives an audit.",
    stops: [
      { href: "/timeline/", label: "The timelines", note: "NIST, CNSA 2.0, UK and EU side by side." },
      { href: "/threat/", label: "Risk framing", note: "Confidentiality versus authenticity, and data shelf life." },
      { href: "/planner/", label: "The inequality", note: "A defensible way to prioritise." },
      { href: "/atlas/tpm-hsm/", label: "Roots of trust", note: "What to demand from HSM and TPM vendors." },
      { href: "/atlas/pki/", label: "PKI", note: "Why public certificates lag private ones." },
      { href: "/atlas/backups/", label: "Retention", note: "The archive problem auditors will ask about." },
      { href: "/cheatsheet/", label: "Vendor questions", note: "Ten questions with yes/no answers." },
    ],
  },
];

export const reviewCards = [
  {
    tag: "Threat",
    q: "Why is confidentiality migration urgent before a quantum computer exists?",
    a: "Harvest now, decrypt later. An adversary can record classical key exchanges today and decrypt the traffic once a CRQC exists. If the data must stay secret longer than the time to build that machine, the exposure is already live.",
  },
  {
    tag: "Threat",
    q: "What does Grover's algorithm do to AES-256?",
    a: "It halves the effective key strength, so AES-256 behaves like a 128-bit key against a quantum search. That is still infeasible, which is why AES-256 and SHA-384 remain acceptable.",
  },
  {
    tag: "Threat",
    q: "State Mosca's inequality and what each term means.",
    a: "X + Y > Z means you are at risk. X is how long data must stay confidential, Y is migration time, Z is time until a CRQC. If your secrecy horizon plus migration time exceeds the arrival estimate, start now.",
  },
  {
    tag: "Threat",
    q: "Which is more urgent: key exchange or signatures?",
    a: "Key exchange, because recorded traffic can be decrypted retroactively (HNDL). Signatures are forgeable only from Q-day forward, but long-lived roots must be replaced early because they anchor everything else.",
  },
  {
    tag: "Algorithms",
    q: "What are the three final NIST PQC standards and what does each do?",
    a: "FIPS 203 ML-KEM for key establishment, FIPS 204 ML-DSA for signatures, FIPS 205 SLH-DSA for stateless hash-based signatures. FIPS 206 (FN-DSA) is still in development.",
  },
  {
    tag: "Algorithms",
    q: "When would you choose SLH-DSA over ML-DSA?",
    a: "When you want the most conservative assumption (hashes only), for long-lived roots or firmware, and when 7.9–49.9 kB signatures and slow signing are acceptable. Not for TLS or latency-sensitive paths.",
  },
  {
    tag: "Algorithms",
    q: "Why is HQC being standardized if ML-KEM already exists?",
    a: "Algorithm diversity. HQC is code-based, so a lattice break would not automatically break it. It is a backup, with larger keys and ciphertexts, and its final standard is expected around 2027.",
  },
  {
    tag: "Algorithms",
    q: "What is the catch with LMS and XMSS?",
    a: "They are stateful. Each one-time key may be used exactly once, so signing must run in an HSM with enforced state and careful backup/restore. Reuse destroys security.",
  },
  {
    tag: "Algorithms",
    q: "ML-KEM-768 or ML-KEM-1024?",
    a: "ML-KEM-768 (level 3) is the general-purpose default and what TLS and SSH deploy. ML-KEM-1024 (level 5) is for CNSA 2.0 and policies that mandate the highest category; it costs more bytes and CPU.",
  },
  {
    tag: "Algorithms",
    q: "How large is an ML-DSA-65 signature compared with Ed25519?",
    a: "3309 bytes versus 64 bytes — about 52 times larger. That size difference is why certificate chains, DNSSEC and constrained protocols need redesign, not just a new key type.",
  },
  {
    tag: "Algorithms",
    q: "What is implicit rejection in ML-KEM?",
    a: "On an invalid ciphertext, decapsulation returns a pseudorandom shared secret instead of an error. It prevents a decapsulation-failure oracle. Implementations must preserve this behavior.",
  },
  {
    tag: "Algorithms",
    q: "What is a hybrid construction and why use one?",
    a: "Run a classical and a post-quantum scheme together and combine the secrets. Security holds if either holds. It protects against a new algorithm being broken and against classical attacks, at the cost of larger handshakes.",
  },
  {
    tag: "Protocols",
    q: "Which hybrid group do browsers use for TLS 1.3?",
    a: "X25519MLKEM768 (codepoint 4588). It combines X25519 with ML-KEM-768 and was negotiated by roughly 70% of human HTTPS traffic to major edges in 2026.",
  },
  {
    tag: "Protocols",
    q: "Is enabling post-quantum TLS enough to protect a CDN-fronted site?",
    a: "No. Client-to-edge may be hybrid while edge-to-origin is classical. Only about 18% of origins supported X25519MLKEM768 in late 2026. Verify both legs.",
  },
  {
    tag: "Protocols",
    q: "Which SSH algorithm is post-quantum by default, and since when?",
    a: "mlkem768x25519-sha256, default since OpenSSH 10.0 (April 2025). OpenSSH 10.6 added hybrid ML-DSA signatures for host and user authentication.",
  },
  {
    tag: "Protocols",
    q: "How does IPsec add post-quantum key exchange?",
    a: "RFC 9370 extends IKEv2 to run multiple key exchanges in one negotiation. The separate ML-KEM transform profile is still in the RFC Editor queue, so both peers need matching vendor implementations and transform support.",
  },
  {
    tag: "Protocols",
    q: "Why is WireGuard hard to make post-quantum?",
    a: "Its Noise handshake is X25519-only and the protocol deliberately has no algorithm negotiation. Practical options are wrapping it in a PQ tunnel or provisioning its PSK over a PQ channel.",
  },
  {
    tag: "Protocols",
    q: "Why is DNSSEC a hard post-quantum problem?",
    a: "Signature size. ML-DSA signatures are kilobytes, and DNS over UDP fragments badly. Migration needs dual signing, TCP fallback and careful MTU work, plus root and TLD coordination.",
  },
  {
    tag: "Protocols",
    q: "What post-quantum protection does iMessage PQ3 provide?",
    a: "Post-quantum key establishment plus ongoing rekeying, which Apple calls Level 3. It protects the session and its rotation, though authentication and metadata have separate considerations.",
  },
  {
    tag: "Protocols",
    q: "Does S/MIME have a post-quantum standard yet?",
    a: "Yes. OpenPGP has RFC 9980; CMS has pure ML-DSA (RFC 9882), ML-KEM (RFC 9936), and composite ML-DSA (RFC 10082). The CA/Browser Forum added ML-DSA and ML-KEM to its S/MIME Baseline Requirements. Client support remains early.",
  },
  {
    tag: "Deployment",
    q: "Why is disk encryption usually already quantum-safe?",
    a: "The bulk cipher is AES-256-XTS, which resists Grover. The exposure is in how the volume key is wrapped, escrowed and backed up — those often use RSA or ECDH.",
  },
  {
    tag: "Deployment",
    q: "What is the difference between a KEK and a DEK?",
    a: "A DEK encrypts the data; a KEK wraps the DEK. Rotating a KEK is cheap, re-encrypting data is expensive. Most storage migrations re-wrap KEKs rather than rewrite data.",
  },
  {
    tag: "Deployment",
    q: "What is crypto-agility and why does it matter more than picking a winner?",
    a: "It is the ability to change algorithms without changing the product: algorithm IDs, versioned keys, negotiation and inventory. It is the hedge against being wrong about which algorithm survives.",
  },
  {
    tag: "Deployment",
    q: "What should a cryptographic inventory record?",
    a: "Algorithm, key size, location, owner, expiry, data classification, protocol, and whether it is externally exposed. A CBOM makes this machine-readable and diffable over time.",
  },
  {
    tag: "Deployment",
    q: "Why do backups deserve priority?",
    a: "They have the longest retention (often 7–50 years) and are immutable or hard to rewrite. They are the highest-value harvest-now-decrypt-later target and the hardest thing to fix later.",
  },
  {
    tag: "Deployment",
    q: "What is the first thing to fix in a Kubernetes cluster?",
    a: "Control-plane TLS: API server, etcd and webhooks to hybrid groups. Then pilot ML-DSA workload certificates with a dual trust bundle. Short-lived certs reduce but do not remove the trust-anchor problem.",
  },
  {
    tag: "Deployment",
    q: "Why dual-sign during a code-signing migration?",
    a: "Consumers must update their verifiers before producers can drop classical signatures. Publishing both signatures lets old and new clients verify the same artifact during a multi-year window.",
  },
  {
    tag: "Policy",
    q: "What does CNSA 2.0 require?",
    a: "ML-KEM-1024, ML-DSA-87, AES-256, SHA-384/512, and LMS/XMSS for software and firmware signing. New NSS acquisitions must comply from 1 January 2027.",
  },
  {
    tag: "Policy",
    q: "What are NIST IR 8547's headline dates?",
    a: "Deprecate quantum-vulnerable public-key algorithms after 2030 and disallow them under NIST standards after 2035. Federal high-value and high-impact systems must migrate key establishment by 2030 and signatures by 2031. The final report was published 27 October 2026.",
  },
  {
    tag: "Policy",
    q: "What are the UK NCSC milestones?",
    a: "By 2028: complete discovery and a migration plan. By 2031: complete the highest-priority migrations. By 2035: complete the rest.",
  },
  {
    tag: "Policy",
    q: "What does the EU roadmap ask for?",
    a: "Member states should start transitioning by the end of 2026, complete high-risk use cases by 2030, and finish medium-risk cases by 2035.",
  },
  {
    tag: "Policy",
    q: "Is QKD required for post-quantum migration?",
    a: "No. QKD solves key distribution with quantum hardware and has distance and authentication limits. NIST and NSA guidance is built around PQC algorithms, not QKD.",
  },
  {
    tag: "Policy",
    q: "What should you ask a vendor who claims 'PQC support'?",
    a: "Which algorithm and parameter set, in which protocol, on by default or opt-in, validated by whom, with what key wrapping, what migration path, and can it verify both classical and PQ signatures during rollout.",
  },
];
