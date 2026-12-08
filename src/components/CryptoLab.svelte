<script lang="ts">
  type Mode = "kem" | "sig" | "hybrid";
  type Tone = "public" | "secret" | "ok" | "bad" | "neutral";

  interface Msg {
    label: string;
    bytes: number;
    dir: "right" | "left" | "both";
  }
  interface StateItem {
    k: string;
    v: string;
    tone: Tone;
  }
  interface Step {
    title: string;
    actor: string;
    detail: string;
    msg: Msg | null;
    state: StateItem[];
    note: string;
  }

  let mode = $state<Mode>("kem");
  let step = $state(0);
  let playing = $state(false);

  const modes: { id: Mode; label: string; sub: string }[] = [
    { id: "kem", label: "KEM handshake", sub: "ML-KEM-768" },
    { id: "sig", label: "Signature", sub: "ML-DSA-65" },
    { id: "hybrid", label: "Hybrid combiner", sub: "X25519 + ML-KEM" },
  ];

  const actors: Record<Mode, [string, string]> = {
    kem: ["Client", "Server"],
    sig: ["Issuer", "Verifier"],
    hybrid: ["Client", "Server"],
  };

  const data: Record<Mode, Step[]> = {
    kem: [
      {
        title: "Key generation",
        actor: "Server",
        detail:
          "The server creates an ML-KEM-768 keypair and sends the 1,184-byte encapsulation key (public) to the client. The decapsulation key (secret) never leaves the server.",
        msg: { label: "encapsulation key", bytes: 1184, dir: "left" },
        state: [
          { k: "public key", v: "1,184 B", tone: "public" },
          { k: "secret key", v: "2,400 B", tone: "secret" },
        ],
        note: "Key generation is cheap — microseconds. You can rotate KEM keys far more often than RSA keys.",
      },
      {
        title: "Encapsulate",
        actor: "Client",
        detail:
          "The client runs ML-KEM encapsulation with the server's encapsulation key, producing a 32-byte shared secret and a 1,088-byte ciphertext. This is a KEM operation, not encrypting a chosen shared secret with RSA.",
        msg: { label: "ciphertext · public key already known", bytes: 1088, dir: "right" },
        state: [
          { k: "shared secret", v: "32 B", tone: "secret" },
          { k: "ciphertext", v: "1,088 B", tone: "public" },
        ],
        note: "Under the ML-KEM security assumption and a correct implementation, the ciphertext does not reveal the shared secret to a passive adversary.",
      },
      {
        title: "Decapsulate",
        actor: "Server",
        detail:
          "The server runs decapsulation with its secret key and the ciphertext. It arrives at exactly the same 32-byte shared secret. Invalid ciphertexts produce a pseudorandom secret rather than an error — implicit rejection.",
        msg: null,
        state: [{ k: "shared secret", v: "32 B — matches", tone: "ok" }],
        note: "Do not change implicit rejection into an error. That turns decapsulation into an oracle.",
      },
      {
        title: "Derive the session key",
        actor: "Both",
        detail:
          "Both sides run the same KDF over the shared secret and the handshake transcript. Out comes an AES-256-GCM key. The KEM has done its job: two parties who never met now share a secret.",
        msg: null,
        state: [
          { k: "AES-256 key", v: "32 B", tone: "secret" },
          { k: "handshake transcript", v: "bound", tone: "neutral" },
        ],
        note: "Binding the transcript prevents an attacker from splicing this exchange into a different session.",
      },
      {
        title: "Secure channel",
        actor: "Both",
        detail:
          "Application data is encrypted with AES-256-GCM. The post-quantum part is finished; the symmetric cipher was never the weak link. AES-256 retains about 128-bit security under Grover.",
        msg: { label: "encrypted application data", bytes: 0, dir: "both" },
        state: [{ k: "channel", v: "AES-256-GCM", tone: "ok" }],
        note: "This is why TLS moved first: one algorithm change protects every byte that follows.",
      },
    ],
    sig: [
      {
        title: "Key generation",
        actor: "Issuer",
        detail:
          "The issuer generates an ML-DSA-65 keypair. The public key is 1,952 bytes; the secret key is 4,032 bytes. In practice the secret key lives in an HSM or KMS.",
        msg: null,
        state: [
          { k: "public key", v: "1,952 B", tone: "public" },
          { k: "secret key", v: "4,032 B", tone: "secret" },
        ],
        note: "ML-DSA-65 targets NIST category 3. ML-DSA-87 is the level-5 / CNSA 2.0 choice.",
      },
      {
        title: "Sign",
        actor: "Issuer",
        detail:
          "The issuer hashes the message, mixes in a domain-separation context, and runs the signing algorithm. The signature is 3,309 bytes. Hedged signing adds fresh randomness to resist fault attacks.",
        msg: null,
        state: [
          { k: "message", v: "any size", tone: "neutral" },
          { k: "signature", v: "3,309 B", tone: "public" },
        ],
        note: "Use the protocol's domain-separation context alongside the exact message. Do not reuse a signature from one protocol context in another.",
      },
      {
        title: "Publish",
        actor: "Issuer",
        detail:
          "The artifact, its signature and the public key travel together — through a registry, a certificate, or a transparency log. The verifier needs all three, plus the algorithm identifier.",
        msg: { label: "signature + public key · artifact excluded", bytes: 5261, dir: "right" },
        state: [
          { k: "artifact", v: "size excluded", tone: "neutral" },
          { k: "signature", v: "3,309 B", tone: "public" },
          { k: "public key", v: "1,952 B", tone: "public" },
        ],
        note: "Algorithm and key identifiers are part of the trust decision. Never infer them from key size.",
      },
      {
        title: "Verify",
        actor: "Verifier",
        detail:
          "The verifier checks the signature against the public key and the exact message. A valid signature means the message came from the holder of the secret key and was not altered.",
        msg: null,
        state: [{ k: "result", v: "VALID", tone: "ok" }],
        note: "Verification is fast and does not need the secret key, which is why it scales to every client.",
      },
      {
        title: "Tamper",
        actor: "Attacker",
        detail:
          "Flip one byte of the artifact and verification fails. Flip one byte of the signature and verification also fails. There is no partial credit and no error correction.",
        msg: null,
        state: [{ k: "result", v: "INVALID", tone: "bad" }],
        note: "This is the property that makes signatures useful for updates: the verifier rejects anything that is not byte-identical.",
      },
    ],
    hybrid: [
      {
        title: "Client key shares",
        actor: "Client",
        detail:
          "The client sends its 1,184-byte ML-KEM-768 encapsulation key followed by its 32-byte X25519 ephemeral share. In TLS, the client—not the server—supplies the ML-KEM public key.",
        msg: { label: "ML-KEM encapsulation key + X25519 share", bytes: 1216, dir: "right" },
        state: [{ k: "client share", v: "1,216 B — public", tone: "public" }],
        note: "RFC 10024 defines the X25519MLKEM768 client share as 1,216 bytes before TLS record framing.",
      },
      {
        title: "Server key shares",
        actor: "Server",
        detail:
          "The server returns its 1,088-byte ML-KEM ciphertext followed by its 32-byte X25519 share. Both sides can now derive the classical and post-quantum secrets.",
        msg: { label: "ML-KEM ciphertext + X25519 share", bytes: 1120, dir: "left" },
        state: [
          { k: "k_classical", v: "32 B", tone: "secret" },
          { k: "k_post_quantum", v: "32 B", tone: "secret" },
        ],
        note: "The two raw shares total 2,336 bytes: 1,216 from the client and 1,120 from the server.",
      },
      {
        title: "Combine",
        actor: "Both",
        detail:
          "Both secrets and the transcript are fed into a KDF. Under the combiner's security assumptions, a passive attacker who can recover only one component secret still cannot derive the session key.",
        msg: null,
        state: [
          { k: "k_classical", v: "32 B", tone: "secret" },
          { k: "k_post_quantum", v: "32 B", tone: "secret" },
          { k: "session key", v: "H(k_pq ‖ k_cl ‖ transcript)", tone: "ok" },
        ],
        note: "With a sound combiner and correct implementations, the hybrid retains the confidentiality of its strongest component.",
      },
      {
        title: "Break the classical half",
        actor: "Quantum attacker",
        detail:
          "A CRQC recovers k_classical from the recorded X25519 exchange. It still does not know k_post_quantum, so the combined session key remains unknown.",
        msg: null,
        state: [
          { k: "k_classical", v: "RECOVERED", tone: "bad" },
          { k: "k_post_quantum", v: "secret", tone: "secret" },
          { k: "session key", v: "unknown", tone: "ok" },
        ],
        note: "This is the world we are actually planning for: classical broken, lattice still standing.",
      },
      {
        title: "Break the lattice half",
        actor: "Future cryptanalyst",
        detail:
          "Suppose ML-KEM falls to a new attack. The attacker now knows k_post_quantum — but k_classical is still protected by X25519, so the session key is still unknown.",
        msg: null,
        state: [
          { k: "k_classical", v: "secret", tone: "secret" },
          { k: "k_post_quantum", v: "RECOVERED", tone: "bad" },
          { k: "session key", v: "unknown", tone: "ok" },
        ],
        note: "This is why hybrids are the default. The algorithm-diversity argument holds when the combiner, randomness and implementations are sound.",
      },
      {
        title: "When the model fails",
        actor: "Both",
        detail:
          "Breaking both algorithms defeats the diversity argument. A flawed combiner, weak randomness, vulnerable implementation or compromised endpoint can defeat it too. Standardization addresses only the first two design risks.",
        msg: null,
        state: [{ k: "session key", v: "security depends on the whole system", tone: "bad" }],
        note: "Use the standardized construction: X25519MLKEM768 in TLS, X-Wing elsewhere. Do not invent your own concatenation.",
      },
    ],
  };

  const steps = $derived(data[mode]);
  const current = $derived(steps[step]);
  const pair = $derived(actors[mode]);

  const wireBytes = $derived(
    steps.slice(0, step + 1).reduce((sum, s) => sum + (s.msg?.bytes ?? 0), 0),
  );

  const adversary: Record<Mode, string> = {
    kem: "The adversary records the public key and ciphertext. Under the ML-KEM assumption, with a correct implementation and uncompromised endpoint, they cannot recover the shared secret.",
    sig: "The adversary can verify the signature and read the public key. Under the ML-DSA assumption, they cannot forge a different message without the secret key.",
    hybrid: "The adversary records both shares. With a sound combiner and correct implementations, recovering only one component secret is not enough.",
  };

  function setMode(m: Mode) {
    mode = m;
    step = 0;
    playing = false;
  }
  function next() {
    if (step < steps.length - 1) step += 1;
    else playing = false;
  }
  function prev() {
    if (step > 0) step -= 1;
  }
  function go(i: number) {
    step = i;
    playing = false;
  }

  $effect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      if (step >= steps.length - 1) {
        playing = false;
      } else {
        step += 1;
      }
    }, 1800);
    return () => clearInterval(t);
  });

  const fmt = (n: number) => n.toLocaleString("en-US");
</script>

<div class="lab" class:hybrid-mode={mode === "hybrid"} class:sig-mode={mode === "sig"}>
  <div class="tabs" role="group" aria-label="Protocol walkthrough">
    {#each modes as m}
      <button type="button"
        aria-pressed={mode === m.id}
        class:on={mode === m.id}
        onclick={() => setMode(m.id)}
      >
        <span class="tab-label">{m.label}</span>
        <span class="tab-sub">{m.sub}</span>
      </button>
    {/each}
  </div>

  <div class="timeline" role="group" aria-label="Steps">
    {#each steps as s, i}
      <button type="button" aria-current={i === step ? "step" : undefined} class:on={i === step} class:done={i < step} onclick={() => go(i)} title={s.title} aria-label={`Step ${i + 1}: ${s.title}`}>
        <span class="num">{String(i + 1).padStart(2, "0")}</span>
        <span class="t">{s.title}</span>
      </button>
    {/each}
  </div>

  <span class="sr-only" role="status" aria-live="polite" aria-atomic="true">Step {step + 1} of {steps.length}: {current.title}</span>

  <div class="stage">
    <div class="actors">
      <div class="actor">
        <span class="actor-dot"></span>
        <span class="actor-name">{pair[0]}</span>
      </div>
      <div class="pipe">
        {#if current.msg}
          <span class="pipe-label">{current.msg.label}</span>
          <span class="pipe-line" class:left={current.msg.dir === "left"} class:both={current.msg.dir === "both"}>
            {#if current.msg.dir === "both"}
              <span class="pulse pulse-forward"></span>
              <span class="pulse pulse-back"></span>
            {:else}
              <span class="pulse"></span>
            {/if}
          </span>
          {#if current.msg.bytes > 0}
            <span class="pipe-bytes">{fmt(current.msg.bytes)} B</span>
          {/if}
        {:else}
          <span class="pipe-idle">no message in this step</span>
          <span class="pipe-line idle"></span>
        {/if}
      </div>
      <div class="actor right">
        <span class="actor-dot"></span>
        <span class="actor-name">{pair[1]}</span>
      </div>
    </div>

    <div class="stage-body">
      <div class="narrative">
        <p class="step-kicker">Step {step + 1} of {steps.length} · {current.actor}</p>
        <h3>{current.title}</h3>
        <p>{current.detail}</p>
        <p class="step-note">{current.note}</p>
      </div>

      <div class="state">
        <p class="state-head">State at this step</p>
        {#each current.state as s}
          <div class="state-row">
            <span class="state-k">{s.k}</span>
            <span class={`state-v tone-${s.tone}`}>{s.v}</span>
          </div>
        {/each}
        <div class="state-total">
          <span>cumulative public bytes</span>
          <strong>{fmt(wireBytes)} B</strong>
        </div>
      </div>
    </div>

    <div class="controls">
      <div class="ctrl-left">
        <button type="button" class="ctl" onclick={prev} disabled={step === 0} aria-label="Previous step">←</button>
        <button type="button" class="ctl play" onclick={() => (playing = !playing)} disabled={step === steps.length - 1} aria-label={playing ? "Pause" : "Play"}>
          {playing ? "❚❚" : "▶"}
        </button>
        <button type="button" class="ctl" onclick={next} disabled={step === steps.length - 1} aria-label="Next step">→</button>
        <span class="ctrl-count">{step + 1} / {steps.length}</span>
      </div>
      <button type="button" class="reset" onclick={() => go(0)}>reset</button>
    </div>
  </div>

  <div class="adversary">
    <span class="adv-tag">Adversary view</span>
    <p>{adversary[mode]}</p>
  </div>
</div>

<style>
  .lab {
    --mode: var(--kem);
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--panel);
    overflow: hidden;
  }
  .lab.sig-mode { --mode: var(--sig); }
  .lab.hybrid-mode { --mode: var(--threat); }
  .tabs {
    display: flex;
    border-bottom: 1px solid var(--line);
    background: var(--bg-soft);
  }
  .tabs button {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 1px;
    padding: 12px 16px;
    border: 0;
    border-right: 1px solid var(--line);
    background: transparent;
    color: var(--muted);
    text-align: left;
    transition: background 0.15s, color 0.15s;
  }
  .tabs button:last-child { border-right: 0; }
  .tabs button:hover { background: var(--panel-2); color: var(--text); }
  .tabs button.on {
    background: var(--panel);
    color: var(--text);
    box-shadow: inset 0 -2px 0 var(--mode);
  }
  .tab-label { font-family: var(--mono); font-size: 11.5px; letter-spacing: 0.02em; }
  .tab-sub { font-family: var(--mono); font-size: 8.5px; color: var(--faint); letter-spacing: 0.04em; }
  .timeline {
    display: flex;
    gap: 2px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--line);
    overflow-x: auto;
  }
  .timeline button {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    border: 1px solid transparent;
    background: transparent;
    padding: 0.3rem 0.5rem;
    border-radius: 5px;
    color: var(--faint);
    white-space: nowrap;
    flex: none;
  }
  .timeline button:hover { color: var(--text-soft); background: var(--panel-2); }
  .timeline button.on { color: var(--text); border-color: var(--line); background: var(--panel-2); }
  .timeline button.done .num { color: var(--mode); }
  .num { font-family: var(--mono); font-size: 8.5px; letter-spacing: 0.04em; }
  .t { font-size: 10.5px; }
  .stage { padding: 20px; }
  .actors {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 14px;
    margin-bottom: 22px;
  }
  .actor { display: flex; align-items: center; gap: 0.45rem; flex: none; }
  .actor.right { flex-direction: row-reverse; }
  .actor-dot {
    width: 9px;
    height: 9px;
    border-radius: 2px;
    border: 1px solid var(--mode);
    background: color-mix(in oklab, var(--mode) 25%, transparent);
  }
  .actor-name {
    font-family: var(--mono);
    font-size: 10px;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--text-soft);
  }
  .pipe { position: relative; min-height: 40px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .pipe-label {
    font-family: var(--mono);
    font-size: 9px;
    letter-spacing: 0.03em;
    color: var(--text-soft);
    text-align: center;
    margin-bottom: 4px;
  }
  .pipe-bytes {
    font-family: var(--mono);
    font-size: 8.5px;
    color: var(--mode);
    margin-top: 3px;
    font-variant-numeric: tabular-nums;
  }
  .pipe-line {
    position: relative;
    display: block;
    width: 100%;
    height: 1px;
    background: repeating-linear-gradient(90deg, color-mix(in oklab, var(--mode) 55%, transparent) 0 5px, transparent 5px 10px);
  }
  .pipe-line.idle { opacity: 0.35; }
  .pulse {
    position: absolute;
    top: -2.5px;
    left: 0;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--mode);
    animation: travel 1.7s linear infinite;
  }
  .pipe-line.left .pulse,
  .pipe-line.both .pulse-back { animation-name: travel-back; }
  @keyframes travel {
    from { left: 0; opacity: 0; }
    10% { opacity: 1; }
    90% { opacity: 1; }
    to { left: 100%; opacity: 0; }
  }
  @keyframes travel-back {
    from { left: 100%; opacity: 0; }
    10% { opacity: 1; }
    90% { opacity: 1; }
    to { left: 0; opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .pulse { animation: none; }
    .pipe-line.left .pulse,
    .pipe-line.both .pulse-back { left: calc(100% - 6px); }
  }
  .pipe-idle { font-family: var(--mono); font-size: 8.5px; color: var(--faint); margin-bottom: 6px; }
  .stage-body {
    display: grid;
    grid-template-columns: 1.55fr 1fr;
    gap: 18px;
    align-items: start;
  }
  .step-kicker {
    font-family: var(--mono);
    font-size: 8.5px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--mode);
    margin: 0 0 5px;
  }
  .narrative h3 {
    font-size: 18px;
    margin: 0 0 7px;
    letter-spacing: -0.02em;
  }
  .narrative p { margin: 0 0 8px; font-size: 13px; line-height: 1.6; color: var(--text-soft); }
  .step-note {
    font-size: 11.5px !important;
    color: var(--muted) !important;
    border-left: 1px solid var(--line-strong);
    padding-left: 9px;
    line-height: 1.5 !important;
  }
  .state {
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--bg-soft);
    padding: 11px 12px;
  }
  .state-head {
    font-family: var(--mono);
    font-size: 8.5px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--faint);
    margin: 0 0 7px;
  }
  .state-row {
    display: flex;
    justify-content: space-between;
    gap: 0.6rem;
    padding: 4px 0;
    border-bottom: 1px dashed color-mix(in oklab, var(--line) 70%, transparent);
  }
  .state-row:last-of-type { border-bottom: 0; }
  .state-k { font-family: var(--mono); font-size: 9.5px; color: var(--muted); }
  .state-v {
    font-family: var(--mono);
    font-size: 9px;
    text-align: right;
    color: var(--text-soft);
    word-break: break-word;
  }
  .tone-secret { color: var(--sig); }
  .tone-public { color: var(--kem); }
  .tone-ok { color: var(--sym); }
  .tone-bad { color: var(--risk); }
  .state-total {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-top: 8px;
    padding-top: 7px;
    border-top: 1px solid var(--line);
    font-family: var(--mono);
    font-size: 8.5px;
    color: var(--faint);
  }
  .state-total strong { color: var(--text-soft); font-size: 10px; font-weight: 500; }
  .controls {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }
  .ctrl-left { display: flex; align-items: center; gap: 5px; }
  .ctl {
    width: 30px;
    height: 30px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel-2);
    color: var(--text-soft);
    font-size: 12px;
    display: grid;
    place-items: center;
  }
  .ctl:hover:not(:disabled) { border-color: var(--line-strong); color: var(--text); }
  .ctl:disabled { opacity: 0.3; cursor: default; }
  .ctl.play { width: 36px; background: var(--mode); color: var(--bg); border-color: transparent; font-size: 9px; }
  .ctrl-count { font-family: var(--mono); font-size: 9.5px; color: var(--faint); margin-left: 6px; }
  .reset {
    border: 0;
    background: transparent;
    color: var(--faint);
    font-family: var(--mono);
    font-size: 9.5px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .reset:hover { color: var(--text-soft); }
  .adversary {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    padding: 12px 20px;
    border-top: 1px solid var(--line);
    background: color-mix(in oklab, var(--risk) 4%, var(--bg-soft));
  }
  .adv-tag {
    flex: none;
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--risk);
    border: 1px solid color-mix(in oklab, var(--risk) 30%, transparent);
    border-radius: 3px;
    padding: 2px 5px;
    margin-top: 1px;
  }
  .adversary p { margin: 0; font-size: 11.5px; line-height: 1.5; color: var(--muted); }
  @media (max-width: 760px) {
    .stage-body { grid-template-columns: 1fr; }
    .stage { padding: 14px; }
    .actors { gap: 8px; }
    .t { display: none; }
    .tabs button { padding: 10px; }
    .tab-sub { display: none; }
  }
</style>
