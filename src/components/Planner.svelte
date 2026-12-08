<script lang="ts">
  import { onMount } from "svelte";
  import { domains, domainBySlug } from "@/data/domains";
  import { currentYear, url } from "@/lib/site";

  const now = currentYear;
  let shelf = $state(10);
  let migration = $state(4);
  let qday = $state(2035);

  const migrationEnds = $derived(now + migration);
  // RFC 9958 Figure 1 places the X-year security lifetime after the Y-year migration interval.
  const dataEnds = $derived(migrationEnds + shelf);
  const horizon = $derived(Math.max(2060, dataEnds + 6, qday + 6));
  const start = now;
  const span = $derived(horizon - start);
  const pct = (year: number) => ((year - start) / span) * 100;
  const zYears = $derived(qday - now);
  const margin = $derived(zYears - (shelf + migration));
  const exposed = $derived(margin < 0);
  const tight = $derived(margin >= 0 && margin < 3);

  const verdict = $derived(
    exposed
      ? {
          label: "Exposed",
          cls: "bad",
          head: `${Math.abs(margin)} year${Math.abs(margin) === 1 ? "" : "s"} late`,
          body: "Data recorded before migration completes can remain sensitive past the estimated Q-day. Classical key exchange used during that overlap is a liability.",
        }
      : tight
        ? {
            label: "Tight",
            cls: "warn",
            head: `${margin} year${margin === 1 ? "" : "s"} of margin`,
            body: "The arithmetic barely closes. Any slip in migration, or an earlier Q-day, puts the data in the exposed zone.",
          }
        : {
            label: "Covered",
            cls: "good",
            head: `${margin} years of margin`,
            body: "The plan closes before the estimated Q-day. Keep the estimate honest and re-run this as the program slips.",
          },
  );

  const presets = [
    { label: "Session token", shelf: 1, migration: 2 },
    { label: "Customer PII", shelf: 10, migration: 4 },
    { label: "Backup archive", shelf: 25, migration: 6 },
    { label: "State secret", shelf: 40, migration: 8 },
    { label: "Medical record", shelf: 30, migration: 5 },
  ];

  function applyPreset(s: number, m: number) {
    shelf = s;
    migration = m;
  }

  const priority = [
    "tls",
    "ssh",
    "backups",
    "storage",
    "secrets-kms",
    "pki",
    "messaging",
    "code-signing",
  ].map((id) => domainBySlug[id]);

  const phases = [
    { id: "inventory", label: "Inventory every algorithm, key and certificate you own" },
    { id: "classify", label: "Classify data by shelf life and exposure" },
    { id: "transport", label: "Fix transport: TLS, SSH, VPN and messaging" },
    { id: "rewrap", label: "Re-wrap keys: KMS, storage and backups" },
    { id: "roots", label: "Build PQ roots and dual-sign certificates and artifacts" },
    { id: "retire", label: "Retire classical algorithms and prove it" },
  ];
  let checked = $state<Record<string, boolean>>(
    Object.fromEntries(phases.map((phase) => [phase.id, false])),
  );
  let loaded = $state(false);
  let persistence = $state<"loading" | "saved" | "unavailable">("loading");

  onMount(() => {
    let restored = false;
    try {
      const rawV2 = localStorage.getItem("pq-plan-v2");
      if (rawV2) {
        try {
          const saved = JSON.parse(rawV2);
          if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
            throw new Error("Invalid checklist");
          }
          checked = Object.fromEntries(
            phases.map((phase) => [phase.id, saved[phase.id] === true]),
          );
          restored = true;
        } catch (_) {
          // A malformed v2 value must not hide a valid v1 checklist.
        }
      }
      if (!restored) {
        const rawV1 = localStorage.getItem("pq-plan-v1");
        if (rawV1) {
          const saved = JSON.parse(rawV1);
          if (Array.isArray(saved)) {
            checked = Object.fromEntries(
              phases.map((phase, i) => [phase.id, typeof saved[i] === "boolean" ? saved[i] : false]),
            );
          }
        }
      }
      persistence = "saved";
    } catch (_) {
      persistence = "unavailable";
    }
    loaded = true;
  });

  $effect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("pq-plan-v2", JSON.stringify(checked));
      persistence = "saved";
    } catch (_) {
      persistence = "unavailable";
    }
  });

  const done = $derived(phases.filter((phase) => checked[phase.id]).length);
  const progress = $derived((done / phases.length) * 100);

  const ticks = $derived.by(() => {
    const out: number[] = [];
    for (let y = Math.ceil(start / 5) * 5; y <= horizon; y += 5) out.push(y);
    return out;
  });

  const totalDomains = domains.length;
</script>

<div class="planner">
  <div class="grid2">
    <div class="controls panel">
      <p class="kicker">Your inputs</p>

      <div class="field">
        <label for="shelf">
          <span>Data shelf life <em>X</em></span>
          <strong>{shelf} yr</strong>
        </label>
        <input id="shelf" type="range" min="1" max="50" bind:value={shelf} />
        <p class="hint">How long must this data stay confidential?</p>
      </div>

      <div class="field">
        <label for="migration">
          <span>Migration time <em>Y</em></span>
          <strong>{migration} yr</strong>
        </label>
        <input id="migration" type="range" min="1" max="15" bind:value={migration} />
        <p class="hint">From decision to the last classical dependency removed.</p>
      </div>

      <div class="field">
        <label for="qday">
          <span>Estimated Q-day <em>Z</em></span>
          <strong>{qday}</strong>
        </label>
        <input id="qday" type="range" min="2029" max="2045" bind:value={qday} />
        <p class="hint">An estimate, not a prediction. Move it and watch the verdict.</p>
      </div>

      <div class="presets">
        <p class="hint-label">Presets</p>
        <div class="pill-row">
          {#each presets as p}
            <button type="button" class="preset" onclick={() => applyPreset(p.shelf, p.migration)}>{p.label}</button>
          {/each}
        </div>
      </div>
    </div>

    <div class="result">
      <div class={`verdict ${verdict.cls}`} role="status" aria-live="polite" aria-atomic="true">
        <div class="verdict-top">
          <span class="verdict-label">{verdict.label}</span>
          <span class="verdict-head">{verdict.head}</span>
        </div>
        <p>{verdict.body}</p>
        <div class="formula">
          <span class:bad={exposed}>{shelf}</span>
          <span class="op">+</span>
          <span class:bad={exposed}>{migration}</span>
          <span class="op">{exposed ? ">" : "≤"}</span>
          <span>{zYears}</span>
          <span class="formula-note">X + Y {exposed ? ">" : "≤"} Z</span>
        </div>
      </div>

      <div class="timeline panel">
        <p class="kicker">The overlap</p>
        <div class="tl">
          <div class="tl-track">
            <div class="tl-secret" style={`left:0%;width:${pct(dataEnds)}%`}>
              <span>must stay secret</span>
            </div>
            {#if exposed}
              <div class="tl-exposed" style={`left:${pct(qday)}%;width:${Math.max(0, pct(dataEnds) - pct(qday))}%`}>
                <span>exposed</span>
              </div>
            {/if}
            <div class="tl-qday" style={`left:${pct(qday)}%`}></div>
            <div class="tl-mig" style={`left:${pct(migrationEnds)}%`}></div>
          </div>
          <div class="tl-ticks">
            {#each ticks as t}
              <span style={`left:${pct(t)}%`}>{t}</span>
            {/each}
          </div>
          <div class="tl-legend">
            <span><i class="sw sw-secret"></i>data lifetime</span>
            <span><i class="sw sw-mig"></i>migration complete</span>
            <span><i class="sw sw-qday"></i>Q-day estimate</span>
            {#if exposed}<span><i class="sw sw-exposed"></i>exposure window</span>{/if}
          </div>
        </div>
      </div>

      <p class="caveat">
        Mosca's inequality is a confidentiality model. For signatures, apply the same
        logic to <em>how long the verification key must be trusted</em>; a root that
        lives 15 years is exposed even if the session is short.
      </p>
    </div>
  </div>

  <div class="lower">
    <div class="priority panel">
      <div class="panel-head">
        <p class="kicker">If you only do eight things</p>
        <span class="mono tiny">{priority.length} of {totalDomains} domains</span>
      </div>
      <ol class="prio-list">
        {#each priority as d, i}
          <li>
            <a href={url(`/atlas/${d.slug}/`)}>
              <span class="prio-num">{String(i + 1).padStart(2, "0")}</span>
              <span class="prio-body">
                <span class="prio-name">{d.name}</span>
                <span class="prio-why">{d.short}</span>
              </span>
              <span class="prio-status">{d.status}</span>
            </a>
          </li>
        {/each}
      </ol>
      <p class="prio-foot">
        Ranked for a typical enterprise: broad exposure first, then long-lived
        secrets, then trust anchors that outlive everything.
      </p>
    </div>

    <div class="checklist panel">
      <div class="panel-head">
        <p class="kicker">Program checklist</p>
        <span class="mono tiny">{done} / {phases.length}</span>
      </div>
      <div class="pbar"><span style={`width:${progress}%`}></span></div>
      <ul>
        {#each phases as phase}
          <li>
            <label>
              <input type="checkbox" bind:checked={checked[phase.id]} />
              <span class="box" aria-hidden="true"></span>
              <span class="phase">{phase.label}</span>
            </label>
          </li>
        {/each}
      </ul>
      <p class="prio-foot" role="status" aria-live="polite">
        {persistence === "loading"
          ? "Restoring this browser’s checklist…"
          : persistence === "saved"
            ? "Saved in this browser. Not a compliance record."
            : "Browser storage is unavailable; changes will not persist after reload."}
      </p>
    </div>
  </div>
</div>

<style>
  .planner { width: 100%; }
  .grid2 {
    display: grid;
    grid-template-columns: 0.9fr 1.25fr;
    gap: 14px;
    align-items: start;
  }
  .panel { padding: 18px; }
  .kicker {
    font-family: var(--mono);
    font-size: 9px;
    letter-spacing: 0.11em;
    text-transform: uppercase;
    color: var(--faint);
    margin: 0 0 14px;
  }
  .field { margin-bottom: 18px; }
  .field label {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 1rem;
    margin-bottom: 6px;
  }
  .field label span {
    font-size: 12.5px;
    color: var(--text-soft);
  }
  .field label em {
    font-style: normal;
    font-family: var(--mono);
    font-size: 9px;
    color: var(--kem);
    margin-left: 3px;
  }
  .field label strong {
    font-family: var(--mono);
    font-size: 12px;
    color: var(--text);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .field input[type="range"] {
    width: 100%;
    height: 18px;
    margin: 0;
    appearance: none;
    background: transparent;
    cursor: pointer;
  }
  .field input[type="range"]::-webkit-slider-runnable-track {
    height: 2px;
    background: var(--line-strong);
    border-radius: 2px;
  }
  .field input[type="range"]::-moz-range-track {
    height: 2px;
    background: var(--line-strong);
  }
  .field input[type="range"]::-webkit-slider-thumb {
    appearance: none;
    width: 12px;
    height: 12px;
    margin-top: -5px;
    border-radius: 50%;
    background: var(--text);
    border: 2px solid var(--bg);
    box-shadow: 0 0 0 1px var(--line-strong);
  }
  .field input[type="range"]::-moz-range-thumb {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--text);
    border: 2px solid var(--bg);
  }
  .hint { margin: 4px 0 0; font-size: 10.5px; color: var(--faint); line-height: 1.45; }
  .hint-label {
    font-family: var(--mono);
    font-size: 8.5px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--faint);
    margin: 0 0 6px;
  }
  .presets { padding-top: 12px; border-top: 1px solid var(--line); }
  .preset {
    border: 1px solid var(--line);
    border-radius: 20px;
    background: transparent;
    color: var(--muted);
    font-family: var(--mono);
    font-size: 9.5px;
    padding: 0.26rem 0.55rem;
  }
  .preset:hover { color: var(--text); border-color: var(--line-strong); background: var(--panel-2); }
  .result { display: flex; flex-direction: column; gap: 12px; }
  .verdict {
    padding: 18px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--panel);
  }
  .verdict.bad { border-color: color-mix(in oklab, var(--risk) 40%, transparent); background: color-mix(in oklab, var(--risk) 5%, var(--panel)); }
  .verdict.warn { border-color: color-mix(in oklab, var(--sig) 38%, transparent); background: color-mix(in oklab, var(--sig) 4%, var(--panel)); }
  .verdict.good { border-color: color-mix(in oklab, var(--sym) 32%, transparent); background: color-mix(in oklab, var(--sym) 4%, var(--panel)); }
  .verdict-top { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; }
  .verdict-label {
    font-family: var(--mono);
    font-size: 10px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .verdict.bad .verdict-label { color: var(--risk); }
  .verdict.warn .verdict-label { color: var(--sig); }
  .verdict.good .verdict-label { color: var(--sym); }
  .verdict-head {
    font-family: var(--mono);
    font-size: 11px;
    color: var(--text-soft);
  }
  .verdict p { margin: 8px 0 14px; font-size: 12.5px; line-height: 1.55; color: var(--text-soft); }
  .formula {
    display: flex;
    align-items: center;
    gap: 7px;
    font-family: var(--mono);
    font-size: 15px;
    font-variant-numeric: tabular-nums;
    padding-top: 12px;
    border-top: 1px solid var(--line);
    flex-wrap: wrap;
  }
  .formula span { color: var(--text); }
  .formula .op { color: var(--faint); font-size: 12px; }
  .formula .bad { color: var(--risk); }
  .formula-note { font-size: 9px; color: var(--faint); margin-left: auto; letter-spacing: 0.04em; }
  .timeline .tl { margin-top: 4px; }
  .tl-track {
    position: relative;
    height: 30px;
    background: var(--bg-soft);
    border: 1px solid var(--line);
    border-radius: 5px;
    overflow: hidden;
  }
  .tl-secret {
    position: absolute;
    top: 0;
    bottom: 0;
    background: color-mix(in oklab, var(--kem) 14%, transparent);
    border-right: 1px solid color-mix(in oklab, var(--kem) 35%, transparent);
  }
  .tl-secret span, .tl-exposed span {
    position: absolute;
    left: 5px;
    top: 50%;
    transform: translateY(-50%);
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.04em;
    color: var(--muted);
    white-space: nowrap;
  }
  .tl-exposed {
    position: absolute;
    top: 0;
    bottom: 0;
    background: repeating-linear-gradient(135deg, color-mix(in oklab, var(--risk) 30%, transparent) 0 4px, transparent 4px 8px);
  }
  .tl-exposed span { color: var(--risk); font-weight: 600; display: none; }
  .tl-qday {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--sig);
  }
  .tl-mig {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--sym);
    border-left: 1px dashed var(--sym);
  }
  .tl-ticks { position: relative; height: 16px; margin-top: 3px; }
  .tl-ticks span {
    position: absolute;
    transform: translateX(-50%);
    font-family: var(--mono);
    font-size: 8px;
    color: var(--faint);
    white-space: nowrap;
  }
  .tl-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.7rem 1rem;
    margin-top: 6px;
    font-size: 9px;
    color: var(--faint);
    font-family: var(--mono);
  }
  .tl-legend span { display: inline-flex; align-items: center; gap: 4px; }
  .sw { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }
  .sw-secret { background: color-mix(in oklab, var(--kem) 45%, transparent); }
  .sw-mig { background: var(--sym); }
  .sw-qday { background: var(--sig); }
  .sw-exposed { background: repeating-linear-gradient(135deg, var(--risk) 0 2px, transparent 2px 4px); }
  .caveat {
    margin: 0;
    font-size: 10.5px;
    line-height: 1.5;
    color: var(--faint);
    padding: 0 4px;
  }
  .caveat em { color: var(--text-soft); font-style: normal; }
  .lower {
    display: grid;
    grid-template-columns: 1.25fr 0.75fr;
    gap: 14px;
    margin-top: 14px;
    align-items: start;
  }
  .panel-head { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; }
  .panel-head .kicker { margin-bottom: 14px; }
  .prio-list { list-style: none; padding: 0; margin: 0; }
  .prio-list li { border-top: 1px solid var(--line); }
  .prio-list li:first-child { border-top: 0; }
  .prio-list a {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 0;
    text-decoration: none;
    color: inherit;
  }
  .prio-list a:hover .prio-name { color: var(--link); }
  .prio-num { font-family: var(--mono); font-size: 9px; color: var(--faint); flex: none; width: 18px; }
  .prio-body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .prio-name { font-size: 12.5px; color: var(--text); line-height: 1.3; }
  .prio-why { font-size: 10.5px; color: var(--faint); line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .prio-status {
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--faint);
    flex: none;
  }
  .prio-foot { margin: 10px 0 0; font-size: 10px; color: var(--faint); line-height: 1.5; }
  .pbar { height: 3px; background: var(--panel-3); border-radius: 3px; overflow: hidden; margin-bottom: 12px; }
  .pbar span { display: block; height: 100%; background: var(--sym); transition: width 0.35s var(--ease); }
  .checklist ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
  .checklist label { display: flex; gap: 9px; align-items: flex-start; cursor: pointer; }
  .checklist input { position: absolute; opacity: 0; width: 0; height: 0; }
  .box {
    width: 14px;
    height: 14px;
    flex: none;
    margin-top: 2px;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    background: var(--bg-soft);
    position: relative;
  }
  .checklist input:checked + .box {
    background: var(--sym);
    border-color: var(--sym);
  }
  .checklist input:checked + .box::after {
    content: "";
    position: absolute;
    left: 4px;
    top: 1px;
    width: 4px;
    height: 7px;
    border: solid #04120a;
    border-width: 0 1.5px 1.5px 0;
    transform: rotate(45deg);
  }
  .checklist input:focus-visible + .box { outline: 2px solid var(--kem); outline-offset: 2px; }
  .phase { font-size: 11.5px; line-height: 1.45; color: var(--text-soft); }
  .checklist input:checked ~ .phase { color: var(--faint); text-decoration: line-through; }
  .mono { font-family: var(--mono); }
  .tiny { font-size: 9px; color: var(--faint); }
  @media (max-width: 900px) {
    .grid2, .lower { grid-template-columns: minmax(0, 1fr); }
    .prio-why {
      white-space: normal;
      overflow: visible;
      text-overflow: clip;
    }
  }
</style>
