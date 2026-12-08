<script lang="ts">
  import { algorithms, baselines, fmtBytes } from "@/data/algorithms";

  interface Option {
    id: string;
    label: string;
    bytes: number;
    note: string;
  }

  const options: Option[] = [];
  for (const a of algorithms) {
    for (const p of a.params) {
      if (p.artifact === null) continue;
      options.push({
        id: `${a.id}-${p.label}`,
        label: p.artifactLabel === "share" ? p.label : `${p.label} ${p.artifactLabel}`,
        bytes: p.artifact,
        note: `${a.name} · ${a.standard}`,
      });
    }
  }
  for (const b of baselines) {
    options.push({
      id: `base-${b.label}`,
      label: `${b.label} ${b.artifactLabel}`,
      bytes: b.artifact,
      note: "classical baseline",
    });
  }

  let selectedId = $state("ml-dsa-ML-DSA-65");
  const selected = $derived(options.find((o) => o.id === selectedId) ?? options[0]);

  let mtu = $state(1232);
  const mtus = [
    {
      value: 1232,
      label: "DNS over UDP",
      note: "1280-byte IPv6 MTU minus 40-byte IPv6 and 8-byte UDP headers",
    },
    {
      value: 1460,
      label: "TCP over IPv4",
      note: "1500-byte MTU minus 20-byte IPv4 and 20-byte TCP headers, before options",
    },
    {
      value: 1440,
      label: "TCP over IPv6",
      note: "1500-byte MTU minus 40-byte IPv6 and 20-byte TCP headers, before options",
    },
    {
      value: 8940,
      label: "Jumbo TCP over IPv6",
      note: "9000-byte MTU minus 40-byte IPv6 and 20-byte TCP headers, before options",
    },
  ];

  const packets = $derived(Math.ceil(selected.bytes / mtu));
  const unused = $derived(packets * mtu - selected.bytes);
  const efficiency = $derived((selected.bytes / (packets * mtu)) * 100);

  const shown = $derived(Math.min(packets, 14));
  const lastFraction = $derived(
    packets <= 14 ? (selected.bytes % mtu || mtu) / mtu : 1,
  );
</script>

<div class="budget">
  <div class="controls">
    <div class="sel-wrap">
      <label for="artifact">Artifact</label>
      <select id="artifact" bind:value={selectedId}>
        {#each options as o}
          <option value={o.id}>{o.label} — {o.bytes.toLocaleString("en-US")} B</option>
        {/each}
      </select>
      <span class="sel-note">{selected.note}</span>
    </div>
    <div class="mtu-wrap">
      <span class="lbl">Payload budget</span>
      <div class="seg" role="group" aria-label="Payload budget in bytes">
        {#each mtus as m}
          <button type="button" title={m.label} aria-pressed={mtu === m.value} class:on={mtu === m.value} onclick={() => (mtu = m.value)}>{m.value}</button>
        {/each}
      </div>
      <span class="sel-note">
        {mtus.find((m) => m.value === mtu)?.label} · {mtus.find((m) => m.value === mtu)?.note}
      </span>
    </div>
  </div>

  <div class="visual">
    <div class="cells" aria-hidden="true">
      {#each Array.from({ length: shown }) as _, i}
        <div class="cell" class:last={i === shown - 1 && packets <= 14}>
          {#if i === shown - 1}
            <span
              class="fill"
              class:overflow={packets > 14}
              style={`width:${packets > 14 ? 100 : lastFraction * 100}%`}
            ></span>
          {:else}
            <span class="fill" style="width:100%"></span>
          {/if}
          <span class="cell-label">{i + 1}</span>
        </div>
      {/each}
      {#if packets > 14}
        <div class="more">+{packets - 14}</div>
      {/if}
    </div>

    <div class="readout" role="status" aria-live="polite" aria-atomic="true">
      <div class="ro">
        <span class="ro-label">Artifact</span>
        <span class="ro-val">{fmtBytes(selected.bytes)}</span>
      </div>
      <div class="ro">
        <span class="ro-label">Payload units</span>
        <span class="ro-val" class:bad={packets > 1}>{packets}</span>
      </div>
      <div class="ro">
        <span class="ro-label">Unused capacity</span>
        <span class="ro-val">{fmtBytes(unused)}</span>
      </div>
      <div class="ro">
        <span class="ro-label">Budget used</span>
        <span class="ro-val">{efficiency.toFixed(0)}%</span>
      </div>
    </div>
  </div>

  <p class="verdict">
    {#if packets === 1}
      The artifact fits one <strong>{mtu}-byte payload budget</strong>. Protocol messages,
      TLS records, and other handshake content still need their own overhead allowance.
    {:else}
      The artifact needs <strong>{packets} payload units</strong> at <strong>{mtu} bytes</strong>,
      with {fmtBytes(unused)} unused in the final unit—not padding on the wire. This is an
      artifact-only estimate; DNS fallback, TCP segmentation, and loss behavior are protocol-specific.
    {/if}
  </p>
</div>

<style>
  .budget {
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--panel);
    padding: 18px;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 18px 28px;
    margin-bottom: 18px;
  }
  .sel-wrap { display: flex; flex-direction: column; gap: 3px; min-width: 260px; flex: 1; }
  label, .lbl {
    font-family: var(--mono);
    font-size: 8.5px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--faint);
  }
  select {
    width: 100%;
    padding: 0.5rem 0.6rem;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--bg-soft);
    color: var(--text);
    font-family: var(--mono);
    font-size: 11px;
  }
  .sel-note { font-size: 9.5px; color: var(--faint); }
  .mtu-wrap { display: flex; flex-direction: column; gap: 3px; }
  .seg {
    display: inline-flex;
    padding: 2px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--bg-soft);
  }
  .seg button {
    border: 0;
    background: transparent;
    color: var(--muted);
    padding: 0.3rem 0.55rem;
    border-radius: 4px;
    font-family: var(--mono);
    font-size: 10px;
  }
  .seg button.on { background: var(--panel-3); color: var(--text); }
  .cells {
    display: flex;
    gap: 3px;
    align-items: stretch;
    height: 54px;
    margin-bottom: 12px;
  }
  .cell {
    position: relative;
    flex: 1;
    min-width: 10px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--bg-soft);
    overflow: hidden;
  }
  .fill {
    position: absolute;
    inset: 0 auto 0 0;
    background: linear-gradient(90deg, color-mix(in oklab, var(--kem) 78%, transparent), color-mix(in oklab, var(--kem) 48%, transparent));
    box-shadow: inset -1px 0 0 color-mix(in oklab, var(--kem) 55%, transparent);
  }
  .fill.overflow { background: var(--risk); }
  .cell-label {
    position: absolute;
    bottom: 3px;
    right: 4px;
    font-family: var(--mono);
    font-size: 7.5px;
    color: var(--faint);
    z-index: 2;
  }
  .more {
    display: grid;
    place-items: center;
    flex: none;
    padding: 0 8px;
    border: 1px dashed var(--line-strong);
    border-radius: 4px;
    font-family: var(--mono);
    font-size: 9px;
    color: var(--risk);
  }
  .readout {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1px;
    background: var(--line);
    border: 1px solid var(--line);
    border-radius: 7px;
    overflow: hidden;
  }
  .ro { background: var(--bg-soft); padding: 8px 10px; }
  .ro-label {
    display: block;
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--faint);
    margin-bottom: 2px;
  }
  .ro-val {
    font-family: var(--mono);
    font-size: 14px;
    color: var(--text-soft);
    font-variant-numeric: tabular-nums;
  }
  .ro-val.bad { color: var(--risk); }
  .verdict { margin: 14px 0 0; font-size: 12px; line-height: 1.55; color: var(--muted); }
  .verdict strong { color: var(--text); font-weight: 600; }
  @media (max-width: 640px) {
    .readout { grid-template-columns: repeat(2, 1fr); }
    .cells { height: 40px; }
  }
</style>
