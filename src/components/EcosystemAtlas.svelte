<script lang="ts">
  import { domains, domainBySlug } from "@/data/domains";
  import { layers, statusMeta, type Status, type Domain } from "@/lib/types";
  import { icons } from "@/lib/icons";
  import { algoById } from "@/data/algorithms";
  import { url } from "@/lib/site";
  import { isolateBackground, trapFocus } from "@/lib/dialog";
  import { onMount, tick } from "svelte";

  let query = $state("");
  let status = $state<Status | "all">("all");
  let layer = $state<string>("all");
  let selected = $state<Domain | null>(null);
  let filterInputEl = $state<HTMLInputElement | null>(null);
  let drawerEl = $state<HTMLElement | null>(null);
  let closeButtonEl = $state<HTMLButtonElement | null>(null);
  let returnFocus: HTMLElement | null = null;
  let previousSlug: string | null = null;
  let drawerDepth = 0;

  const statuses: (Status | "all")[] = [
    "all",
    "deployed",
    "available",
    "drafting",
    "gap",
    "watch",
  ];

  const filtered = $derived(
    domains.filter((d) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.short.toLowerCase().includes(q) ||
        d.standards.join(" ").toLowerCase().includes(q) ||
        d.tools.join(" ").toLowerCase().includes(q);
      const matchesStatus = status === "all" || d.status === status;
      const matchesLayer = layer === "all" || d.layer === layer;
      return matchesQuery && matchesStatus && matchesLayer;
    }),
  );

  const grouped = $derived(
    layers
      .map((l) => ({ ...l, items: filtered.filter((d) => d.layer === l.id) }))
      .filter((g) => g.items.length > 0),
  );

  const urgencyMeta: Record<number, { label: string; cls: string }> = {
    3: { label: "Act now", cls: "u3" },
    2: { label: "Plan", cls: "u2" },
    1: { label: "Watch", cls: "u1" },
  };

  function isUsefulReturnTarget(target: Element | null): target is HTMLElement {
    return (
      target instanceof HTMLElement &&
      target !== document.body &&
      target !== document.documentElement
    );
  }

  function domainCardFor(d: Domain | null) {
    if (!d) return null;
    return (
      Array.from(document.querySelectorAll<HTMLElement>(".dcard")).find(
        (card) => card.dataset.domain === d.slug,
      ) ?? null
    );
  }

  function open(d: Domain, event?: MouseEvent) {
    if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    event?.preventDefault();
    if (!selected) {
      const active = document.activeElement;
      returnFocus = event && isUsefulReturnTarget(active) ? active : null;
    }
    drawerDepth += 1;
    selected = d;
    history.pushState({ pqAtlasDepth: drawerDepth }, "", `#${d.slug}`);
  }
  async function close(updateHistory = true) {
    const closing = selected;
    const savedFocus = returnFocus;
    const depth = drawerDepth;
    returnFocus = null;
    drawerDepth = 0;
    selected = null;

    if (updateHistory && depth > 0) {
      const navigated = new Promise<void>((resolve) => {
        window.addEventListener("popstate", () => resolve(), { once: true });
      });
      history.go(-depth);
      await navigated;
    }
    if (updateHistory) {
      history.replaceState(null, "", location.pathname + location.search);
      // A direct deep link may have been reopened while unwinding related drawers.
      selected = null;
    }
    tick().then(() => {
      const target =
        isUsefulReturnTarget(savedFocus) && savedFocus.isConnected
          ? savedFocus
          : (domainCardFor(closing) ?? filterInputEl);
      target?.focus({ preventScroll: true });
    });
  }
  function onKey(e: KeyboardEvent) {
    if (e.defaultPrevented || !selected) return;
    if (e.key === "Escape") {
      e.preventDefault();
      void close();
    } else {
      trapFocus(e, drawerEl);
    }
  }
  function reset() {
    query = "";
    status = "all";
    layer = "all";
  }

  $effect(() => {
    if (!selected) {
      previousSlug = null;
      return;
    }
    const slug = selected.slug;
    const changed = slug !== previousSlug;
    previousSlug = slug;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const restoreBackground = isolateBackground(drawerEl);
    tick().then(() => {
      if (changed) drawerEl?.scrollTo({ top: 0 });
      closeButtonEl?.focus({ preventScroll: true });
    });
    return () => {
      restoreBackground();
      document.documentElement.style.overflow = previousOverflow;
    };
  });

  function syncHash() {
    const depth = history.state?.pqAtlasDepth;
    drawerDepth = Number.isInteger(depth) && depth > 0 ? depth : 0;
    const slug = location.hash.slice(1);
    const requested = domainBySlug[slug];
    if (requested && selected?.slug !== slug) {
      if (!selected) {
        const active = document.activeElement;
        returnFocus = isUsefulReturnTarget(active) ? active : null;
      }
      selected = requested;
    } else if (!requested && selected) {
      void close(false);
    }
  }

  onMount(() => {
    const requested = new URLSearchParams(location.search).get("layer");
    if (requested && layers.some((l) => l.id === requested)) layer = requested;
    syncHash();
  });
</script>

<svelte:window onkeydown={onKey} onhashchange={syncHash} onpopstate={syncHash} />

<div class="atlas">
  <div class="toolbar">
    <div class="search-row">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M16 16l5 5"></path></svg>
        <input
          bind:this={filterInputEl}
          bind:value={query}
          type="search"
          placeholder="Filter by domain, standard or algorithm…"
          aria-label="Filter domains"
          spellcheck="false"
        />
        {#if query}
          <button type="button" class="clear" onclick={() => (query = "")} aria-label="Clear filter">×</button>
        {/if}
      </div>
      <span class="count" role="status" aria-live="polite">{filtered.length}<span> / {domains.length}</span></span>
    </div>

    <div class="filters">
      <div class="filter-group" role="group" aria-label="Filter by status">
        {#each statuses as s}
          <button type="button"
            class="chip"
            aria-pressed={status === s}
            class:on={status === s}
            onclick={() => (status = s)}
          >
            {#if s !== "all"}<span class={`chip-dot ${statusMeta[s].className}`}></span>{/if}
            {s === "all" ? "All statuses" : statusMeta[s].label}
          </button>
        {/each}
      </div>
      <div class="filter-group layer-filter" role="group" aria-label="Filter by layer">
        <button type="button" class="chip" aria-pressed={layer === "all"} class:on={layer === "all"} onclick={() => (layer = "all")}>All layers</button>
        {#each layers as l}
          <button type="button" class="chip" aria-pressed={layer === l.id} class:on={layer === l.id} onclick={() => (layer = l.id)}>
            <span class="layer-dot" style={`background:${l.color}`}></span>{l.name}
          </button>
        {/each}
      </div>
    </div>
  </div>

  <div class="legend">
    <span class="legend-title">Status</span>
    {#each statuses.filter((s) => s !== "all") as s}
      <span class="legend-item"><span class={`dot ${statusMeta[s].className}`}></span>{statusMeta[s].label}</span>
    {/each}
    <span class="legend-sep"></span>
    <span class="legend-item"><span class="dot u3"></span>Act now</span>
    <span class="legend-item"><span class="dot u2"></span>Plan</span>
    <span class="legend-item"><span class="dot u1"></span>Watch</span>
  </div>

  {#if grouped.length === 0}
    <div class="empty">
      <p>Nothing matches that combination.</p>
      <button type="button" class="btn btn-ghost" onclick={reset}>Reset filters</button>
    </div>
  {:else}
    {#each grouped as group}
      <section class="layer-block" aria-labelledby={`layer-${group.id}`}>
        <header class="layer-head">
          <span class="layer-index" style={`color:${group.color}`}>{group.index}</span>
          <div>
            <h2 id={`layer-${group.id}`}>{group.name}</h2>
            <p>{group.blurb}</p>
          </div>
          <span class="layer-count">{group.items.length}</span>
        </header>

        <div class="cards">
          {#each group.items as d}
            <a class="dcard" data-domain={d.slug} href={url(`/atlas/${d.slug}/`)} aria-haspopup="dialog" onclick={(event) => open(d, event)}>
              <span class="dcard-top">
                <span class="glyph" style={`color:${group.color}`}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    {@html icons[d.glyph] ?? icons.shield}
                  </svg>
                </span>
                <span class={`st ${statusMeta[d.status].className}`}>{statusMeta[d.status].label}</span>
              </span>
              <span class="dcard-name">{d.name}</span>
              <span class="dcard-short">{d.short}</span>
              <span class="dcard-foot">
                <span class={`urg ${urgencyMeta[d.urgency].cls}`}>{urgencyMeta[d.urgency].label}</span>
                <span class="exposure">
                  {d.exposure === "both" ? "confidentiality + authenticity" : d.exposure}
                </span>
              </span>
            </a>
          {/each}
        </div>
      </section>
    {/each}
  {/if}
</div>

{#if selected}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="drawer-backdrop" onclick={() => void close()} role="presentation">
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <aside
      bind:this={drawerEl}
      class="drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
    >
      <div class="drawer-head">
        <div class="drawer-title">
          <span class="glyph big">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              {@html icons[selected.glyph] ?? icons.shield}
            </svg>
          </span>
          <div>
            <p class="drawer-kicker">{layers.find((l) => l.id === selected!.layer)?.name}</p>
            <h2 id="drawer-title">{selected.name}</h2>
          </div>
        </div>
        <button type="button" bind:this={closeButtonEl} class="drawer-close" onclick={() => void close()} aria-label="Close details">×</button>
      </div>

      <div class="drawer-body">
        <div class="drawer-status">
          <span class={`st ${statusMeta[selected.status].className}`}>{statusMeta[selected.status].label}</span>
          <span class="drawer-status-note">{selected.statusNote}</span>
        </div>

        <div class="meta-grid">
          <div><span>Exposure</span><strong>{selected.exposure === "both" ? "Confidentiality + authenticity" : selected.exposure}</strong></div>
          <div><span>Urgency</span><strong class={urgencyMeta[selected.urgency].cls}>{urgencyMeta[selected.urgency].label}</strong></div>
          <div><span>Shelf life</span><strong>{selected.shelfLife}</strong></div>
        </div>

        <p class="drawer-headline">{selected.headline}</p>

        <section class="drawer-section">
          <h3><span>01</span> What breaks</h3>
          <p>{selected.threat}</p>
        </section>

        <section class="drawer-section">
          <h3><span>02</span> Deploy now</h3>
          <p>{selected.today}</p>
          <ol class="steps">
            {#each selected.steps as step}<li>{step}</li>{/each}
          </ol>
        </section>

        {#if selected.verify}
          <section class="drawer-section">
            <h3><span>03</span> Verify it</h3>
            <p class="verify-cap">{selected.verify.caption}</p>
            <pre><code>{selected.verify.code}</code></pre>
          </section>
        {/if}

        <section class="drawer-section">
          <h3><span>04</span> Reality check</h3>
          <p>{selected.reality}</p>
        </section>

        <div class="drawer-lists">
          <div>
            <p class="mini-head">Algorithms</p>
            <div class="pill-row">
              {#each selected.tools as t}
                {#if algoById[t]}
                  <a class="tag" href={url(`/algorithms/${t}/`)}>{algoById[t].name}</a>
                {:else}
                  <span class="tag">{t === "sym" ? "AES-256 / SHA-384" : t}</span>
                {/if}
              {/each}
            </div>
          </div>
          <div>
            <p class="mini-head">Standards</p>
            <div class="pill-row">
              {#each selected.standards as s}<span class="tag">{s}</span>{/each}
            </div>
          </div>
        </div>

        <div class="drawer-lists">
          <div>
            <p class="mini-head">Related</p>
            <div class="related">
              {#each selected.related as r}
                {#if domainBySlug[r]}
                  <button type="button" onclick={() => open(domainBySlug[r])}>{domainBySlug[r].name}</button>
                {/if}
              {/each}
            </div>
          </div>
        </div>

        <a class="full-link" href={url(`/atlas/${selected.slug}/`)}>
          Read the full page
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </aside>
  </div>
{/if}

<style>
  .atlas { position: relative; }
  .toolbar {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 14px;
  }
  .search-row { display: flex; align-items: center; gap: 12px; }
  .search-box {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    flex: 1;
    height: 40px;
    padding: 0 12px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--panel);
    color: var(--faint);
  }
  .search-box:focus-within { border-color: var(--line-strong); }
  .search-box:has(input:focus-visible) { outline: 2px solid var(--kem); outline-offset: 2px; }
  .search-box input {
    flex: 1;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--text);
    font-size: 13.5px;
    font-family: var(--sans);
    min-width: 0;
  }
  .search-box input::placeholder { color: var(--faint); }
  .clear {
    border: 0;
    background: transparent;
    color: var(--faint);
    font-size: 16px;
    line-height: 1;
    padding: 0 2px;
  }
  .clear:hover { color: var(--text); }
  .count {
    font-family: var(--mono);
    font-size: 12px;
    color: var(--text-soft);
    font-variant-numeric: tabular-nums;
    flex: none;
  }
  .count span { color: var(--faint); }
  .filters { display: flex; flex-direction: column; gap: 7px; }
  .filter-group { display: flex; flex-wrap: wrap; gap: 5px; }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.35em;
    padding: 0.3rem 0.62rem;
    border: 1px solid transparent;
    border-radius: 6px;
    background: transparent;
    color: var(--muted);
    font-family: var(--mono);
    font-size: 10.5px;
    letter-spacing: 0.02em;
    white-space: nowrap;
    transition: color 0.15s, background 0.15s, border-color 0.15s;
  }
  .chip:hover { color: var(--text); background: var(--panel-2); }
  .chip.on {
    color: var(--text);
    background: var(--panel-2);
    border-color: var(--line-strong);
  }
  .chip-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
  .layer-dot { width: 5px; height: 5px; border-radius: 1px; opacity: 0.85; }
  .legend {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.9rem;
    padding: 0.55rem 0.8rem;
    margin-bottom: 26px;
    border: 1px solid var(--line);
    border-radius: 7px;
    background: var(--bg-soft);
    font-family: var(--mono);
    font-size: 9.5px;
    letter-spacing: 0.03em;
    color: var(--faint);
  }
  .legend-title { text-transform: uppercase; letter-spacing: 0.1em; color: var(--faint); }
  .legend-item { display: inline-flex; align-items: center; gap: 0.35em; }
  .legend .dot { width: 5px; height: 5px; background: currentColor; }
  .legend-sep { width: 1px; height: 12px; background: var(--line); }
  .dot.u3 { color: var(--risk); }
  .dot.u2 { color: var(--sig); }
  .dot.u1 { color: var(--faint); }

  .layer-block { margin-bottom: 34px; }
  .layer-head {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.9rem;
    align-items: start;
    margin-bottom: 12px;
  }
  .layer-index {
    font-family: var(--mono);
    font-size: 10px;
    letter-spacing: 0.08em;
    padding-top: 3px;
  }
  .layer-head h2 {
    font-size: 17px;
    font-weight: 600;
    letter-spacing: -0.02em;
    margin: 0 0 2px;
  }
  .layer-head p {
    margin: 0;
    font-size: 12px;
    color: var(--faint);
    line-height: 1.45;
    max-width: 70ch;
  }
  .layer-count {
    font-family: var(--mono);
    font-size: 10px;
    color: var(--faint);
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 1px 5px;
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(248px, 1fr));
    gap: 9px;
  }
  .dcard {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0;
    text-align: left;
    padding: 13px 14px 12px;
    border: 1px solid var(--line);
    border-radius: 9px;
    background: var(--panel);
    color: inherit;
    text-decoration: none;
    transition: border-color 0.2s, background 0.2s, transform 0.25s var(--ease);
    min-height: 132px;
  }
  .dcard:hover {
    border-color: var(--line-strong);
    text-decoration: none;
    background: var(--panel-2);
    transform: translateY(-2px);
  }
  .dcard-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-bottom: 7px;
  }
  .glyph {
    width: 20px;
    height: 20px;
    display: block;
  }
  .glyph :global(svg) { width: 100%; height: 100%; }
  .glyph.big { width: 27px; height: 27px; color: var(--kem); }
  .st { font-size: 9.5px; }
  .dcard-name {
    display: block;
    font-size: 13.5px;
    font-weight: 550;
    letter-spacing: -0.01em;
    color: var(--text);
    line-height: 1.3;
  }
  .dcard-short {
    display: block;
    font-size: 11.5px;
    color: var(--muted);
    line-height: 1.45;
    margin-top: 3px;
    flex: 1;
  }
  .dcard-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    width: 100%;
    margin-top: 9px;
    padding-top: 8px;
    border-top: 1px solid color-mix(in oklab, var(--line) 65%, transparent);
    font-family: var(--mono);
    font-size: 8.5px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .urg { display: inline-flex; align-items: center; gap: 0.3em; }
  .urg::before { content: ""; width: 4px; height: 4px; border-radius: 50%; background: currentColor; }
  .u3 { color: var(--risk); }
  .u2 { color: var(--sig); }
  .u1 { color: var(--faint); }
  .exposure { color: var(--faint); text-align: right; }

  .empty { padding: 3rem 0; text-align: center; color: var(--muted); }
  .empty p { margin-bottom: 1rem; }

  .drawer-backdrop {
    position: fixed;
    inset: 0;
    z-index: 150;
    background: color-mix(in oklab, #020407 66%, transparent);
    backdrop-filter: blur(4px);
    display: flex;
    justify-content: flex-end;
  }
  .drawer {
    width: min(620px, 100%);
    height: 100%;
    overflow-y: auto;
    background: var(--panel);
    border-left: 1px solid var(--line-strong);
    box-shadow: -30px 0 80px -30px #000;
    animation: slide 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes slide {
    from { transform: translateX(30px); opacity: 0; }
    to { transform: none; opacity: 1; }
  }
  .drawer-head {
    position: sticky;
    top: 0;
    z-index: 3;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 1rem;
    padding: 20px 24px 16px;
    background: color-mix(in oklab, var(--panel) 92%, transparent);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--line);
  }
  .drawer-title { display: flex; gap: 0.8rem; align-items: center; }
  .drawer-kicker {
    margin: 0 0 2px;
    font-family: var(--mono);
    font-size: 9px;
    letter-spacing: 0.11em;
    text-transform: uppercase;
    color: var(--faint);
  }
  .drawer-title h2 {
    margin: 0;
    font-family: var(--serif);
    font-size: 25px;
    font-weight: 400;
    letter-spacing: -0.02em;
  }
  .drawer-close {
    width: 30px;
    height: 30px;
    flex: none;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: transparent;
    color: var(--muted);
    font-size: 19px;
    line-height: 1;
    display: grid;
    place-items: center;
  }
  .drawer-close:hover { color: var(--text); border-color: var(--line-strong); }
  .drawer-body { padding: 20px 24px 40px; }
  .drawer-status { display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: baseline; margin-bottom: 16px; }
  .drawer-status-note { font-size: 11.5px; color: var(--muted); line-height: 1.45; flex: 1; min-width: 200px; }
  .meta-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1px;
    background: var(--line);
    border: 1px solid var(--line);
    border-radius: 8px;
    overflow: hidden;
    margin-bottom: 18px;
  }
  .meta-grid > div { background: var(--bg-soft); padding: 10px 11px; }
  .meta-grid span {
    display: block;
    font-family: var(--mono);
    font-size: 8.5px;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--faint);
    margin-bottom: 3px;
  }
  .meta-grid strong { font-size: 11.5px; font-weight: 500; color: var(--text-soft); line-height: 1.35; display: block; }
  .drawer-headline {
    font-family: var(--serif);
    font-size: 19px;
    line-height: 1.35;
    color: var(--text);
    margin: 0 0 22px;
    padding-left: 14px;
    border-left: 2px solid var(--sig);
  }
  .drawer-section { margin-bottom: 22px; }
  .drawer-section h3 {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    font-family: var(--mono);
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--faint);
    margin: 0 0 7px;
  }
  .drawer-section h3 span { color: var(--kem); font-size: 8.5px; }
  .drawer-section p { margin: 0 0 8px; font-size: 13px; line-height: 1.62; color: var(--text-soft); }
  .steps { margin: 0; padding-left: 1.1rem; }
  .steps li { font-size: 12.5px; line-height: 1.55; color: var(--text-soft); margin-bottom: 5px; }
  .steps li::marker { color: var(--faint); font-family: var(--mono); font-size: 10px; }
  .verify-cap { color: var(--muted) !important; font-size: 11.5px !important; }
  .drawer-section pre {
    background: #070b11;
    font-size: 11px;
    padding: 0.85rem 0.95rem;
    white-space: pre-wrap;
    word-break: break-word;
  }
  [data-theme="light"] .drawer-section pre { background: #111923; }
  .drawer-lists {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
    margin-bottom: 20px;
  }
  .mini-head {
    font-family: var(--mono);
    font-size: 8.5px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--faint);
    margin: 0 0 6px;
  }
  .pill-row a.tag { text-decoration: none; }
  .pill-row a.tag:hover { border-color: var(--line-strong); color: var(--text); }
  .related { display: flex; flex-wrap: wrap; gap: 6px; }
  .related button {
    border: 0;
    background: transparent;
    padding: 0;
    color: var(--link);
    font-size: 12px;
  }
  .related button:hover { text-decoration: underline; text-underline-offset: 3px; }
  .full-link {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 14px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--panel-2);
    color: var(--text);
    font-family: var(--mono);
    font-size: 11.5px;
    text-decoration: none;
    margin-top: 8px;
  }
  .full-link:hover { text-decoration: none; border-color: var(--line-strong); background: var(--panel-3); }
  @media (max-width: 700px) {
    .cards { grid-template-columns: 1fr 1fr; }
    .legend { display: none; }
    .drawer-body { padding: 16px 18px 32px; }
    .drawer-head { padding: 16px 18px 12px; }
    .drawer-title h2 { font-size: 21px; }
    .meta-grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 480px) {
    .cards { grid-template-columns: 1fr; }
  }
</style>
