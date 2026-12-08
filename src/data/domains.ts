import type { Domain } from "@/lib/types";

/**
 * Status is a statement about interoperable, deployable support — not about
 * whether the mathematics is finished. See the Atlas legend.
 *
 * Verified against public standards and vendor documentation in December 2026.
 */
export const domains: Domain[] = [
  // ───────────────────────────── silicon ─────────────────────────────
  {
    slug: "secure-boot",
    name: "Secure boot & firmware",
    short: "Boot ROM → UEFI → OS. The chain that decides what code is allowed to run.",
    layer: "silicon",
    glyph: "shield",
    status: "available",
    statusNote:
      "LMS/XMSS approved since SP 800-208 (2020); ML-DSA support is appearing in UEFI and silicon vendor tooling.",
    exposure: "authenticity",
    urgency: 3,
    shelfLife: "10–25 years (device lifetime)",
    headline:
      "A boot chain signed with RSA in 2026 can be forged the day a CRQC arrives — and the device will still be in service.",
    threat:
      "Firmware and boot images are verified with RSA or ECDSA. An attacker who can forge those signatures can install persistent bootkit-level code that survives an OS reinstall. Keys are often fused at manufacture, so the algorithm is frozen for the product's life.",
    today:
      "Dual-sign firmware: keep the classical signature for compatibility, add LMS or XMSS (SP 800-208), or ML-DSA where the boot ROM can hold a larger public key. Prefer stateful hash-based signatures for firmware: their assumptions are the most conservative. Treat signing state as a production secret.",
    steps: [
      "Inventory every signature in the chain: boot ROM, UEFI, option ROMs, kernel modules, BMC, peripheral firmware.",
      "Check whether the verifier has room for larger keys and signatures — this is a silicon constraint, not a software one.",
      "Add a second, post-quantum signature over the same image; never remove the classical one before the fleet can verify it.",
      "Run LMS/XMSS signing on an HSM with enforced one-time-key state, and rehearse state recovery.",
      "Keep a long-lived offline root and publish verification keys in the platform trust store.",
    ],
    verify: {
      lang: "shell",
      caption: "Hash classical RSA/ECDSA signatures; use one-shot verification for ML-DSA or SLH-DSA.",
      code: "# RSA / ECDSA (match the signer's digest)\nopenssl dgst -sha256 -verify fw-pub.pem \\\n  -signature firmware.sig firmware.bin\n\n# ML-DSA / SLH-DSA (OpenSSL 3.5+)\nopenssl pkeyutl -verify -pubin -inkey fw-pub.pem \\\n  -in firmware.bin -sigfile firmware.sig",
    },
    reality:
      "UEFI has a defined path for hash-based signatures, but most fleets still verify RSA-2048. A post-quantum boot chain is a hardware refresh cycle, not a patch.",
    tools: ["lms-xmss", "ml-dsa", "slh-dsa"],
    standards: ["NIST SP 800-208", "FIPS 204", "FIPS 205", "CNSA 2.0"],
    related: ["tpm-hsm", "os-updates", "code-signing"],
  },
  {
    slug: "tpm-hsm",
    name: "TPMs, HSMs & roots of trust",
    short: "The chips that hold keys you cannot export — and the anchors that issue everything else.",
    layer: "silicon",
    glyph: "cpu",
    status: "available",
    statusNote:
      "HSM vendors ship ML-DSA and ML-KEM firmware; TPM 2.0 post-quantum command support is still being standardized.",
    exposure: "both",
    urgency: 3,
    shelfLife: "10–20 years",
    headline:
      "The root of trust is the last thing to migrate and the first thing an attacker targets.",
    threat:
      "Keys generated inside a TPM or HSM are protected by the device's own algorithms and key wrapping. If the wrapping key is RSA or ECDH, a future adversary who extracts a backup can unwrap it. A root CA key that signs with ECDSA can mint trusted certificates once signatures are forgeable.",
    today:
      "Generate new roots with ML-DSA, or SLH-DSA for the most conservative root, and keep classical roots alongside during transition. Issue separate classical and PQ leaf chains; do not assume one X.509 certificate can carry both signatures. For key wrapping, move to ML-KEM or a hybrid inside the HSM's supported profile; AES-256 remains fine.",
    steps: [
      "Separate root, intermediate and leaf lifetimes. Roots need PQ first because they outlive everything.",
      "Ask vendors for FIPS 140-3 validated ML-DSA/ML-KEM firmware and the exact key-wrapping scheme, not just “PQC support”.",
      "Test cross-signing in both directions: PQ root → classical intermediate, and classical root → PQ intermediate.",
      "Plan for larger keys in constrained stores — a TPM NVRAM index has a hard size limit.",
      "Document a dual-algorithm ceremony, including quorum, audit and rollback.",
    ],
    verify: {
      lang: "shell",
      caption: "Ask a TPM which algorithms it can actually perform.",
      code: "tpm2_getcap algorithms \\\n  | grep -Ei 'mlkem|mldsa|kyber|dilithium'",
    },
    reality:
      "Discrete HSMs with ML-DSA exist; TPM 2.0 is a slow-moving specification and most installed TPMs will never speak PQC. Treat the TPM as a classical anchor and put PQ keys in software or a PQ-capable HSM.",
    tools: ["ml-dsa", "ml-kem", "slh-dsa"],
    standards: ["FIPS 140-3", "FIPS 203", "FIPS 204", "TPM 2.0"],
    related: ["secure-boot", "pki", "hardware-auth"],
  },

  // ───────────────────────────── host ─────────────────────────────
  {
    slug: "ssh",
    name: "SSH",
    short: "Remote shells, Git, file transfer and the automation fabric of every fleet.",
    layer: "host",
    glyph: "terminal",
    status: "deployed",
    statusNote:
      "OpenSSH 10.0 made mlkem768x25519-sha256 the default (April 2025); 10.6 added hybrid ML-DSA host and user signatures (October 2026).",
    exposure: "both",
    urgency: 3,
    shelfLife: "Session keys are short; host keys live 5–10 years.",
    headline:
      "The easiest migration you will do — unless you are still pinning algorithms in config.",
    threat:
      "SSH key exchange is ECDH or finite-field DH. Recorded sessions can be decrypted later. Host keys and user keys are Ed25519 or RSA, so a future forger can impersonate any server or user that still trusts the old key.",
    today:
      "Upgrade to OpenSSH 10.x and leave the defaults alone. Verify the negotiated KEX on both ends. Add the hybrid ML-DSA signature algorithm to host-key and CA policies where the estate supports it, and remove modp/DH group exchange from allowed lists.",
    steps: [
      "Inventory OpenSSH versions across servers, jump hosts, network gear and CI runners.",
      "Remove KexAlgorithms overrides that exclude mlkem768x25519-sha256.",
      "Keep WarnWeakCrypto enabled (default in 10.x) and alert on the warning — it is a free inventory feed.",
      "Generate new host keys with the hybrid signature type; keep the classical key during rollout.",
      "Pin the PQ KEX in client config only after every server you depend on supports it.",
    ],
    verify: {
      lang: "shell",
      caption: "List supported key exchanges, then inspect what a real session negotiated.",
      code: "ssh -Q kex | grep -E 'mlkem|sntrup'\nssh -vvv host 2>&1 | grep -i 'kex: algorithm'",
    },
    reality:
      "Key exchange is solved; authentication is not. Most fleets still authenticate with Ed25519 keys, and hardware tokens and SSH CAs need a separate PQ plan. The session is protected, but a stolen identity is not.",
    tools: ["ml-kem", "ml-dsa"],
    standards: ["RFC 10042", "RFC 4253", "FIPS 203", "FIPS 204"],
    related: ["tls", "pki", "secrets-kms"],
  },
  {
    slug: "disk-encryption",
    name: "Disk & volume encryption",
    short: "LUKS, BitLocker, FileVault and the keys that unlock them.",
    layer: "host",
    glyph: "disk",
    status: "deployed",
    statusNote:
      "AES-256-XTS is already quantum-resistant. The migration is in key wrapping, escrow and recovery — not the bulk cipher.",
    exposure: "confidentiality",
    urgency: 2,
    shelfLife: "Lifetime of the device plus its backups",
    headline:
      "Your disk cipher is fine. The key that wraps it probably is not.",
    threat:
      "Grover's algorithm weakens brute force on symmetric keys, but AES-256 still offers roughly 128-bit post-quantum security — not a practical break. The real exposure is RSA/ECDH wrapping of volume keys, recovery escrow protected by classical PKI, and backups that outlive the device.",
    today:
      "Keep AES-256-XTS. Audit how the volume key is wrapped and escrowed: move network-bound escrow and KMS wrapping to ML-KEM or hybrid, and re-wrap archived recovery material. Raise PBKDF work factors for passphrase unlock as insurance.",
    steps: [
      "Confirm the bulk cipher is AES-256 (XTS for volumes, GCM for files). Do not drop to a smaller key.",
      "Map every copy of the volume key: TPM seal, recovery escrow, backup, KMS.",
      "Replace classical public-key wrapping with hybrid ML-KEM where the platform supports it.",
      "Re-wrap recovery keys stored in systems that will still exist after 2030.",
      "Test restore before rotation — a PQ escrow you cannot restore is an outage.",
    ],
    verify: {
      lang: "shell",
      caption: "Inspect the cipher and key derivation, then list recovery protectors.",
      code: "cryptsetup luksDump /dev/nvme0n1p3 | grep -E 'Cipher|Key'\nmanage-bde -status C:",
    },
    reality:
      "Vendors rarely expose the wrapping algorithm, so this is a vendor-question problem. The good news: no bulk re-encryption is needed, only key re-wrapping.",
    tools: ["ml-kem", "sym"],
    standards: ["FIPS 197", "FIPS 203", "NIST SP 800-111"],
    related: ["storage", "backups", "secrets-kms"],
  },
  {
    slug: "os-updates",
    name: "OS & package updates",
    short: "apt, dnf, Windows Update, macOS updates, OTA images.",
    layer: "host",
    glyph: "package",
    status: "available",
    statusNote:
      "ML-DSA and LMS tooling exists; distribution signing keys are overwhelmingly still RSA or Ed25519.",
    exposure: "authenticity",
    urgency: 3,
    shelfLife: "10+ years of supported releases",
    headline:
      "An update channel is a remote code execution primitive with a trust badge.",
    threat:
      "Package metadata and repository signatures are classical. A forger who can sign a repository can push a malicious update to every host that trusts it — no exploit needed. Long-term-support releases keep those keys alive for a decade.",
    today:
      "Add a second signature over repository metadata and package indexes with ML-DSA, and teach clients to verify both. For firmware and boot-critical packages, prefer LMS/XMSS. Keep key custody in an HSM and publish a signed key-transition statement.",
    steps: [
      "Inventory repository keys, image-signing keys and OTA roots by expiry and algorithm.",
      "Introduce a PQ signature alongside the existing one; clients verify classical plus PQ.",
      "Publish the new public keys through the old, still-trusted channel — the bootstrapping problem.",
      "Add a revocation and rollback path that works if the PQ key is compromised.",
      "Track devices that cannot verify larger signatures; those need a firmware refresh.",
    ],
    verify: {
      lang: "shell",
      caption: "List the public keys your package manager trusts.",
      code: "rpm -q gpg-pubkey --qf '%{summary} %{version}\\n'\napt-key list 2>/dev/null",
    },
    reality:
      "Repository formats vary in how much room they leave for a second signature. Debian, RPM and Windows each need a different design; there is no single “turn on PQC” switch.",
    tools: ["ml-dsa", "lms-xmss", "slh-dsa"],
    standards: ["FIPS 204", "NIST SP 800-208", "CNSA 2.0"],
    related: ["secure-boot", "code-signing", "containers"],
  },
  {
    slug: "secrets-kms",
    name: "Secrets managers & KMS",
    short: "Vault, cloud KMS, HSM-backed envelope encryption, credential brokers.",
    layer: "host",
    glyph: "filekey",
    status: "available",
    statusNote:
      "AWS KMS added ML-DSA signing in 2025 and ML-KEM keys with Encapsulate/Decapsulate APIs in October 2026; other clouds are moving at different speeds.",
    exposure: "both",
    urgency: 3,
    shelfLife: "Secrets outlive the systems that created them",
    headline:
      "Every secret is wrapped by a key, and every key is wrapped by a decision you made years ago.",
    threat:
      "Envelope encryption protects data with AES, then protects the data key with RSA or ECDH. A recorded wrapped key plus a future quantum computer yields the data key. Signing keys in KMS are also classical, so audit logs and tokens can be forged later.",
    today:
      "Use KMS/HSM-backed ML-DSA for signing and ML-KEM (or hybrid) for wrapping where available. Keep AES-256-GCM for the data layer. Make key IDs and algorithms explicit in secret metadata so you can find what needs re-wrapping.",
    steps: [
      "Tag every key with algorithm, creation date, owner and data classification.",
      "Create PQ signing keys for tokens, artifacts and audit records; keep old verify keys active.",
      "Re-wrap long-lived secrets with a PQ or hybrid KEK; destroy the old wrapped copy.",
      "Enforce rotation and separate duties between key admins and secret consumers.",
      "Export an offline recovery bundle protected by a PQ public key, not a password alone.",
    ],
    verify: {
      lang: "shell",
      caption: "Inspect the key spec, not just the key ID.",
      code: "aws kms list-keys --query 'Keys[].KeyId' --output text\naws kms describe-key --key-id <id> \\\n  --query 'KeyMetadata.KeySpec'",
    },
    reality:
      "Cloud KMS APIs expose algorithms unevenly. ML-DSA signing is broadly available; ML-KEM key wrapping is newer and region-dependent. Design for a mix of classical and PQ keys during the transition.",
    tools: ["ml-dsa", "ml-kem", "sym"],
    standards: ["FIPS 140-3", "FIPS 203", "FIPS 204", "KMIP 2.1"],
    related: ["databases", "storage", "kubernetes-mtls"],
  },

  // ───────────────────────────── transport ─────────────────────────────
  {
    slug: "tls",
    name: "HTTPS & TLS 1.3",
    short: "Browsers, APIs, service-to-service, gRPC and every load balancer in between.",
    layer: "transport",
    glyph: "globe",
    status: "deployed",
    statusNote:
      "X25519MLKEM768 is the default group in Chrome and much of the web; roughly 70% of human HTTPS traffic to major edges negotiated it in 2026.",
    exposure: "confidentiality",
    urgency: 3,
    shelfLife: "Session keys are short; recorded traffic lasts decades",
    headline:
      "The confidentiality half is largely solved. The certificate half is not.",
    threat:
      "TLS key exchange is ECDHE. Recorded handshakes can be broken later. Certificates and handshake signatures are still RSA/ECDSA, so server authentication is forgeable after Q-day — but that attack must be online, a different risk profile.",
    today:
      "Enable the RFC 10024 hybrid group X25519MLKEM768 on every terminator and origin. Verify it end to end — client to edge is not the same as edge to origin. Keep TLS 1.3 only, disable static RSA key exchange, and plan separately for PQ certificates. Use X-Wing for non-TLS KEM constructions, not as a TLS named group.",
    steps: [
      "Inventory every TLS terminator: CDN, load balancer, ingress, sidecar, database, SMTP, LDAP.",
      "Enable hybrid key exchange at the edge and at the origin; test with openssl s_client.",
      "Prefer ML-KEM-768 for general use; ML-KEM-1024 where policy demands CNSA 2.0 strength.",
      "Log the negotiated group and treat classical-only as a finding.",
      "Track CA/Browser Forum and your CA for ML-DSA certificate availability.",
    ],
    verify: {
      lang: "shell",
      caption: "Force the hybrid group and read back what was negotiated.",
      code: "openssl s_client -connect example.com:443 \\\n  -groups X25519MLKEM768 -tls1_3 </dev/null 2>/dev/null \\\n  | grep -i 'Negotiated TLS1.3 group'",
    },
    reality:
      "Client-to-edge PQ is everywhere; edge-to-origin is the weak link. Cloudflare reported only about 18% of origins supported the hybrid group in late 2026. If you terminate at a CDN and re-originate classically, that hop is still exposed.",
    tools: ["ml-kem", "ml-dsa"],
    standards: ["TLS 1.3 (RFC 9846)", "RFC 10024", "FIPS 203"],
    related: ["pki", "ssh", "ipsec-vpn"],
  },
  {
    slug: "ipsec-vpn",
    name: "IPsec & site-to-site VPN",
    short: "IKEv2, firewall tunnels, SD-WAN overlays, remote access concentrators.",
    layer: "transport",
    glyph: "router",
    status: "drafting",
    statusNote:
      "RFC 9370 standardizes multiple IKEv2 key exchanges; the ML-KEM transform profile is still in the RFC Editor queue. Major firewall vendors shipped implementations in 2026, so peer interoperability needs testing.",
    exposure: "confidentiality",
    urgency: 3,
    shelfLife: "Tunnel data can be recorded; security associations rekey",
    headline:
      "A VPN is a long-lived pipe between two places that both think the other is authenticated.",
    threat:
      "IKEv2 uses DH/ECDH for the IKE SA and child SAs. Recorded tunnels can be decrypted later. Authentication uses RSA/ECDSA certificates or PSKs, so a forger can impersonate a peer after Q-day.",
    today:
      "Use a vendor-validated hybrid based on RFC 9370 and the finalizing IKEv2 ML-KEM profile — ML-KEM-768 or -1024 plus ECDH — with identical transform support on both peers. Keep AES-256-GCM and SHA-384 or better. Replace certificate-based peer authentication with ML-DSA when your vendor supports it; until then, use strong PSKs as a second factor of trust.",
    steps: [
      "Audit every tunnel: peer model, IKE version, DH group, authentication method, rekey lifetime.",
      "Upgrade both ends before enabling hybrid — IKEv2 fails closed, which is good.",
      "Shorten child SA lifetimes while a classical fallback remains possible.",
      "Remove IKEv1, aggressive mode and DH groups below 2048 bits.",
      "Test failover and MTU: larger PQ payloads can fragment IKE when PMTUD is broken.",
    ],
    verify: {
      lang: "shell",
      caption: "Most platforms expose the negotiated DH/KEM group in the SA detail view.",
      code: "# Cisco-style\nshow crypto ikev2 sa detail\n# strongSwan\nswanctl --list-sas",
    },
    reality:
      "Interoperability is the limiter: one old peer pins the whole tunnel to classical. Segment your mesh so high-value paths can run hybrid even if legacy branches cannot.",
    tools: ["ml-kem", "ml-dsa"],
    standards: ["RFC 9370", "draft-ietf-ipsecme-ikev2-mlkem", "RFC 7296", "FIPS 203"],
    related: ["wireguard", "tls", "macsec"],
  },
  {
    slug: "wireguard",
    name: "WireGuard",
    short: "The default VPN of cloud, Kubernetes and homelabs — deliberately minimal.",
    layer: "transport",
    glyph: "link",
    status: "gap",
    statusNote:
      "WireGuard has no native PQ key exchange. The practical path is provisioning a pre-shared key over a PQ-protected channel.",
    exposure: "confidentiality",
    urgency: 2,
    shelfLife: "Recorded tunnel traffic",
    headline:
      "Minimalism is a feature until you need to add a KEM.",
    threat:
      "WireGuard's Noise handshake is X25519 only. Recording the handshake and later breaking X25519 yields the session keys. There is no algorithm-negotiation field to bolt a hybrid onto.",
    today:
      "Use WireGuard inside a PQ-protected outer tunnel (TLS or IPsec), or distribute WireGuard's 32-byte pre-shared key through an ML-KEM-protected channel and rotate it frequently. Watch the IETF and implementation work; do not assume a config flag exists.",
    steps: [
      "Classify WireGuard links: mesh, remote access, site-to-site, transit.",
      "For high-value links, wrap WireGuard in a PQ TLS/IPsec tunnel, or move them to a PQ-capable VPN.",
      "If using a PSK, provision it over an ML-KEM channel and rotate whenever peers change.",
      "Keep the PSK out of config-management plaintext; treat it as a key, not a setting.",
      "Track upstream — a standardized hybrid handshake is not done yet.",
    ],
    verify: {
      lang: "shell",
      caption: "WireGuard will show a handshake, but not a PQ one. That absence is the finding.",
      code: "wg show interfaces\nwg show <if> latest-handshakes\nwg show <if> endpoints",
    },
    reality:
      "WireGuard's design intentionally refuses negotiation, so PQ support is a protocol revision, not an extension. Most “post-quantum WireGuard” products are wrappers or PSK provisioning, not a new handshake.",
    tools: ["ml-kem"],
    standards: ["WireGuard protocol", "Noise IK", "draft PQC profiles"],
    related: ["ipsec-vpn", "tls", "secrets-kms"],
  },
  {
    slug: "macsec",
    name: "MACsec & link encryption",
    short: "Switch-to-switch and router-to-router Ethernet, data-center fabric, 800G links.",
    layer: "transport",
    glyph: "network",
    status: "available",
    statusNote:
      "Cisco and others added ML-KEM-based EAP-TLS key exchange for MACsec in 2026; the line-rate cipher remains AES-GCM.",
    exposure: "confidentiality",
    urgency: 2,
    shelfLife: "Link data; long-lived captures",
    headline:
      "Line-rate encryption with a control plane that still uses ECDH.",
    threat:
      "MACsec encrypts frames with AES-GCM at line rate — quantum-safe — but CAK/SAK distribution and EAP-TLS authentication use classical key exchange and signatures. Compromise the control plane and you get the keys.",
    today:
      "Move EAP-TLS for MACsec to hybrid TLS (X25519MLKEM768) and PQ device certificates where supported. Keep AES-256-GCM. Segment legacy switches so one classical link does not define the security of the fabric.",
    steps: [
      "Map the MACsec key hierarchy: CAK, CKN, SAK, and how they are provisioned.",
      "Upgrade EAP-TLS authenticators to hybrid key exchange; verify the negotiated group.",
      "Issue device certificates from a PQ-capable private CA.",
      "Set rekey intervals based on data sensitivity, not defaults.",
      "Test throughput and jumbo-frame behavior with larger handshake messages.",
    ],
    verify: {
      lang: "shell",
      caption: "Vendor-specific: look for the EAP-TLS group and the MACsec cipher suite.",
      code: "show macsec status\nshow dot1x session details",
    },
    reality:
      "MACsec is a data-center and carrier feature; most enterprises never turn it on. If you do, the control plane is the part to migrate.",
    tools: ["ml-kem", "ml-dsa", "sym"],
    standards: ["IEEE 802.1AE", "EAP-TLS", "RFC 9846", "FIPS 203"],
    related: ["ipsec-vpn", "tls", "pki"],
  },
  {
    slug: "wifi",
    name: "Wi-Fi & wireless access",
    short: "WPA3, enterprise EAP-TLS, OWE, public hotspots, mesh backhaul.",
    layer: "transport",
    glyph: "wifi",
    status: "drafting",
    statusNote:
      "The Wireless Broadband Alliance has a quantum-safe Wi-Fi workstream; hybrid ML-KEM for OWE/FILS has been validated in research, not standardized.",
    exposure: "confidentiality",
    urgency: 2,
    shelfLife: "Association traffic; captured frames",
    headline:
      "Every laptop in the building associates with an AP that negotiated a classical key.",
    threat:
      "WPA3's SAE and enterprise EAP-TLS use ECDH. Captured handshakes can be broken later. Open networks with OWE have the same problem. Roaming and mesh backhaul multiply the links.",
    today:
      "Prefer WPA3-Enterprise with EAP-TLS, and put the RADIUS chain on hybrid TLS now. For high-security sites, add a PQ VPN overlay rather than waiting for 802.11 to standardize a hybrid handshake. Disable WPA2/TKIP and open networks.",
    steps: [
      "Inventory APs, controllers and supplicants by WPA mode and EAP method.",
      "Move RADIUS/EAP-TLS to X25519MLKEM768; validate against your supplicant matrix.",
      "Use certificate-based EAP, not PEAP/MSCHAPv2, which is weaker regardless of quantum.",
      "For guest/OWE, treat PQ as unavailable and require an overlay VPN for sensitive use.",
      "Plan AP firmware refresh cycles; most APs will not get a new handshake in place.",
    ],
    verify: {
      lang: "shell",
      caption: "Check the association's authentication and cipher.",
      code: "netsh wlan show interfaces\niw dev wlan0 link",
    },
    reality:
      "802.11 standardization is slow and the installed AP base is huge. The realistic near-term move is protecting the authentication path (RADIUS) and layering a PQ tunnel for sensitive traffic.",
    tools: ["ml-kem", "ml-dsa"],
    standards: ["IEEE 802.11ax/be", "WPA3", "EAP-TLS", "WBA PQC work"],
    related: ["cellular", "tls", "identity-sso"],
  },
  {
    slug: "cellular",
    name: "5G, roaming & subscriber identity",
    short: "SUCI, AKA, GTP, roaming interconnect, network slicing, O-RAN.",
    layer: "transport",
    glyph: "radio",
    status: "drafting",
    statusNote:
      "3GPP finished its PQC study and started normative work; the GSMA PQ Telco Network task force is publishing operator guidance.",
    exposure: "both",
    urgency: 2,
    shelfLife: "Subscriber credentials 10+ years; intercept archives longer",
    headline:
      "A telecom network is a decade-long capital asset with a two-decade key lifecycle.",
    threat:
      "5G improves subscriber privacy with SUCI, but the underlying AKA and public-key infrastructure still use classical curves. Interconnect (GTP, IPX), OAM and roaming agreements add many long-lived trust relationships.",
    today:
      "Operators: put hybrid TLS on interconnect, OAM and service-based interfaces first, then plan SIM/eSIM credential updates. Everyone else: your traffic over 5G inherits the operator's choices — use end-to-end TLS with PQ key exchange and do not rely on the radio layer alone.",
    steps: [
      "Map trust boundaries: UE↔gNB, gNB↔core, core↔core, operator↔operator.",
      "Upgrade OAM and service-based interfaces to hybrid TLS — these are software changes.",
      "Plan eSIM/SIM updates for AKA and SUCI-related keys; this is a supply-chain program.",
      "Require PQ-capable IPsec for backhaul and roaming.",
      "Align with GSMA PQTN guidance and 3GPP release timelines.",
    ],
    verify: {
      lang: "shell",
      caption: "Operator-side: inspect N2/N3 IPsec and SBI TLS negotiation logs.",
      code: "# Look for X25519MLKEM768 in SBI TLS and IKEv2 SA output\nshow crypto ikev2 sa detail",
    },
    reality:
      "Standards work is early; consumer handsets will not change quickly. End-to-end application encryption is the only part an enterprise controls.",
    tools: ["ml-kem", "ml-dsa"],
    standards: ["3GPP TS 33.501", "GSMA PQTN", "CNSA 2.0", "FIPS 203"],
    related: ["wifi", "ntn-iot", "rcs-sms"],
  },
  {
    slug: "ntn-iot",
    name: "Satellite, NTN & IoT",
    short: "Constrained devices, satellite backhaul, industrial sensors, connected vehicles.",
    layer: "transport",
    glyph: "satellite",
    status: "drafting",
    statusNote:
      "GSMA published PQC impact assessments for non-terrestrial networks and automotive in 2026; most devices in the field cannot be upgraded.",
    exposure: "both",
    urgency: 2,
    shelfLife: "10–20 years in the field",
    headline:
      "The device you ship this year will still be trusting a classical root in 2040.",
    threat:
      "Constrained devices use ECC because it is small and fast. Long deployment lifetimes, signed firmware, and satellite links with long propagation delays make both confidentiality and authenticity exposure severe — and field replacement is expensive.",
    today:
      "Design for crypto-agility at manufacture: reserve flash for larger keys, support firmware-update signing with LMS, and use hybrid key exchange where bandwidth allows. For satellite backhaul, protect the ground segment with PQ IPsec/TLS; the space link may lag.",
    steps: [
      "Add algorithm and key IDs to device identity from day one.",
      "Reserve non-volatile storage for a PQ root and a second signature.",
      "Use LMS/XMSS for firmware signing; verify the boot chain can hold the larger public key.",
      "Prefer hybrid key exchange at gateways; terminate PQ at the ground station if the device cannot.",
      "Plan a replacement cycle for devices that cannot be updated.",
    ],
    verify: {
      lang: "shell",
      caption: "Read the secure-boot and firmware signature algorithm from the device boot log.",
      code: "# Device-specific boot log\n# Look for the signature algorithm and key ID",
    },
    reality:
      "There is no retrofit for a microcontroller with 32 KiB of flash. Buy agility, and treat the gateway as the cryptographic boundary for legacy fleets.",
    tools: ["lms-xmss", "ml-kem", "ml-dsa"],
    standards: ["GSMA PQ.07", "NIST SP 800-208", "3GPP NTN", "FIPS 203"],
    related: ["cellular", "secure-boot", "tpm-hsm"],
  },

  // ───────────────────────────── naming ─────────────────────────────
  {
    slug: "dnssec",
    name: "DNSSEC & DNS privacy",
    short: "Signed zones, validating resolvers, DoH/DoT, and the packet-size problem.",
    layer: "naming",
    glyph: "sitemap",
    status: "drafting",
    statusNote:
      "Cloudflare's 1.1.1.1 began validating ML-DSA-44 DNSSEC signatures in 2026; IETF profiles and record types are still in progress.",
    exposure: "authenticity",
    urgency: 3,
    shelfLife: "Signed records and caches; long-lived delegations",
    headline:
      "DNS is the phone book. If you can forge it, every other trust decision is downstream.",
    threat:
      "DNSSEC signs resource records with RSA or ECDSA. A forger can redirect traffic, obtain certificates via domain validation, and poison resolver caches. The constraint is packet size: ML-DSA signatures are large, and DNS over UDP fragments badly.",
    today:
      "Keep DNSSEC on. Pilot ML-DSA-44 on internal or secondary zones, use TCP/DoT where large responses are a problem, and monitor response sizes. Ask your registrar and DNS provider for their PQ timeline; do not disable DNSSEC while waiting.",
    steps: [
      "Inventory signed zones, algorithms, key sizes and rollover automation.",
      "Measure response sizes with current and PQ signatures; identify fragmentation paths.",
      "Enable a PQ algorithm on a low-risk zone first, with a dual-signature rollover.",
      "Ensure resolvers fall back to TCP and middleboxes allow it.",
      "Plan root and TLD timelines separately from your own zones.",
    ],
    verify: {
      lang: "shell",
      caption: "Check the algorithm and signature on a live zone.",
      code: "dig +dnssec example.com DNSKEY +short\ndig +dnssec example.com A | grep -E 'RRSIG|status'",
    },
    reality:
      "The root and major TLDs move on multi-year schedules. Your zone can move earlier, but validators must support the algorithm. Expect a long dual-signing period and a lot of MTU debugging.",
    tools: ["ml-dsa", "slh-dsa"],
    standards: ["RFC 4033–4035", "RFC 8624", "IETF PQC DNSSEC drafts"],
    related: ["pki", "tls", "routing"],
  },
  {
    slug: "routing",
    name: "BGP, RPKI & control planes",
    short: "Route origin validation, BGPsec, router management and SD-WAN controllers.",
    layer: "naming",
    glyph: "workflow",
    status: "drafting",
    statusNote:
      "RPKI uses RSA/ECDSA object signatures; PQ profiles are under discussion. Router management planes ride on TLS/SSH and can move sooner.",
    exposure: "authenticity",
    urgency: 2,
    shelfLife: "Route objects and ROAs persist",
    headline:
      "A forged route announcement is a man-in-the-middle attack on the entire internet.",
    threat:
      "RPKI ROAs and BGPsec paths are signed classically. A future forger can mint valid ROAs for address space it does not own, or impersonate a route. Management sessions (NETCONF, gNMI, SNMPv3) also rely on classical credentials.",
    today:
      "Harden the control plane now: RPKI ROV everywhere, prefix filters, max-prefix limits, and TLS/SSH for management. Add PQ to management channels first; RPKI algorithm migration will follow the RIRs' schedule.",
    steps: [
      "Enable RPKI origin validation and drop invalids on every edge.",
      "Inventory ROA signing keys and their holders; require hardware-backed keys.",
      "Move router management to SSH with ML-KEM and TLS with hybrid groups.",
      "Replace SNMPv3 privacy protocols that are not AES-based.",
      "Track RIR and IETF work; do not build a private RPKI fork.",
    ],
    verify: {
      lang: "shell",
      caption: "Check route-origin validation state and your validator's VRPs.",
      code: "show bgp ipv4 unicast roa\nroutinator vrps | head",
    },
    reality:
      "RPKI's global trust anchors are the constraint. You can protect management planes today; route-origin signature migration is a multi-stakeholder process.",
    tools: ["ml-dsa", "ml-kem"],
    standards: ["RFC 6480", "RFC 8205", "RFC 8210", "IETF PQC RPKI work"],
    related: ["dnssec", "ipsec-vpn", "tls"],
  },
  {
    slug: "pki",
    name: "Certificates & public PKI",
    short: "Root stores, CAs, OCSP, CT logs, code-signing and private trust anchors.",
    layer: "naming",
    glyph: "shield",
    status: "drafting",
    statusNote:
      "Public TLS certificates still cannot use ML-DSA under CA/Browser Forum rules; private PKI and ML-DSA trust anchors are shipping.",
    exposure: "authenticity",
    urgency: 3,
    shelfLife: "Roots 10–25 years; certificates about a year",
    headline:
      "You can encrypt with PQ today and still be authenticated by a 1990s assumption.",
    threat:
      "Every certificate chain ends in a signature. A quantum forger can mint a certificate for any name that chains to a trusted root. Root keys are offline and long-lived, which makes them both the highest-value target and the slowest thing to replace.",
    today:
      "Build a PQ-capable private CA now: ML-DSA roots and intermediates, dual chains during rollout. For public TLS, keep classical certificates but push your CA and the forum toward ML-DSA; meanwhile shrink certificate lifetimes and use CT monitoring. For internal service identity, move first.",
    steps: [
      "Separate public trust from private trust. Private PKI is where you can move now.",
      "Create a PQ root and cross-sign it with the existing classical root to bootstrap trust.",
      "Issue dual certificates and make clients accept either chain.",
      "Automate issuance and revocation; PQ migration multiplies certificate size, not process count.",
      "Plan for Merkle Tree Certificates or log-based designs where per-connection signatures are too large.",
    ],
    verify: {
      lang: "shell",
      caption: "Read the signature and public-key algorithms, not just the subject.",
      code: "openssl x509 -in cert.pem -text -noout \\\n  | grep -E 'Signature Algorithm|Public Key Algorithm'",
    },
    reality:
      "The public Web PKI is deliberately conservative. ML-DSA in publicly trusted TLS certificates is not approved yet; Chrome has shipped ML-DSA trust-anchor support for private PKI. Internal PKI, code signing and device identity are the realistic first wins.",
    tools: ["ml-dsa", "slh-dsa", "lms-xmss"],
    standards: ["X.509", "CA/Browser Forum BR", "FIPS 204", "RFC 5280"],
    related: ["tls", "tpm-hsm", "code-signing"],
  },

  // ───────────────────────────── comms ─────────────────────────────
  {
    slug: "messaging",
    name: "Encrypted messaging",
    short: "Signal, WhatsApp, iMessage, Matrix, MLS-based group chat.",
    layer: "comms",
    glyph: "message",
    status: "deployed",
    statusNote:
      "iMessage PQ3 (2024) and Signal's PQXDH (2023) ship post-quantum key establishment; Signal added a post-quantum ratchet in 2025.",
    exposure: "confidentiality",
    urgency: 3,
    shelfLife: "Messages are kept for years; screenshots forever",
    headline:
      "The one area where the mainstream state of the art is genuinely post-quantum.",
    threat:
      "Classical X3DH/Double Ratchet handshakes can be recorded and broken later. Long-lived message history and backups are the real exposure: a break of the initial handshake can expose a whole conversation if keys are not rotated.",
    today:
      "Use a messenger with PQ key establishment and a PQ ratchet: Signal or iMessage with PQ3; check whether an MLS deployment actually negotiates an ML-KEM ciphersuite. Verify safety numbers or contact keys. Treat backups separately: enable end-to-end encrypted backups, protect the recovery key, and do not assume a PQ message protocol makes the backup PQ.",
    steps: [
      "Prefer PQXDH/PQ3/MLS-based apps for anything sensitive; check the protocol page, not the marketing page.",
      "Enable encrypted backups and store the recovery key offline.",
      "Shorten message retention where policy allows; deletion is a cryptographic control.",
      "For enterprise, require SSO plus E2EE and document the metadata that remains visible.",
      "Do not assume “encrypted” means PQ: many products still use classical E2EE.",
    ],
    verify: {
      lang: "text",
      caption: "Check the protocol, not the padlock.",
      code: "Signal: Settings → Advanced shows the app version, not the PQ protocol\niMessage: Settings → [your name] → Contact Key Verification\nPQ3 requires iOS 17.4+ on both devices; key verification is separate",
    },
    reality:
      "PQ3 reaches Level 3 — PQ key establishment plus ongoing rekeying. Signal's Triple Ratchet adds a PQ ratchet. Neither fact makes every identity, authentication or backup path post-quantum; Signal's PQXDH specification explicitly retains classical authentication. Group metadata remains a separate problem.",
    tools: ["ml-kem", "ml-dsa"],
    standards: ["PQXDH", "PQ3", "MLS (RFC 9420)", "FIPS 203"],
    related: ["rcs-sms", "email", "voip"],
  },
  {
    slug: "rcs-sms",
    name: "SMS, RCS & mobile messaging",
    short: "One-time codes, A2P messaging, RCS Universal Profile, carrier messaging.",
    layer: "comms",
    glyph: "phone",
    status: "gap",
    statusNote:
      "RCS Universal Profile 3.0 defines MLS-based E2EE and algorithm agility, but the ML-KEM/hybrid MLS ciphersuites are still drafts. SMS has no confidentiality or upgrade path; there is no finalized PQ RCS profile to deploy.",
    exposure: "both",
    urgency: 3,
    shelfLife: "SMS archives and OTP logs persist",
    headline:
      "SMS was never confidential. It is now also a classical-authentication liability.",
    threat:
      "SMS is transported in the clear inside the carrier core and protected only hop by hop. OTPs are phishable and SIM-swappable. RCS adds E2EE between clients, but only if both ends and the carrier support the profile; fallback to SMS silently removes protection.",
    today:
      "Stop using SMS as a second factor for high-value accounts; move to passkeys or hardware tokens. For RCS, require E2EE and detect fallback, but do not claim PQ protection until a final PQ MLS ciphersuite is deployed end to end. For A2P, use carrier-approved sender registration, verified RCS Business Messaging and authenticated provider APIs; treat SMS as untrusted transport.",
    steps: [
      "Inventory every SMS OTP flow and rank by account value.",
      "Replace with passkeys, TOTP, or push with number matching; keep SMS only as a last resort.",
      "For RCS, verify E2EE capability and alert on downgrade to SMS.",
      "Register and verify A2P senders, authenticate provider APIs, and monitor for SIM-swap, smishing and downgrade.",
      "Encrypt sensitive content inside the message, independent of the carrier.",
    ],
    verify: {
      lang: "text",
      caption: "RCS shows an encryption indicator; SMS does not — assume no E2EE.",
      code: "RCS: chat details → encryption status\nSMS: no end-to-end protection by design",
    },
    reality:
      "There is no way to make SMS quantum-safe. The migration is to stop using it for secrets. RCS has an agility path, but PQ MLS standardization and client/carrier deployment still have to finish.",
    tools: ["ml-kem", "ml-dsa"],
    standards: ["GSMA RCC.16 / UP 3.0", "draft-ietf-mls-pq-ciphersuites", "FIPS 203"],
    related: ["messaging", "cellular", "identity-sso"],
  },
  {
    slug: "email",
    name: "Email — S/MIME & OpenPGP",
    short: "Signed and encrypted mail, CMS, gateway encryption, mailing lists.",
    layer: "comms",
    glyph: "mail",
    status: "available",
    statusNote:
      "OpenPGP has RFC 9980; CMS has pure ML-DSA (RFC 9882), ML-KEM (RFC 9936), and composite ML-DSA (RFC 10082). Client support remains early.",
    exposure: "both",
    urgency: 2,
    shelfLife: "Email archives 7–20 years",
    headline:
      "Email is the longest-lived data store most organizations own, protected by the shortest-lived keys.",
    threat:
      "S/MIME and OpenPGP encrypt to RSA/ECDH keys and sign with RSA/ECDSA. Archived mail remains decryptable if a recipient's long-term key is broken. Signature forgery undermines non-repudiation and phishing defenses.",
    today:
      "For internal mail, issue dual key material: classical for interoperability, ML-KEM/ML-DSA for PQ-capable peers. Prefer authenticated transport (MTA-STS, DANE) regardless. For archives, re-encrypt to PQ keys or store them in a PQ-wrapped archive.",
    steps: [
      "Inventory mail gateways, key servers, smart cards and archive encryption.",
      "Pilot PQ OpenPGP (RFC 9980) internally; expect client gaps.",
      "For S/MIME, pilot the published CMS profiles and the CA/Browser Forum S/MIME requirements with compatible clients.",
      "Re-encrypt long-term archives under a PQ key hierarchy.",
      "Keep signing and encryption rotation on separate schedules.",
    ],
    verify: {
      lang: "shell",
      caption: "List key algorithms and packet versions.",
      code: "gpg --list-keys --with-colons | grep -E '^pub|^sub'\nopenssl smime -pk7out -in msg.eml \\\n  | openssl pkcs7 -print_certs -noout",
    },
    reality:
      "Email is federated, so a PQ message is only as good as the weakest recipient's client. Expect a long hybrid period and use gateways to bridge.",
    tools: ["ml-kem", "ml-dsa"],
    standards: ["RFC 9980", "RFC 9882", "RFC 9936", "RFC 10082", "FIPS 203"],
    related: ["messaging", "pki", "backups"],
  },
  {
    slug: "voip",
    name: "Voice & video calling",
    short: "SIP, SRTP, WebRTC, conferencing, call recording.",
    layer: "comms",
    glyph: "phone",
    status: "available",
    statusNote:
      "SRTP media is AES and already safe; the DTLS/SIP-TLS handshake and identity signatures are the classical parts.",
    exposure: "both",
    urgency: 2,
    shelfLife: "Call recordings and transcripts 5–10 years",
    headline:
      "The audio cipher is fine. The handshake that derives its keys is not.",
    threat:
      "WebRTC uses DTLS-SRTP with ECDHE; SIP uses TLS with classical certificates. A recorded call can be decrypted if the handshake is broken. Caller identity (STIR/SHAKEN) uses ECDSA and is forgeable.",
    today:
      "Move SIP TLS and WebRTC DTLS to hybrid ML-KEM where the stack supports it. Keep SRTP with AES-256-GCM. For recordings, encrypt at rest with a PQ-wrapped key. Treat STIR/SHAKEN as a spam signal, not proof of identity.",
    steps: [
      "Inventory SIP trunks, SBCs, WebRTC gateways and recording stores.",
      "Enable TLS 1.3 hybrid on SIP and DTLS 1.3 where available; fall back to TLS for signaling.",
      "Re-key recordings and transcripts under a PQ key hierarchy.",
      "Disable SRTP with null or weak ciphers and unencrypted SIP.",
      "Monitor for downgrade to unencrypted RTP.",
    ],
    verify: {
      lang: "shell",
      caption: "Check the SIP signalling group; media negotiation is separate.",
      code: "openssl s_client -connect sip.example.com:5061 \\\n  -groups X25519MLKEM768",
    },
    reality:
      "DTLS 1.3 PQ support is uneven across media servers. Signaling is easier; media may stay classical longer. Recordings are the part you can fix now.",
    tools: ["ml-kem", "ml-dsa", "sym"],
    standards: ["RFC 3711 (SRTP)", "RFC 9846", "STIR/SHAKEN", "FIPS 203"],
    related: ["messaging", "tls", "backups"],
  },

  // ───────────────────────────── identity ─────────────────────────────
  {
    slug: "hardware-auth",
    name: "Passkeys, tokens & smart cards",
    short: "FIDO2 authenticators, PIV smart cards and the credentials people carry.",
    layer: "identity",
    glyph: "fingerprint",
    status: "drafting",
    statusNote:
      "Yubico opened a PQ beta (ML-DSA and ML-KEM) in November 2026; FIDO and WebAuthn profiles are still catching up.",
    exposure: "authenticity",
    urgency: 2,
    shelfLife: "3–10 years for a credential; 10+ for the device",
    headline:
      "A passkey is only as future-proof as the signature it produces.",
    threat:
      "FIDO2 assertions are ECDSA over P-256. A stolen public key is harmless today, but a forged assertion after Q-day is a full account takeover. Device-bound credentials also resist remote re-issuance, so an installed base of classical authenticators becomes a long tail.",
    today:
      "Keep FIDO2 today; it is still the best phishing resistance available. Pilot PQ-capable authenticators for high-value accounts, and make sure your relying party can accept a second credential type without breaking the account model. For smart cards, plan a PIV applet update with ML-DSA.",
    steps: [
      "Add credential-algorithm inventory to your IdP: how many authenticators are classical, and when do they expire?",
      "Enable multiple passkeys per account so users can enroll a PQ device alongside the old one.",
      "Require user verification and origin binding; PQ changes the signature, not the phishing model.",
      "For PIV, define a dual-slot scheme: classical slot for compatibility, PQ slot for new issuance.",
      "Do not wait for PQ passkeys to remove SMS fallback — that is a separate, larger risk.",
    ],
    verify: {
      lang: "shell",
      caption: "Inspect an authenticator's attestation certificate.",
      code: "openssl x509 -in attestation.pem -text -noout \\\n  | grep -E 'Public Key Algorithm|Signature Algorithm'",
    },
    reality:
      "The hardware is ahead of the standards: PQ tokens are appearing before WebAuthn has a settled algorithm registry. Buy for agility — updatable firmware, multiple credential slots — rather than a single algorithm bet.",
    tools: ["ml-dsa", "ml-kem"],
    standards: ["FIDO2 / WebAuthn", "FIPS 201-3", "CNSA 2.0"],
    related: ["pki", "identity-sso", "tpm-hsm"],
  },
  {
    slug: "identity-sso",
    name: "SSO, OIDC, SAML & Kerberos",
    short: "Identity providers, tokens, directory services, workload identity.",
    layer: "identity",
    glyph: "id",
    status: "available",
    statusNote:
      "Tokens ride on TLS (fixable now) and are signed with RSA/ECDSA. JOSE ML-DSA profiles and ADCS ML-DSA support are appearing.",
    exposure: "authenticity",
    urgency: 3,
    shelfLife: "Assertions are replayed for years; directory data persists",
    headline:
      "Authentication is a signature. If the signature can be forged, SSO becomes a skeleton key.",
    threat:
      "OIDC ID tokens and SAML assertions are signed with RSA/ECDSA. Kerberos tickets rely on symmetric keys and PKINIT certificates. A future forger can mint tokens for any user, and recorded assertions may still be within their validity window.",
    today:
      "Move token signing to ML-DSA where the IdP and relying parties support it, and publish both keys in JWKS during rotation. Put all SSO traffic on hybrid TLS. For Kerberos, plan PKINIT certificate migration and increase AES key strength.",
    steps: [
      "Inventory token-signing keys, certificate authorities and relying-party trust stores.",
      "Rotate signing keys with overlapping JWKS so old and new tokens validate.",
      "Enable hybrid TLS on IdP, SP and directory endpoints.",
      "Shorten token lifetimes; a forged token is only useful while it is valid.",
      "Require phishing-resistant MFA; PQ signatures do not stop credential phishing.",
    ],
    verify: {
      lang: "shell",
      caption: "List the algorithms your IdP actually publishes.",
      code: "curl -s https://idp.example.com/.well-known/jwks.json \\\n  | jq '.keys[].alg'",
    },
    reality:
      "JOSE has algorithm agility, so ML-DSA tokens are a vendor-update problem, not a protocol redesign. SAML is slower. Kerberos is the long pole.",
    tools: ["ml-dsa", "ml-kem"],
    standards: ["OpenID Connect", "SAML 2.0", "RFC 7515 (JOSE)", "FIPS 204"],
    related: ["hardware-auth", "pki", "kubernetes-mtls"],
  },

  // ───────────────────────────── data ─────────────────────────────
  {
    slug: "databases",
    name: "Databases & data platforms",
    short: "Postgres, MySQL, MongoDB, warehouses, replication streams.",
    layer: "data",
    glyph: "database",
    status: "available",
    statusNote:
      "TLS to the database can be PQ today; transparent data encryption and backup key wrapping depend on the vendor.",
    exposure: "both",
    urgency: 2,
    shelfLife: "5–30 years for analytical and archive data",
    headline:
      "The database is where the data actually lives — and where the wrapping keys hide.",
    threat:
      "Connections use TLS (fixable now), but TDE keys, backup encryption keys and replication credentials are often RSA-wrapped. Analysts copy data into warehouses and laptops, multiplying the copies that must be re-keyed.",
    today:
      "Turn on hybrid TLS to every database endpoint, require it for replication, and move TDE/backup key wrapping to a PQ-capable KMS. For long-lived analytical datasets, re-encrypt with a PQ-wrapped key rather than waiting for the next hardware refresh.",
    steps: [
      "Require TLS 1.3 with X25519MLKEM768 on client, replica and backup paths.",
      "Find every TDE and backup key; confirm where the KEK lives and how it is wrapped.",
      "Re-wrap the KEK under ML-KEM/hybrid; rotate the data encryption key afterwards.",
      "Restrict exports: each copy is a new cryptographic asset to track.",
      "Test restore and point-in-time recovery with the new keys.",
    ],
    verify: {
      lang: "shell",
      caption: "Inspect the current connection, then negotiate and read the PQ group; a TLS cipher alone does not prove it.",
      code: "psql \"host=db sslmode=verify-full\" \\\n  -c \"select ssl, version, cipher from pg_stat_ssl where pid = pg_backend_pid();\"\nopenssl s_client -starttls postgres -connect db:5432 \\\n  -groups X25519MLKEM768 -tls1_3 </dev/null 2>/dev/null \\\n  | grep -i 'Negotiated TLS1.3 group'",
    },
    reality:
      "Database vendors often do not expose the wrapping algorithm. Ask for the key hierarchy diagram, not a checkbox. Query-path TLS is the part you can fix this quarter.",
    tools: ["ml-kem", "ml-dsa", "sym"],
    standards: ["TLS 1.3", "FIPS 203", "FIPS 140-3"],
    related: ["storage", "backups", "secrets-kms"],
  },
  {
    slug: "storage",
    name: "Object storage & file sharing",
    short: "S3-compatible buckets, NAS, SharePoint, Drive, encrypted file shares.",
    layer: "data",
    glyph: "cloud",
    status: "available",
    statusNote:
      "Server-side encryption is AES; the KMS wrapping key and client-side encryption envelope are the PQ-relevant parts.",
    exposure: "confidentiality",
    urgency: 3,
    shelfLife: "1–30 years depending on the bucket",
    headline:
      "Buckets are forever. The key that protects them is not.",
    threat:
      "Cloud storage encrypts objects with AES and wraps the data key with a KMS key. Client-side encryption often wraps with RSA. A recorded envelope plus a broken wrapping key reveals the object. Some providers sign URLs with RSA, while AWS SigV4 and Azure SAS use HMAC-SHA256; assess the actual mechanism rather than treating every pre-signed URL as a Shor target.",
    today:
      "Enable default encryption with a PQ-capable KMS wrapping key where offered. For client-side encryption, move to ML-KEM or hybrid envelopes. Re-wrap long-lived objects, and audit pre-signed URL lifetimes and sharing settings.",
    steps: [
      "Classify buckets by data lifetime and sensitivity; the long-lived ones go first.",
      "Confirm server-side encryption uses AES-256 and identify the KEK and its algorithm.",
      "Re-wrap the KEK under ML-KEM/hybrid; re-encrypt objects only if the DEK is exposed.",
      "Shorten pre-signed URL lifetimes and avoid public buckets.",
      "Encrypt archives before upload with a PQ public key you control.",
    ],
    verify: {
      lang: "shell",
      caption: "Check default encryption and the KMS key behind it.",
      code: "aws s3api get-bucket-encryption --bucket <name>\naws kms describe-key --key-id <id>",
    },
    reality:
      "Cloud providers manage the bulk cipher well; the gap is in customer-controlled wrapping keys and client-side encryption. Those are yours to fix.",
    tools: ["ml-kem", "sym", "ml-dsa"],
    standards: ["FIPS 197", "FIPS 203", "KMIP 2.1"],
    related: ["backups", "databases", "secrets-kms"],
  },
  {
    slug: "backups",
    name: "Backups & archives",
    short: "Tape, object archives, snapshots, disaster recovery, legal hold.",
    layer: "data",
    glyph: "archive",
    status: "available",
    statusNote:
      "Archive ciphers are AES; key wrapping and signing are classical. This is the highest-value harvest-now-decrypt-later target in most organizations.",
    exposure: "confidentiality",
    urgency: 3,
    shelfLife: "7–50 years",
    headline:
      "The data you cannot delete is the data an adversary most wants to record.",
    threat:
      "Backups are designed to outlive everything else: the server, the key, the team and sometimes the company. A classically wrapped backup key is a time capsule for a future quantum attacker. Immutable archives also make re-encryption operationally hard.",
    today:
      "Re-wrap backup keys under ML-KEM/hybrid now, before the archive grows further. Encrypt new backups with a PQ envelope; for existing archives, plan a rewrite window or accept a documented risk. Sign backup manifests with ML-DSA so restore integrity can be verified.",
    steps: [
      "Inventory backup systems, retention schedules and key escrow.",
      "Identify archives with retention beyond 2030 — these are priority zero.",
      "Create a PQ-wrapped key hierarchy and test restore before rotating.",
      "Re-write archives that can be rewritten; document the ones that cannot.",
      "Store recovery keys offline, split with Shamir, and test the quorum.",
    ],
    verify: {
      lang: "shell",
      caption: "Restic and Borg have fixed encryption designs, not a PQ algorithm switch. Inspect the cloud KMS wrapping-key metadata instead.",
      code: "# Restic/Borg: review the documented fixed encryption design\naws kms describe-key --key-id <id>",
    },
    reality:
      "Tape and immutable object lock are the hard cases: re-encrypting means reading and rewriting the entire archive. Start with the longest-retention, highest-classification data.",
    tools: ["ml-kem", "ml-dsa", "sym"],
    standards: ["FIPS 197", "FIPS 203", "FIPS 204", "NIST SP 800-209"],
    related: ["storage", "disk-encryption", "databases"],
  },
  {
    slug: "data-in-use",
    name: "Confidential computing & data in use",
    short: "TEEs, secure enclaves, confidential VMs, key release to enclaves.",
    layer: "data",
    glyph: "box",
    status: "drafting",
    statusNote:
      "Attestation quotes are ECDSA today; PQ attestation and sealed-key release are active research and vendor roadmap items.",
    exposure: "confidentiality",
    urgency: 1,
    shelfLife: "Workload lifetime; derived data persists",
    headline:
      "Encryption in use moves the trust boundary into hardware attestation — which is still classical.",
    threat:
      "A TEE proves its identity with an ECDSA attestation quote and receives secrets sealed to it. A forger who can impersonate an enclave can obtain the keys. Sealed storage also uses classical key wrapping.",
    today:
      "Use confidential computing where it reduces blast radius, but do not treat attestation as quantum-proof. Keep long-term secrets outside the enclave and release them under policy with short leases. Plan for PQ attestation as vendors ship it.",
    steps: [
      "Map which secrets are released to enclaves and for how long.",
      "Use short-lived, narrowly scoped keys rather than long-term master secrets.",
      "Verify attestation policy and measurement, not just the vendor badge.",
      "Wrap sealed data with a PQ key outside the TEE where possible.",
      "Track vendor PQ attestation roadmaps; expect new hardware.",
    ],
    verify: {
      lang: "shell",
      caption: "Inspect the attestation quote's signature algorithm with your platform verifier.",
      code: "# Vendor-specific quote verification\n# Look for the signature algorithm and measurement",
    },
    reality:
      "Confidential computing is a control, not a migration. The PQ work is in attestation roots and sealed-key release, both of which need new hardware generations.",
    tools: ["ml-dsa", "ml-kem"],
    standards: ["TCG attestation", "IETF RATS", "FIPS 204"],
    related: ["tpm-hsm", "storage", "kubernetes-mtls"],
  },

  // ───────────────────────────── supply ─────────────────────────────
  {
    slug: "code-signing",
    name: "Code & artifact signing",
    short: "Release binaries, container images, packages, SBOMs, Git commits.",
    layer: "supply",
    glyph: "scan",
    status: "available",
    statusNote:
      "ML-DSA signing is available in cloud KMS and OpenSSL 3.5; LMS/XMSS is approved for firmware. Toolchain support is uneven.",
    exposure: "authenticity",
    urgency: 3,
    shelfLife: "Artifacts are trusted for years after release",
    headline:
      "A signature is a promise that the bytes you run are the bytes someone reviewed.",
    threat:
      "Artifacts signed with RSA/ECDSA remain trusted long after release. A forger can publish a malicious update that verifies against the old public key. Build systems and registries multiply the number of signing keys.",
    today:
      "Issue ML-DSA keys for release signing and publish a dual-signature period. Use LMS/XMSS for firmware and boot images. Sign SBOMs and provenance attestations too. Keep verification keys in transparency logs and pin them in clients.",
    steps: [
      "Inventory every signing key: releases, containers, packages, Git tags, drivers.",
      "Create ML-DSA keys in an HSM/KMS; never in CI environment variables.",
      "Publish artifacts with separate classical and PQ signatures; require the policy appropriate for each verifier during rollout.",
      "Use a transparency log only when it supports the PQ algorithm and bundle format; otherwise publish authenticated provenance and monitor for unexpected keys.",
      "Plan key rotation and revocation; a compromised signing key is a supply-chain incident.",
    ],
    verify: {
      lang: "shell",
      caption: "Sign and verify a detached ML-DSA signature with OpenSSL 3.5+.",
      code: "openssl pkeyutl -sign -inkey pq-key.pem \\\n  -in artifact -out artifact.sig\nopenssl pkeyutl -verify -pubin -inkey pq-pub.pem \\\n  -in artifact -sigfile artifact.sig",
    },
    reality:
      "Consumers must update their verifiers before producers can drop classical signatures. The dual-signature window is measured in years, not sprints.",
    tools: ["ml-dsa", "lms-xmss", "slh-dsa"],
    standards: ["FIPS 204", "NIST SP 800-208", "SLSA", "in-toto"],
    related: ["containers", "os-updates", "secure-boot"],
  },
  {
    slug: "containers",
    name: "Containers & orchestration artifacts",
    short: "Image signing, registries, admission control, Helm charts, WASM modules.",
    layer: "supply",
    glyph: "container",
    status: "drafting",
    statusNote:
      "Sigstore's ML-DSA design exists, but Cosign's experimental PQC workflow is still under development. Native registry and admission-controller support is not production-ready.",
    exposure: "authenticity",
    urgency: 3,
    shelfLife: "Images stay deployed for years",
    headline:
      "The image digest is a hash. The signature over it is still ECDSA.",
    threat:
      "Image signatures and attestations are classical. A forger can sign a malicious image that passes admission control. Registries cache and replicate signatures, so revocation is slow.",
    today:
      "Pin digests, not tags, and keep classical OCI verification working while native PQ tooling matures. For high-value releases, add a detached ML-DSA signature over the pinned manifest or artifact using a supported KMS/HSM workflow, with an explicit verifier policy. Do not represent a generic Cosign command as PQ support.",
    steps: [
      "Inventory registries, signing tools, admission controllers and policy bundles.",
      "Move signing keys to a KMS/HSM workflow with demonstrated ML-DSA support; remove long-lived CI secrets.",
      "Pilot detached PQ signatures and verifier policy outside production admission until the native OCI toolchain supports them.",
      "Sign SBOM and provenance attestations with the same key hierarchy.",
      "Test revocation: remove a key and confirm new deploys fail.",
    ],
    verify: {
      lang: "shell",
      caption: "Verify a detached ML-DSA signature over the pinned manifest, not a mutable tag.",
      code: "openssl pkeyutl -verify -pubin -inkey pq-pub.pem \\\n  -in manifest.json -sigfile manifest.json.mldsa.sig",
    },
    reality:
      "Generic artifact signing exists; native OCI tooling is the bottleneck. Cosign's ML-DSA tracking issue remained open in December 2026, with KMS/HSM support listed as future work. Admission policy and bundle interoperability need equal attention.",
    tools: ["ml-dsa", "slh-dsa"],
    standards: ["OCI", "Sigstore", "in-toto", "FIPS 204"],
    related: ["code-signing", "kubernetes-mtls", "ci-cd"],
  },
  {
    slug: "kubernetes-mtls",
    name: "Kubernetes & service mesh",
    short: "cert-manager, SPIRE/SPIFFE, Linkerd, Istio, mTLS between workloads.",
    layer: "supply",
    glyph: "boxes",
    status: "drafting",
    statusNote:
      "cert-manager has an alpha ML-DSA private-key design (October 2026); SPIRE and mesh control planes are on the roadmap.",
    exposure: "both",
    urgency: 2,
    shelfLife: "Workload identity is short-lived; trust anchors live for years",
    headline:
      "A mesh issues thousands of certificates a day — and anchors them to a key that lasts a decade.",
    threat:
      "Workload certificates are ECDSA or RSA. Short lifetimes limit online forgery, but a compromised or quantum-forged trust anchor can mint identities for any service. Control-plane TLS and admission webhooks are also classical.",
    today:
      "Enable hybrid TLS for the API server, etcd and webhooks now. Pilot ML-DSA workload certificates behind a feature gate, with a dual trust bundle. Keep certificate lifetimes short and automate rotation.",
    steps: [
      "Inventory trust anchors, issuers and certificate lifetimes per cluster.",
      "Move API server, etcd and webhook TLS to hybrid groups.",
      "Add a PQ issuer alongside the classical issuer; distribute both roots.",
      "Use SPIFFE IDs and short-lived SVIDs so rotation is normal.",
      "Test a full trust-bundle rotation without downtime.",
    ],
    verify: {
      lang: "shell",
      caption: "Check the API server group and the certificate algorithms in use.",
      code: "openssl s_client -connect api.example.com:6443 \\\n  -groups X25519MLKEM768 </dev/null 2>/dev/null \\\n  | grep -i 'Negotiated'\nkubectl get --raw /metrics | grep apiserver_tls",
    },
    reality:
      "Short-lived certificates reduce the signature-forgery window but do not remove the need for a PQ trust anchor. The ecosystem is early; expect alpha-level tooling in 2026–2027.",
    tools: ["ml-dsa", "ml-kem"],
    standards: ["SPIFFE", "X.509", "FIPS 204", "TLS 1.3"],
    related: ["containers", "secrets-kms", "pki"],
  },
  {
    slug: "ci-cd",
    name: "CI/CD & infrastructure as code",
    short: "Pipelines, runners, Terraform state, deploy keys, webhooks.",
    layer: "supply",
    glyph: "git",
    status: "available",
    statusNote:
      "Mostly inherits TLS, SSH and KMS. The unique risks are long-lived deploy keys and state files full of secrets.",
    exposure: "both",
    urgency: 2,
    shelfLife: "State files and deploy keys persist",
    headline:
      "The pipeline is a machine that holds every key at once.",
    threat:
      "Deploy keys, webhook secrets and Terraform state are long-lived and often classical. A forger who can impersonate a runner or a Git host can push code or read state. CI logs leak secrets that outlive the job.",
    today:
      "Move runner↔control-plane traffic to hybrid TLS and SSH to ML-KEM. Replace static deploy keys with short-lived workload identity. Encrypt state at rest with a PQ-wrapped key and keep it out of logs.",
    steps: [
      "Inventory long-lived credentials in CI, especially deploy keys and webhook secrets.",
      "Prefer OIDC workload identity over static keys.",
      "Move artifact uploads and state storage to PQ-wrapped encryption.",
      "Pin third-party actions and verify their signatures.",
      "Rotate everything that ever appeared in a log.",
    ],
    verify: {
      lang: "shell",
      caption: "List secrets and confirm state storage encryption.",
      code: "gh secret list\n# Never print state contents\ntofu state pull > /dev/null",
    },
    reality:
      "CI is a composition of other domains: fix TLS, SSH, KMS and code signing and most of CI follows. The distinctive risk is credential sprawl.",
    tools: ["ml-kem", "ml-dsa"],
    standards: ["OIDC", "SLSA", "FIPS 203", "FIPS 204"],
    related: ["code-signing", "containers", "secrets-kms"],
  },
  {
    slug: "ai-models",
    name: "AI models & inference",
    short: "Model weights, adapters, prompts, inference APIs, agent tool calls.",
    layer: "supply",
    glyph: "brain",
    status: "drafting",
    statusNote:
      "No standard for signing model weights yet; ML-DSA over a manifest is the practical pattern. Inference traffic can use hybrid TLS today.",
    exposure: "both",
    urgency: 2,
    shelfLife: "Models are reused for years; prompts and outputs persist",
    headline:
      "A model is code you download and run with your data.",
    threat:
      "Model weights and adapters are often distributed without signatures, or with classical ones. A tampered model can exfiltrate prompts or produce attacker-chosen output. Inference APIs and agent tool calls rely on classical TLS and API keys.",
    today:
      "Sign model manifests and weight hashes with ML-DSA, verify before load, and pin versions by digest. Use hybrid TLS to inference endpoints and short-lived workload identity for agents. Treat prompts and outputs as sensitive data with their own retention policy.",
    steps: [
      "Require a signed manifest (hashes + metadata) for every model you deploy.",
      "Verify at load time, not at download time; fail closed.",
      "Use ML-DSA for the manifest and keep the verify key in a policy bundle.",
      "Move inference traffic to hybrid TLS; rotate API keys to workload identity.",
      "Log model provenance and version alongside every inference request.",
    ],
    verify: {
      lang: "shell",
      caption: "Verify a manifest that hashes every weight shard.",
      code: "openssl pkeyutl -verify -pubin -inkey model-pub.pem \\\n  -in model.manifest.json -sigfile model.sig",
    },
    reality:
      "The ML supply chain is where software supply chains were a decade ago. Signing manifests is cheap and immediately useful, even without an industry standard.",
    tools: ["ml-dsa", "ml-kem"],
    standards: ["FIPS 204", "SLSA", "in-toto", "TLS 1.3"],
    related: ["code-signing", "containers", "kubernetes-mtls"],
  },

  // ───────────────────────────── ledger ─────────────────────────────
  {
    slug: "blockchain",
    name: "Blockchains & distributed ledgers",
    short: "Wallets, validator signatures, consensus, smart contracts, bridges.",
    layer: "ledger",
    glyph: "wallet",
    status: "watch",
    statusNote:
      "Signature migration is possible on some chains but socially and technically hard; immutability makes old signatures permanent.",
    exposure: "authenticity",
    urgency: 1,
    shelfLife: "Permanent",
    headline:
      "Immutability is a wonderful property until the signature scheme needs to change.",
    threat:
      "ECDSA wallet signatures are forgeable after Q-day, and every historical transaction remains on-chain. A forger can move funds from any address whose public key is exposed. Consensus signatures and bridges add more classical assumptions.",
    today:
      "Institutions: move custody to multisig with PQ-capable signers where supported, and treat long-dormant addresses as compromised once Q-day is credible. Users: avoid address reuse, use hardware wallets, and follow chain-specific PQ proposals rather than assuming a fork will save you.",
    steps: [
      "Inventory addresses, validators, bridges and custody providers by signature scheme.",
      "Prefer multisig and hardware custody; do not rely on a single ECDSA key.",
      "Track chain-specific PQ upgrade paths and governance proposals.",
      "Assume on-chain data is permanent and public; never store secrets there.",
      "For new designs, use PQ signatures and hash-based commitments from day one.",
    ],
    verify: {
      lang: "text",
      caption: "Check whether the public key is revealed on-chain (spent outputs, account abstraction).",
      code: "Address reuse → public key exposure → permanent forgery target",
    },
    reality:
      "There is no universal upgrade. Some chains can add PQ signature verification in a soft fork; others cannot migrate existing accounts. This is a governance problem as much as a cryptographic one.",
    tools: ["ml-dsa", "slh-dsa"],
    standards: ["FIPS 204", "FIPS 205", "chain-specific proposals"],
    related: ["code-signing", "data-in-use", "pki"],
  },
];

export const domainBySlug = Object.fromEntries(domains.map((d) => [d.slug, d]));

export function domainsByLayer(layer: string) {
  return domains.filter((d) => d.layer === layer);
}

export const counts = {
  total: domains.length,
  deployed: domains.filter((d) => d.status === "deployed").length,
  available: domains.filter((d) => d.status === "available").length,
  drafting: domains.filter((d) => d.status === "drafting").length,
  gap: domains.filter((d) => d.status === "gap").length,
  watch: domains.filter((d) => d.status === "watch").length,
};
