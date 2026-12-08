<script lang="ts">
  import { glossary, glossaryGroups } from "@/data/glossary";
  import { slugify } from "@/lib/slug";
  import { onMount, tick } from "svelte";

  let query = $state("");
  let group = $state<string>("All");

  const filtered = $derived(
    glossary.filter((t) => {
      const q = query.trim().toLowerCase();
      const matches =
        !q ||
        t.term.toLowerCase().includes(q) ||
        t.short.toLowerCase().includes(q) ||
        t.body.toLowerCase().includes(q);
      return matches && (group === "All" || t.group === group);
    }),
  );

  async function syncHash() {
    const id = location.hash.slice(1);
    const term = glossary.find((item) => slugify(item.term) === id);
    if (!term) return;
    if (!filtered.includes(term)) {
      query = "";
      group = "All";
    }
    await tick();
    const element = document.getElementById(id);
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: "start" });
  }

  onMount(() => {
    void syncHash();
  });
</script>

<svelte:window onhashchange={syncHash} />

<div class="glossary">
  <div class="controls">
    <div class="search">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M16 16l5 5"></path></svg>
      <input type="search" bind:value={query} placeholder="Search terms…" aria-label="Search glossary" spellcheck="false" />
      {#if query}<button type="button" onclick={() => (query = "")} aria-label="Clear">×</button>{/if}
    </div>
    <span class="count" role="status" aria-live="polite">{filtered.length} terms</span>
  </div>

  <div class="groups" role="group" aria-label="Filter by group">
    <button type="button" aria-pressed={group === "All"} class:on={group === "All"} onclick={() => (group = "All")}>All</button>
    {#each glossaryGroups as g}
      <button type="button" aria-pressed={group === g} class:on={group === g} onclick={() => (group = g)}>{g}</button>
    {/each}
  </div>

  {#if filtered.length === 0}
    <p class="empty">No term matches “{query}”. Try “hybrid”, “KEM” or “root”.</p>
  {:else}
    <div class="terms">
      {#each filtered as t}
        <article class="term" id={slugify(t.term)} aria-labelledby={`${slugify(t.term)}-title`} tabindex="-1">
          <div class="term-head">
            <h3 id={`${slugify(t.term)}-title`}>{t.term}</h3>
            <span class="g">{t.group}</span>
          </div>
          <p class="short">{t.short}</p>
          <p class="body">{t.body}</p>
        </article>
      {/each}
    </div>
  {/if}
</div>

<style>
  .controls { display: flex; align-items: center; gap: 14px; margin-bottom: 12px; }
  .search {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 0.6rem;
    height: 40px;
    padding: 0 12px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--panel);
    color: var(--faint);
  }
  .search:focus-within { border-color: var(--line-strong); }
  .search:has(input:focus-visible) { outline: 2px solid var(--kem); outline-offset: 2px; }
  .search input {
    flex: 1;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--text);
    font-size: 13.5px;
    min-width: 0;
  }
  .search button { border: 0; background: transparent; color: var(--faint); font-size: 16px; }
  .count { font-family: var(--mono); font-size: 10.5px; color: var(--faint); flex: none; }
  .groups { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 24px; }
  .groups button {
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    font-family: var(--mono);
    font-size: 10px;
    padding: 0.28rem 0.6rem;
    border-radius: 5px;
  }
  .groups button:hover { color: var(--text); background: var(--panel-2); }
  .groups button.on { color: var(--text); background: var(--panel-2); border-color: var(--line-strong); }
  .terms { columns: 2; column-gap: 14px; }
  .term {
    break-inside: avoid;
    margin-bottom: 14px;
    padding: 16px;
    border: 1px solid var(--line);
    border-radius: 9px;
    background: var(--panel);
    scroll-margin-top: 96px;
  }
  .term:target { border-color: var(--kem); }
  .term-head { display: flex; justify-content: space-between; align-items: baseline; gap: 0.7rem; }
  .term h3 { font-size: 14px; margin: 0; letter-spacing: -0.01em; }
  .g {
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--faint);
    flex: none;
  }
  .short { margin: 6px 0 6px; font-size: 12px; color: var(--text-soft); line-height: 1.5; font-weight: 500; }
  .body { margin: 0; font-size: 11.5px; color: var(--muted); line-height: 1.6; }
  .empty { padding: 2rem 0; color: var(--muted); font-size: 13px; }
  @media (max-width: 720px) {
    .terms { columns: 1; }
  }
</style>
