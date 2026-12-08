export interface Term {
  term: string;
  short: string;
  body: string;
  group: "Threat" | "Algorithms" | "Protocols" | "Deployment" | "Policy" | "Hardware";
  see?: string[];
}

export const glossary: Term[] = [
  {
    term: "Post-quantum cryptography (PQC)",
    short: "Cryptography that runs on classical computers and resists quantum attacks.",
    body: "PQC is software and hardware cryptography built on problems believed hard for quantum computers — lattices, codes, hashes — as opposed to quantum cryptography, which needs quantum hardware.",
    group: "Threat",
  },
  {
    term: "CRQC",
    short: "Cryptographically relevant quantum computer.",
    body: "A quantum computer large and reliable enough to break the public-key cryptography actually deployed. No such machine is publicly known to exist; the migration is driven by the risk and the long lead time.",
    group: "Threat",
  },
  {
    term: "Q-Day",
    short: "The day a CRQC breaks deployed public-key crypto.",
    body: "A shorthand, not a date. Estimates vary widely; the useful planning question is not 'when' but 'how long must this data stay secret?'.",
    group: "Threat",
  },
  {
    term: "Shor's algorithm",
    short: "Quantum factoring and discrete logarithms in polynomial time.",
    body: "Breaks RSA, finite-field Diffie-Hellman and elliptic-curve cryptography. This is why every key exchange and signature based on those problems must be replaced.",
    group: "Threat",
  },
  {
    term: "Grover's algorithm",
    short: "Quadratic speedup for unstructured search.",
    body: "Reduces the effective security of a symmetric key by half: AES-256 behaves like AES-128 against a quantum attacker. That is still infeasible, so AES-256 and SHA-384 remain safe choices.",
    group: "Threat",
  },
  {
    term: "Harvest now, decrypt later (HNDL)",
    short: "Record ciphertext today, break it when a quantum computer exists.",
    body: "The reason confidentiality migration is urgent even without a CRQC. Any long-lived secret sent over a classical key exchange is already exposed to future decryption.",
    group: "Threat",
  },
  {
    term: "Mosca's inequality",
    short: "If X + Y > Z, your data is at risk.",
    body: "X is how long data must stay secret, Y is how long migration takes, Z is the time until a CRQC. If the sum exceeds Z, you are already late.",
    group: "Threat",
  },
  {
    term: "Crypto-agility",
    short: "The ability to change algorithms without changing the product.",
    body: "Algorithm identifiers, versioned keys, negotiable protocols and a key inventory. The most durable defense against being wrong about which algorithm wins.",
    group: "Deployment",
  },
  {
    term: "Cryptographic bill of materials (CBOM)",
    short: "A machine-readable inventory of algorithms, keys and certificates.",
    body: "The post-quantum migration starts with discovery. A CBOM records where each algorithm is used, its owner, its expiry and whether it is exposed. CycloneDX has a CBOM profile.",
    group: "Deployment",
  },
  {
    term: "Hybrid cryptography",
    short: "Combine a classical and a post-quantum scheme; stay secure if either holds.",
    body: "The standard migration pattern. X25519MLKEM768 in TLS and mlkem768x25519-sha256 in SSH are hybrids. Hybrids protect against the possibility that a new algorithm is broken.",
    group: "Algorithms",
  },
  {
    term: "Composite cryptography",
    short: "A single key or signature that combines two algorithms.",
    body: "Different from a hybrid protocol: the composition is inside one object, such as a composite certificate. Useful where the wire format has room for only one key or signature.",
    group: "Algorithms",
  },
  {
    term: "KEM",
    short: "Key encapsulation mechanism.",
    body: "A public-key operation that establishes a shared symmetric key. The sender encapsulates to the recipient's public key and gets a ciphertext; the recipient decapsulates with the private key.",
    group: "Algorithms",
  },
  {
    term: "Encapsulation / decapsulation",
    short: "The two halves of a KEM.",
    body: "Encapsulate(public key) → (ciphertext, shared secret). Decapsulate(private key, ciphertext) → shared secret. Neither operation encrypts arbitrary data.",
    group: "Algorithms",
  },
  {
    term: "Implicit rejection",
    short: "Return a pseudorandom secret for an invalid ciphertext instead of an error.",
    body: "ML-KEM's chosen behavior. It prevents an attacker from using decapsulation failures as an oracle. Implementations must not 'fix' it by returning an error.",
    group: "Algorithms",
  },
  {
    term: "ML-KEM",
    short: "FIPS 203, the module-lattice KEM formerly known as Kyber.",
    body: "The default post-quantum key establishment algorithm. Parameter sets 512, 768 and 1024 map to NIST security levels 1, 3 and 5.",
    group: "Algorithms",
  },
  {
    term: "ML-DSA",
    short: "FIPS 204, the module-lattice signature formerly known as Dilithium.",
    body: "The default post-quantum signature. Parameter sets 44, 65 and 87 map to levels 2, 3 and 5. Signatures are 2.4–4.6 kB.",
    group: "Algorithms",
  },
  {
    term: "SLH-DSA",
    short: "FIPS 205, the stateless hash-based signature formerly known as SPHINCS+.",
    body: "Very conservative, very large signatures (7.9–49.9 kB), slow signing. Best for long-lived roots and firmware where size is not the constraint.",
    group: "Algorithms",
  },
  {
    term: "FN-DSA",
    short: "The expected FIPS 206, derived from Falcon.",
    body: "Compact lattice signatures (666–1280 bytes) for size-constrained protocols. Not published as of late 2026; NIST was still revising the specification.",
    group: "Algorithms",
  },
  {
    term: "HQC",
    short: "A code-based KEM selected as a backup to ML-KEM.",
    body: "Chosen in March 2025 for algorithm diversity. Larger keys and ciphertexts than ML-KEM, with a final standard expected around 2027.",
    group: "Algorithms",
  },
  {
    term: "LMS / XMSS",
    short: "Stateful hash-based signatures approved by SP 800-208.",
    body: "The standard choice for firmware and code signing, and explicitly approved by CNSA 2.0. Each one-time key may be used exactly once, so signing state must be managed in an HSM.",
    group: "Algorithms",
  },
  {
    term: "Stateful signature",
    short: "A signature scheme whose private key changes with every use.",
    body: "LMS and XMSS consume a one-time key per signature. Restoring an old backup or cloning a signer can reuse a key and destroy security. Stateless schemes such as SLH-DSA avoid this.",
    group: "Algorithms",
  },
  {
    term: "NIST security category",
    short: "A rough equivalence to AES key search.",
    body: "Category 1 ≈ AES-128, 3 ≈ AES-192, 5 ≈ AES-256. It compares attack cost, not a proven security level. Pick the category your policy requires, not the biggest number.",
    group: "Algorithms",
  },
  {
    term: "X25519MLKEM768",
    short: "The hybrid TLS group that made post-quantum HTTPS real.",
    body: "Combines X25519 and ML-KEM-768. On by default in Chrome and many edges; the de facto interoperability target for TLS 1.3.",
    group: "Protocols",
  },
  {
    term: "X-Wing",
    short: "A general-purpose hybrid KEM built from X25519 and ML-KEM-768.",
    body: "A complete KEM with a clean combiner, usable outside TLS. Related to, but not the same as, the TLS named group.",
    group: "Protocols",
  },
  {
    term: "PQXDH",
    short: "Signal's post-quantum extension to X3DH.",
    body: "Adds a pre-standard CRYSTALS-Kyber-1024 encapsulation to the initial asynchronous handshake. Deployed in Signal; authentication still relies on classical signatures.",
    group: "Protocols",
  },
  {
    term: "PQ3",
    short: "Apple's iMessage protocol with post-quantum establishment and rekeying.",
    body: "Combines pre-standard Kyber-1024 establishment with Kyber-768 rekeying and classical primitives. Apple describes it as Level 3: PQ protection for initial key establishment and the ongoing exchange.",
    group: "Protocols",
  },
  {
    term: "MLS",
    short: "Messaging Layer Security, RFC 9420.",
    body: "A group messaging protocol with a tree-based key schedule and ciphersuite agility. ML-KEM and hybrid ciphersuites remain in standardization; RFC 9420 alone does not make a deployment post-quantum.",
    group: "Protocols",
  },
  {
    term: "RFC 9370",
    short: "Multiple key exchanges in IKEv2.",
    body: "Lets IPsec run a classical and a post-quantum exchange in one negotiation. The mechanism behind hybrid VPN tunnels.",
    group: "Protocols",
  },
  {
    term: "RFC 10042",
    short: "Hybrid ML-KEM key exchange for SSH.",
    body: "Standardizes mlkem768x25519-sha256 and two NIST-curve variants. OpenSSH made the first one its default in 10.0.",
    group: "Protocols",
  },
  {
    term: "RFC 9980",
    short: "Post-quantum cryptography in OpenPGP.",
    body: "Defines ML-KEM and ML-DSA for OpenPGP keys and messages, published June 2026. Client support is still early.",
    group: "Protocols",
  },
  {
    term: "DNSSEC",
    short: "Signatures over DNS records.",
    body: "Protects integrity, not confidentiality. Post-quantum signatures are large, so DNSSEC migration is as much an MTU and fragmentation problem as a cryptographic one.",
    group: "Protocols",
  },
  {
    term: "RPKI",
    short: "A signed repository of which network owns which IP space.",
    body: "Route origin authorizations are classically signed. A quantum forger could mint ROAs for address space it does not own, which is why RPKI is on the long-term migration list.",
    group: "Protocols",
  },
  {
    term: "MACsec",
    short: "Layer-2 Ethernet encryption at line rate.",
    body: "IEEE 802.1AE. The data cipher is AES-GCM and already safe; the EAP-TLS key exchange that establishes the keys is the classical part.",
    group: "Protocols",
  },
  {
    term: "Envelope encryption",
    short: "Encrypt data with a DEK, encrypt the DEK with a KEK.",
    body: "The dominant cloud pattern. AES protects the data; the KEK — often RSA or ECDH — is the post-quantum weak point.",
    group: "Deployment",
  },
  {
    term: "KEK / DEK",
    short: "Key-encrypting key and data-encrypting key.",
    body: "The DEK encrypts data; the KEK wraps the DEK. Rotating a KEK is cheap; re-encrypting data is not. That asymmetry drives most storage migration plans.",
    group: "Deployment",
  },
  {
    term: "Perfect forward secrecy (PFS)",
    short: "Session keys are not recoverable from long-term keys.",
    body: "PFS limits the damage of a stolen long-term key, but it does not help against harvest-now-decrypt-later if the key exchange itself is classical.",
    group: "Deployment",
  },
  {
    term: "Ratcheting",
    short: "Deriving new keys as a conversation progresses.",
    body: "The Double Ratchet gives forward secrecy and post-compromise security. A post-quantum ratchet (as in Signal's Triple Ratchet) keeps that property under PQ assumptions.",
    group: "Deployment",
  },
  {
    term: "TEE / enclave",
    short: "A hardware-isolated execution environment.",
    body: "Protects data in use, but its attestation and sealed-key release are still classical. Confidential computing reduces blast radius; it does not make you quantum-safe.",
    group: "Hardware",
  },
  {
    term: "Attestation",
    short: "A signed statement about what code is running where.",
    body: "Usually an ECDSA quote from a TPM or TEE. Post-quantum attestation requires new roots and new hardware generations.",
    group: "Hardware",
  },
  {
    term: "HSM",
    short: "Hardware security module.",
    body: "Tamper-resistant key storage and cryptographic operations. PQ-capable HSMs exist for ML-DSA and ML-KEM; firmware and validation matter more than the datasheet.",
    group: "Hardware",
  },
  {
    term: "TPM",
    short: "Trusted Platform Module.",
    body: "A commodity root of trust in most PCs and servers. TPM 2.0's post-quantum command set is still being standardized, so most installed TPMs will remain classical.",
    group: "Hardware",
  },
  {
    term: "Secure boot",
    short: "A chain of signatures from boot ROM to the OS.",
    body: "If any link is forgeable, an attacker can install persistent firmware. The verifier's storage and the fused root key determine what algorithm you can migrate to.",
    group: "Hardware",
  },
  {
    term: "CNSA 2.0",
    short: "NSA's algorithm suite for National Security Systems.",
    body: "Requires ML-KEM-1024, ML-DSA-87, AES-256, SHA-384/512, and LMS/XMSS for firmware. New NSS acquisitions must comply from January 2027.",
    group: "Policy",
  },
  {
    term: "NIST IR 8547",
    short: "The NIST transition report, finalized October 2026.",
    body: "Deprecates quantum-vulnerable public-key algorithms after 2030 and disallows them under NIST standards after 2035. Federal high-value and high-impact systems must migrate key establishment by 2030 and signatures by 2031.",
    group: "Policy",
  },
  {
    term: "UK NCSC timeline",
    short: "2028 discovery, 2031 high-priority, 2035 complete.",
    body: "The UK's migration milestones: know your cryptography and have a plan by 2028, execute the highest-priority work by 2031, finish by 2035.",
    group: "Policy",
  },
  {
    term: "EU PQC roadmap",
    short: "Start by end-2026; high-risk by 2030; medium-risk by 2035.",
    body: "The NIS Cooperation Group's coordinated implementation roadmap asks member states to begin the transition by the end of 2026 and complete high-risk use cases by 2030.",
    group: "Policy",
  },
  {
    term: "QKD",
    short: "Quantum key distribution.",
    body: "Uses quantum physics to distribute keys. It solves a different problem from PQC, needs dedicated hardware and distance limits, and does not authenticate users by itself. NIST and NSA do not require it for PQC migration.",
    group: "Threat",
  },
  {
    term: "QRNG",
    short: "Quantum random number generation.",
    body: "Uses quantum processes to produce randomness. Useful for entropy, but not a substitute for post-quantum algorithms; a good CSPRNG seeded properly is usually sufficient.",
    group: "Threat",
  },
];

export const glossaryGroups = [
  "Threat",
  "Algorithms",
  "Protocols",
  "Deployment",
  "Hardware",
  "Policy",
] as const;
