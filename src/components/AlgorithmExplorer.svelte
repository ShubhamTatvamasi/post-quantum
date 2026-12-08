<script lang="ts">
  import { algorithms, baselines, fmtBytes } from "@/data/algorithms";
  import { url } from "@/lib/site";

  type Filter = "all" | "kem" | "sig" | "other";
  type Metric = "artifact" | "publicKey" | "secretKey";

  let filter = $state<Filter>("all");
  let metric = $state<Metric>("artifact");

  const filterLabels: { id: Filter; label: string }[] = [
    { id: "all", label: "Everything" },
    { id: "kem", label: "Key establishment" },
    { id: "sig", label: "Signatures" },
    { id: "other", label: "Hybrid & stateful" },
  ];

  const metricLabels: { id: Metric; label: string }[] = [
    { id: "artifact", label: "Ciphertext / signature" },
    { id: "publicKey", label: "Public key" },
    { id: "secretKey", label: "Secret key" },
  ];

  const kindOf = (k: string): Filter =>
    k === "kem" ? "kem" : k === "signature" ? "sig" : "other";

  interface Row {
    id: string;
    label: string;
    sub: string;
    value: number;
    color: string;
    kind: string;
    level: number | null;
    href: string | null;
  }

  const rows = $derived.by<Row[]>(() => {
    const out: Row[] = [];
    for (const a of algorithms) {
      if (filter !== "all" && kindOf(a.kind) !== filter) continue;
      for (const p of a.params) {
        const value = p[metric];
        if (value === null || value === undefined) continue;
        out.push({
          id: `${a.id}-${p.label}`,
          label: p.label,
          sub: a.name,
          value,
          color:
            a.accent === "kem"
              ? "var(--kem)"
              : a.accent === "sig"
                ? "var(--sig)"
                : "var(--threat)",
          kind: a.kind,
          level: p.level,
          href: url(`/algorithms/${a.id}/`),
        });
      }
    }
    if (filter === "all" || filter === "sig") {
      for (const b of baselines) {
        const value = b[metric];
        if (value === null || value === undefined) continue;
        out.push({
          id: b.label,
          label: b.label,
          sub: "classical baseline",
          value,
          color: "var(--faint)",
          kind: "classical",
          level: null,
          href: null,
        });
      }
    }
    return out.sort((a, b) => b.value - a.value);
  });

  const max = $derived(Math.max(...rows.map((r) => r.value), 1));

  const detail = $derived(
    algorithms.filter((a) => filter === "all" || kindOf(a.kind) === filter),
  );

  const metricNote = $derived(
    metric === "artifact"
      ? "The bytes that cross the wire per operation. This is what breaks MTU, DNS and certificate chains."
      : metric === "publicKey"
        ? "The bytes a verifier or peer must store. This is what breaks boot ROMs, TPMs and constrained devices."
        : "The bytes the key owner must protect. This is what breaks HSM backups and escrow.",
  );

  function fmtInt(n: number) {
    return n.toLocaleString("en-US");
  }
</script>

<div class="explorer">
  <div class="controls">
    <div class="control-row">
      <span class="control-label">Show</span>
      <div class="seg" role="group" aria-label="Algorithm family">
        {#each filterLabels as f}
          <button type="button" aria-pressed={filter === f.id} class:on={filter === f.id} onclick={() => (filter = f.id)}>{f.label}</button>
        {/each}
      </div>
    </div>
    <div class="control-row">
      <span class="control-label">Measure</span>
      <div class="seg" role="group" aria-label="Size metric">
        {#each metricLabels as m}
          <button type="button" aria-pressed={metric === m.id} class:on={metric === m.id} onclick={() => (metric = m.id)}>{m.label}</button>
        {/each}
      </div>
    </div>
  </div>

  <p class="metric-note">{metricNote}</p>

  <div class="chart" role="list" aria-label="Bar chart comparing byte sizes">
    {#each rows as row (row.id)}
      <div class="row" role="listitem">
        <svelte:element
          this={row.href ? "a" : "div"}
          class="row-content"
          class:is-linked={row.href !== null}
          href={row.href ?? undefined}
          aria-label={row.href ? `${row.label}, ${row.sub}: ${fmtInt(row.value)} bytes` : undefined}
        >
          <div class="row-label">
            <span class="row-name">{row.label}</span>
            <span class="row-sub">{row.sub}</span>
          </div>
          <div class="track">
            <span class:fill-base={!row.href} class="fill" style={`width:${(row.value / max) * 100}%;background:${row.href ? row.color : "var(--faint)"}`}></span>
          </div>
          <div class="row-val">{fmtInt(row.value)}<span> B</span></div>
          <div class="row-level">
            {#if row.level}
              <span title={`NIST category ${row.level}`}>L{row.level}</span>
            {:else}
              <span class="dash">—</span>
            {/if}
          </div>
        </svelte:element>
      </div>
    {/each}
    {#if rows.length === 0}
      <div class="row" role="listitem">
        <p class="chart-empty" role="status">
          No byte sizes to display. The selected {metric === "publicKey" ? "public key" : metric === "secretKey" ? "secret key" : "ciphertext / signature"} metric is unavailable or not applicable for {filter === "other" ? "hybrid and stateful algorithms" : "this algorithm family"}. Choose another metric or family.
        </p>
      </div>
    {/if}
  </div>

  <div class="chart-foot">
    <span>Bar length is linear. The largest value sets the scale.</span>
    <span class="mono" role="status" aria-live="polite" aria-atomic="true">{metricLabels.find((item) => item.id === metric)?.label} · {rows.length} parameter sets</span>
  </div>

  <div class="budget">
    <div class="budget-icon" aria-hidden="true">Δ</div>
    <div>
      <p class="budget-title">The handshake budget</p>
      <p>
        Two X25519 key shares total <strong>64 bytes</strong>. X25519MLKEM768 sends
        <strong>1,216 bytes</strong> from the client and <strong>1,120 bytes</strong> from the
        server — 2,336 bytes combined. Each direction fits a typical Ethernet-sized TCP MSS
        on its own; their sum is bidirectional, not one segment.
      </p>
    </div>
  </div>

  <div class="detail-cards">
    {#each detail as a}
      <a class="dc" href={url(`/algorithms/${a.id}/`)}>
        <div class="dc-top">
          <span class="dc-name">{a.name}</span>
          <span class="dc-status" class:final={a.status === "final"} class:dev={a.status === "development" || a.status === "selected"}>{a.statusLabel.split(" · ")[0]}</span>
        </div>
        <p class="dc-aka">{a.aka}</p>
        <p class="dc-sum">{a.summary}</p>
        <div class="dc-sizes">
          {#each a.params.slice(0, 3) as p}
            <span>{p.label.replace(a.name + "-", "")} · {fmtBytes(p.artifact)}</span>
          {/each}
        </div>
        <span class="dc-link">Parameters & notes <span aria-hidden="true">→</span></span>
      </a>
    {/each}
  </div>
</div>

<style>
  .explorer { width: 100%; }
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 24px;
    align-items: center;
    margin-bottom: 10px;
  }
  .control-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .control-label {
    font-family: var(--mono);
    font-size: 9px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--faint);
  }
  .seg {
    display: inline-flex;
    padding: 2px;
    border: 1px solid var(--line);
    border-radius: 7px;
    background: var(--bg-soft);
  }
  .seg button {
    border: 0;
    background: transparent;
    color: var(--muted);
    padding: 0.32rem 0.6rem;
    border-radius: 5px;
    font-family: var(--mono);
    font-size: 10px;
    letter-spacing: 0.02em;
    white-space: nowrap;
  }
  .seg button:hover { color: var(--text); }
  .seg button.on { background: var(--panel-3); color: var(--text); }
  .metric-note {
    font-size: 11.5px;
    color: var(--faint);
    margin: 0 0 18px;
    line-height: 1.5;
    max-width: 80ch;
  }
  .chart {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 18px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--panel);
  }
  .row-content {
    display: grid;
    grid-template-columns: 190px 1fr 78px 30px;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    border-radius: 4px;
    color: inherit;
    text-decoration: none;
  }
  .row-content.is-linked:hover { text-decoration: none; }
  .row-content.is-linked:hover .fill { opacity: 1; }
  .row-content.is-linked:focus-visible { outline: 2px solid var(--link); outline-offset: 2px; }
  .row-label { display: flex; flex-direction: column; line-height: 1.2; min-width: 0; }
  .row-name {
    font-family: var(--mono);
    font-size: 10.5px;
    color: var(--text-soft);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .row-sub { font-size: 9px; color: var(--faint); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .track {
    height: 14px;
    background: color-mix(in oklab, var(--panel-3) 55%, transparent);
    border-radius: 3px;
    overflow: hidden;
  }
  .fill {
    display: block;
    height: 100%;
    border-radius: 3px;
    opacity: 0.8;
    transition: width 0.5s var(--ease), opacity 0.2s;
  }
  .fill:hover { opacity: 1; }
  .fill-base { background: var(--faint); opacity: 0.4; }
  .chart-empty {
    margin: 0;
    padding: 18px 8px;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.6;
    text-align: center;
  }
  .row-val {
    font-family: var(--mono);
    font-size: 10.5px;
    text-align: right;
    color: var(--text-soft);
    font-variant-numeric: tabular-nums;
  }
  .row-val span { color: var(--faint); font-size: 8.5px; }
  .row-level {
    font-family: var(--mono);
    font-size: 9px;
    text-align: center;
    color: var(--muted);
  }
  .row-level .dash { color: var(--faint); }
  .chart-foot {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    margin: 8px 0 22px;
    font-size: 9.5px;
    color: var(--faint);
  }
  .budget {
    display: flex;
    gap: 14px;
    padding: 16px 18px;
    border: 1px solid var(--line);
    border-left: 2px solid var(--kem);
    border-radius: 9px;
    background: color-mix(in oklab, var(--kem) 4%, var(--panel));
    margin-bottom: 30px;
  }
  .budget-icon {
    font-family: var(--mono);
    font-size: 18px;
    color: var(--kem);
    line-height: 1;
    padding-top: 2px;
  }
  .budget-title {
    font-family: var(--mono);
    font-size: 10px;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--kem);
    margin: 0 0 4px;
  }
  .budget p { margin: 0; font-size: 12.5px; line-height: 1.55; color: var(--text-soft); }
  .budget strong { color: var(--text); font-weight: 600; }
  .detail-cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 10px;
  }
  .dc {
    display: flex;
    flex-direction: column;
    padding: 16px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--panel);
    color: inherit;
    text-decoration: none;
    transition: border-color 0.2s, background 0.2s, transform 0.25s var(--ease);
  }
  .dc:hover { text-decoration: none; border-color: var(--line-strong); background: var(--panel-2); transform: translateY(-2px); }
  .dc-top { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; }
  .dc-name { font-family: var(--mono); font-size: 14px; color: var(--text); }
  .dc-status {
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--sig);
    border: 1px solid color-mix(in oklab, var(--sig) 30%, transparent);
    border-radius: 4px;
    padding: 1px 4px;
    white-space: nowrap;
  }
  .dc-status.final { color: var(--sym); border-color: color-mix(in oklab, var(--sym) 30%, transparent); }
  .dc-status.dev { color: var(--risk); border-color: color-mix(in oklab, var(--risk) 30%, transparent); }
  .dc-aka { font-family: var(--mono); font-size: 9px; color: var(--faint); margin: 2px 0 8px; }
  .dc-sum { font-size: 11.5px; line-height: 1.55; color: var(--muted); margin: 0 0 10px; flex: 1; }
  .dc-sizes { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 10px; }
  .dc-sizes span {
    font-family: var(--mono);
    font-size: 8.5px;
    color: var(--text-soft);
    background: var(--panel-2);
    border: 1px solid var(--line);
    border-radius: 3px;
    padding: 1px 4px;
  }
  .dc-link { font-family: var(--mono); font-size: 9.5px; color: var(--link); letter-spacing: 0.03em; }
  @media (max-width: 700px) {
    .controls { flex-direction: column; align-items: stretch; gap: 12px; }
    .control-row { flex-direction: column; align-items: flex-start; gap: 5px; }
    .seg { flex-wrap: wrap; }
    .row-content { grid-template-columns: 110px 1fr 62px 24px; gap: 6px; }
    .row-sub { display: none; }
    .row-val { font-size: 9px; }
    .chart { padding: 12px; }
    .detail-cards { grid-template-columns: 1fr; }
  }
</style>
