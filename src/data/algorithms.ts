export type AlgoKind = "kem" | "signature" | "stateful" | "hybrid" | "classical";
export type AlgoStatus = "final" | "selected" | "development" | "baseline";

export interface Param {
  label: string;
  level: number | null;
  publicKey: number | null;
  secretKey: number | null;
  artifact: number | null;
  artifactLabel: "ciphertext" | "signature" | "share" | "—";
  note?: string;
}

export interface Algorithm {
  id: string;
  name: string;
  aka: string;
  standard: string;
  kind: AlgoKind;
  family: string;
  status: AlgoStatus;
  statusLabel: string;
  published: string;
  basis: string;
  summary: string;
  why: string[];
  watch: string[];
  params: Param[];
  speed: "fast" | "moderate" | "slow" | "varies";
  useCases: string[];
  accent: "kem" | "sig" | "sym" | "threat" | "risk";
  sources: { label: string; href: string }[];
}

export const algorithms: Algorithm[] = [
  {
    id: "ml-kem",
    name: "ML-KEM",
    aka: "FIPS 203 · formerly CRYSTALS-Kyber",
    standard: "FIPS 203",
    kind: "kem",
    family: "Module lattice (MLWE)",
    status: "final",
    statusLabel: "Final · August 2024",
    published: "2024-08-13",
    basis:
      "Security rests on the Module Learning-With-Errors problem. A shared secret is encapsulated to a public key; decapsulation uses the private key.",
    summary:
      "The default key-establishment algorithm for the transition. Small enough for TLS and SSH, fast in software, and already on by default in browsers and OpenSSH.",
    why: [
      "The only final NIST KEM, and the one the ecosystem has standardized around.",
      "ML-KEM-768 is the general-purpose choice; -1024 for CNSA 2.0 / level 5 policy.",
      "Hybrid constructions (X25519MLKEM768, X-Wing) keep classical security if the lattice assumption ever fails.",
    ],
    watch: [
      "It is a KEM, not a general-purpose cipher. You encapsulate a key; you do not encrypt data with it.",
      "Decapsulation must handle invalid ciphertexts with implicit rejection — do not roll your own.",
      "NIST recommends ML-KEM-768 by default. Use ML-KEM-512 only when Category 1 security and a constrained environment fit your policy.",
    ],
    params: [
      { label: "ML-KEM-512", level: 1, publicKey: 800, secretKey: 1632, artifact: 768, artifactLabel: "ciphertext" },
      { label: "ML-KEM-768", level: 3, publicKey: 1184, secretKey: 2400, artifact: 1088, artifactLabel: "ciphertext" },
      { label: "ML-KEM-1024", level: 5, publicKey: 1568, secretKey: 3168, artifact: 1568, artifactLabel: "ciphertext" },
    ],
    speed: "fast",
    useCases: ["TLS 1.3", "SSH", "IPsec / IKEv2", "Messaging", "Key wrapping"],
    accent: "kem",
    sources: [
      { label: "NIST FIPS 203", href: "https://csrc.nist.gov/pubs/fips/203/final" },
    ],
  },
  {
    id: "ml-dsa",
    name: "ML-DSA",
    aka: "FIPS 204 · formerly CRYSTALS-Dilithium",
    standard: "FIPS 204",
    kind: "signature",
    family: "Module lattice (MLWE + MSIS)",
    status: "final",
    statusLabel: "Final · August 2024",
    published: "2024-08-13",
    basis:
      "Signatures are short proofs of knowledge over a module lattice. Verification checks a linear relation; signing uses rejection sampling to avoid leaking the key.",
    summary:
      "The default post-quantum signature. It is the one to use for certificates, code, tokens and documents unless you have a specific reason for SLH-DSA or FN-DSA.",
    why: [
      "Balanced sizes and speed; the broadest toolchain support of the three final standards.",
      "The natural replacement for RSA-PSS and ECDSA in X.509, JOSE, CMS and code signing.",
      "CNSA 2.0 mandates ML-DSA-87 for national-security systems.",
    ],
    watch: [
      "Signatures are roughly 2.4–4.6 kB, not 64 bytes. This breaks MTU-bound protocols and some certificate formats.",
      "Hedged signing is the default recommendation: randomness protects against fault attacks but makes signatures non-deterministic.",
      "Context strings matter. Use the protocol's domain separator; do not sign raw bytes across contexts.",
    ],
    params: [
      { label: "ML-DSA-44", level: 2, publicKey: 1312, secretKey: 2560, artifact: 2420, artifactLabel: "signature" },
      { label: "ML-DSA-65", level: 3, publicKey: 1952, secretKey: 4032, artifact: 3309, artifactLabel: "signature" },
      { label: "ML-DSA-87", level: 5, publicKey: 2592, secretKey: 4896, artifact: 4627, artifactLabel: "signature" },
    ],
    speed: "fast",
    useCases: ["Certificates", "Code signing", "JOSE / OIDC", "Documents", "Firmware (where space allows)"],
    accent: "sig",
    sources: [
      { label: "NIST FIPS 204", href: "https://csrc.nist.gov/pubs/fips/204/final" },
    ],
  },
  {
    id: "slh-dsa",
    name: "SLH-DSA",
    aka: "FIPS 205 · formerly SPHINCS+",
    standard: "FIPS 205",
    kind: "signature",
    family: "Stateless hash-based",
    status: "final",
    statusLabel: "Final · August 2024",
    published: "2024-08-13",
    basis:
      "Security depends only on the hash function. A hypertree of one-time signatures is used once per signature, with no secret state to manage.",
    summary:
      "The conservative option. Huge signatures and slow signing, but the smallest trust surface of any signature standard: no lattices, no new hardness assumptions.",
    why: [
      "Use it for long-lived roots, firmware where space allows, and anywhere a lattice break would be catastrophic.",
      "Stateless: no one-time-key state to lose, unlike LMS/XMSS.",
      "Ideal as a second, independent signature alongside ML-DSA (defense in depth).",
    ],
    watch: [
      "Signatures are 7.9–49.9 kB. Large certificate chains and constrained links need careful measurement, but SLH-DSA can be used in TLS.",
      "Signing is slow; the 's' variants are much slower than the 'f' variants.",
      "Not in CNSA 2.0, and not a drop-in replacement for ML-DSA in latency-sensitive paths.",
      "Draft SP 800-230 proposes smaller limited-signature variants with a strict 2²⁴ signatures-per-key limit; they are not general-purpose FIPS 205 sets.",
    ],
    params: [
      { label: "SLH-DSA-SHA2-128s", level: 1, publicKey: 32, secretKey: 64, artifact: 7856, artifactLabel: "signature" },
      { label: "SLH-DSA-SHA2-128f", level: 1, publicKey: 32, secretKey: 64, artifact: 17088, artifactLabel: "signature" },
      { label: "SLH-DSA-SHA2-192s", level: 3, publicKey: 48, secretKey: 96, artifact: 16224, artifactLabel: "signature" },
      { label: "SLH-DSA-SHA2-192f", level: 3, publicKey: 48, secretKey: 96, artifact: 35664, artifactLabel: "signature" },
      { label: "SLH-DSA-SHA2-256s", level: 5, publicKey: 64, secretKey: 128, artifact: 29792, artifactLabel: "signature" },
      { label: "SLH-DSA-SHA2-256f", level: 5, publicKey: 64, secretKey: 128, artifact: 49856, artifactLabel: "signature" },
      { label: "SLH-DSA-SHAKE-128s", level: 1, publicKey: 32, secretKey: 64, artifact: 7856, artifactLabel: "signature" },
      { label: "SLH-DSA-SHAKE-128f", level: 1, publicKey: 32, secretKey: 64, artifact: 17088, artifactLabel: "signature" },
      { label: "SLH-DSA-SHAKE-192s", level: 3, publicKey: 48, secretKey: 96, artifact: 16224, artifactLabel: "signature" },
      { label: "SLH-DSA-SHAKE-192f", level: 3, publicKey: 48, secretKey: 96, artifact: 35664, artifactLabel: "signature" },
      { label: "SLH-DSA-SHAKE-256s", level: 5, publicKey: 64, secretKey: 128, artifact: 29792, artifactLabel: "signature" },
      { label: "SLH-DSA-SHAKE-256f", level: 5, publicKey: 64, secretKey: 128, artifact: 49856, artifactLabel: "signature" },
    ],
    speed: "slow",
    useCases: ["Long-lived roots", "Firmware", "Conservative backups", "Hybrid signatures"],
    accent: "sig",
    sources: [
      { label: "NIST FIPS 205", href: "https://csrc.nist.gov/pubs/fips/205/final" },
      { label: "Draft NIST SP 800-230 · limited-signature sets", href: "https://csrc.nist.gov/pubs/sp/800/230/ipd" },
    ],
  },
  {
    id: "fn-dsa",
    name: "FN-DSA",
    aka: "FIPS 206 · formerly Falcon",
    standard: "FIPS 206 (in development)",
    kind: "signature",
    family: "NTRU lattice",
    status: "development",
    statusLabel: "In development · draft not published",
    published: "Expected after 2026",
    basis:
      "Signatures over NTRU lattices using a fast Fourier transform. Compact keys and signatures, at the cost of delicate floating/fixed-point arithmetic.",
    summary:
      "The compact signature option for size-constrained protocols. Not final: NIST was still revising the specification in late 2026, so use ML-DSA today and plan FN-DSA only where bytes are critical.",
    why: [
      "Smallest signatures of the NIST family: 666 bytes at level 1, 1280 at level 5.",
      "Useful for DNSSEC, embedded firmware and certificate chains where ML-DSA is too large.",
      "An independent lattice assumption from ML-DSA, useful for hybrid signatures.",
    ],
    watch: [
      "FIPS 206 is not published. No draft was available as of December 2026, and NIST changed the plan to fixed-point arithmetic in September 2026.",
      "Constant-time implementation is hard; floating-point and side channels have bitten multiple implementations.",
      "NIST plans to allow multiple signing-procedure variants in future SPs, which complicates validation.",
      "The sizes below are Falcon reference values, not final FIPS 206 encodings; they may change before publication.",
    ],
    params: [
      { label: "FN-DSA-512", level: 1, publicKey: 897, secretKey: 1281, artifact: 666, artifactLabel: "signature", note: "Falcon reference sizes; not a final FIPS 206 encoding." },
      { label: "FN-DSA-1024", level: 5, publicKey: 1793, secretKey: 2305, artifact: 1280, artifactLabel: "signature", note: "Falcon reference sizes; not a final FIPS 206 encoding." },
    ],
    speed: "moderate",
    useCases: ["DNSSEC", "Embedded", "Compact certificates", "Hybrid signatures"],
    accent: "sig",
    sources: [
      { label: "NIST PQC project", href: "https://csrc.nist.gov/projects/post-quantum-cryptography" },
    ],
  },
  {
    id: "hqc",
    name: "HQC",
    aka: "Hamming Quasi-Cyclic · FIPS 207 in development",
    standard: "FIPS 207 (in development)",
    kind: "kem",
    family: "Code-based",
    status: "selected",
    statusLabel: "Selected · March 2025",
    published: "HQC v5.1 · November 2026",
    basis:
      "Security rests on decoding random quasi-cyclic codes. A different hardness assumption from lattices, which is why NIST chose it as a backup for ML-KEM.",
    summary:
      "The diversity KEM. Not a replacement for ML-KEM in daily use: larger keys, slower, and no final standard yet. Its job is to keep the world from depending on one mathematical family.",
    why: [
      "Different failure mode from ML-KEM: a lattice breakthrough would not automatically break HQC.",
      "Useful as a second KEM in high-assurance hybrid designs once standardized.",
      "NIST selected it explicitly as a backup, not a competitor.",
    ],
    watch: [
      "No final standard and little production deployment. Do not put it in a 2026 product roadmap as a primary.",
      "Public keys and ciphertexts are 2.2–14.4 kB: much larger than ML-KEM.",
      "Code-based schemes have a long cryptanalytic history, but implementation and side-channel work is immature.",
      "Sizes follow HQC v5.1 (revised 9 November 2026): 32-byte decapsulation seeds. They remain subject to change before FIPS 207 is final.",
    ],
    params: [
      { label: "HQC-1", level: 1, publicKey: 2241, secretKey: 32, artifact: 4433, artifactLabel: "ciphertext", note: "HQC v5.1; formerly labelled HQC-128 in earlier specifications." },
      { label: "HQC-3", level: 3, publicKey: 4514, secretKey: 32, artifact: 8978, artifactLabel: "ciphertext", note: "HQC v5.1; formerly labelled HQC-192 in earlier specifications." },
      { label: "HQC-5", level: 5, publicKey: 7237, secretKey: 32, artifact: 14421, artifactLabel: "ciphertext", note: "HQC v5.1; formerly labelled HQC-256 in earlier specifications." },
    ],
    speed: "slow",
    useCases: ["Algorithm diversity", "High-assurance hybrid KEMs", "Research"],
    accent: "kem",
    sources: [
      { label: "HQC v5.1 specification · November 2026", href: "https://pqc-hqc.org/doc/hqc_specifications_v5.1.pdf" },
      { label: "NIST IR 8545 · selection report", href: "https://csrc.nist.gov/pubs/ir/8545/final" },
    ],
  },
  {
    id: "lms-xmss",
    name: "LMS & XMSS",
    aka: "SP 800-208 · stateful hash-based",
    standard: "NIST SP 800-208",
    kind: "stateful",
    family: "Stateful hash-based",
    status: "final",
    statusLabel: "Approved · October 2020",
    published: "2020-10",
    basis:
      "A Merkle tree of one-time signatures. Each leaf may be used exactly once; the private key includes a counter that must never repeat.",
    summary:
      "The firmware and code-signing workhorse. Approved years before the lattice standards, conservative, and explicitly named in CNSA 2.0 — but only if you can manage state.",
    why: [
      "The most conservative signature available: security reduces to the hash function.",
      "CNSA 2.0 approves LMS/XMSS for software and firmware signing, with LMS SHA-256/192 recommended.",
      "Verification is cheap; public keys are small, which suits boot ROMs.",
    ],
    watch: [
      "Stateful: reusing a one-time key destroys security. Signing must run in an HSM with enforced state and backups.",
      "Not suitable for general-purpose signing where many signers or restored backups exist.",
      "HSS and XMSS^MT are excluded from CNSA 2.0.",
    ],
    params: [
      { label: "LMS / XMSS", level: null, publicKey: null, secretKey: null, artifact: null, artifactLabel: "—", note: "Sizes and security categories vary by tree height and parameter set." },
    ],
    speed: "varies",
    useCases: ["Firmware signing", "Secure boot", "Software updates", "Long-lived roots"],
    accent: "sig",
    sources: [
      { label: "NIST SP 800-208", href: "https://csrc.nist.gov/pubs/sp/800/208/final" },
    ],
  },
  {
    id: "x25519mlkem768",
    name: "X25519MLKEM768",
    aka: "Hybrid TLS group · codepoint 4588",
    standard: "RFC 10024 · TLS 1.3",
    kind: "hybrid",
    family: "ECDH + ML-KEM",
    status: "final",
    statusLabel: "Deployed · browser and CDN default",
    published: "2024–2026",
    basis:
      "Runs X25519 and ML-KEM-768 in parallel and combines both shared secrets. Security holds if either component holds.",
    summary:
      "The construction that made post-quantum HTTPS real. Not a NIST algorithm — a composition of one — but it is the single most important deployment artifact on this page.",
    why: [
      "On by default in Chrome and most major edges; roughly 70% of human HTTPS traffic negotiated it in 2026.",
      "No worse than X25519 if ML-KEM breaks, and post-quantum if X25519 breaks.",
      "The same shape — classical + PQ, concatenate and KDF — repeats in SSH, IPsec and messaging.",
    ],
    watch: [
      "Protects confidentiality, not authentication: the certificate is still classical.",
      "Adds about 2.3 kB to the handshake; watch initial congestion windows and MTU.",
      "Client-to-edge support is not edge-to-origin support. Verify both legs.",
    ],
    params: [
      { label: "Client share", level: 3, publicKey: null, secretKey: null, artifact: 1216, artifactLabel: "share", note: "ML-KEM-768 encapsulation key (1184) + X25519 (32)." },
      { label: "Server share", level: 3, publicKey: null, secretKey: null, artifact: 1120, artifactLabel: "share", note: "ML-KEM-768 ciphertext (1088) + X25519 (32)." },
    ],
    speed: "fast",
    useCases: ["HTTPS", "gRPC", "Service mesh", "Any TLS 1.3 terminator"],
    accent: "kem",
    sources: [
      { label: "RFC 10024 · PQ/T hybrid key agreement for TLS 1.3", href: "https://www.rfc-editor.org/rfc/rfc10024" },
    ],
  },
];

/** Baselines for the size comparison. Not post-quantum; shown for scale. */
export const baselines = [
  { label: "RSA-2048", publicKey: 256, secretKey: null, artifact: 256, artifactLabel: "signature" as const },
  { label: "ECDSA P-256", publicKey: 65, secretKey: 32, artifact: 64, artifactLabel: "signature" as const },
  { label: "Ed25519", publicKey: 32, secretKey: 32, artifact: 64, artifactLabel: "signature" as const },
];

export const algoById = Object.fromEntries(algorithms.map((a) => [a.id, a]));

export function fmtBytes(n: number | null): string {
  if (n === null) return "—";
  if (n >= 1000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)} kB`;
  return `${n} B`;
}
