<script lang="ts">
  import { tick } from "svelte";
  import { search, type SearchItem } from "@/lib/searchIndex";
  import { url } from "@/lib/site";

  let open = $state(false);
  let query = $state("");
  let active = $state(0);
  let inputEl = $state<HTMLInputElement | null>(null);

  const results = $derived(search(query));

  function show() {
    open = true;
    query = "";
    active = 0;
  }

  function close() {
    open = false;
  }

  function go(item: SearchItem | undefined) {
    if (!item) return;
    window.location.href = url(item.href);
  }

  function onKey(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (open) close();
      else show();
      return;
    }
    if (e.key === "/" && !open) {
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable)
      )
        return;
      e.preventDefault();
      show();
      return;
    }
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      active = Math.min(active + 1, results.length - 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      active = Math.max(active - 1, 0);
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    }
  }

  $effect(() => {
    const triggers = [...document.querySelectorAll("[data-open-search]")];
    if (!triggers.length) return;
    const handler = () => {
      document
        .querySelectorAll("details[open]")
        .forEach((details) => details.removeAttribute("open"));
      show();
    };
    triggers.forEach((trigger) => trigger.addEventListener("click", handler));
    return () =>
      triggers.forEach((trigger) => trigger.removeEventListener("click", handler));
  });

  $effect(() => {
    if (open) {
      tick().then(() => inputEl?.focus());
      document.documentElement.style.overflow = "hidden";
    } else {
      document.documentElement.style.overflow = "";
    }
    return () => {
      document.documentElement.style.overflow = "";
    };
  });

  $effect(() => {
    if (!open) return;
    const el = document.getElementById(`sr-${active}`);
    el?.scrollIntoView({ block: "nearest" });
  });

  const kindLabel: Record<string, string> = {
    Domain: "Atlas",
    Algorithm: "Algorithm",
    Term: "Glossary",
    Page: "Page",
    Date: "Timeline",
  };
</script>

<svelte:window onkeydown={onKey} />

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="backdrop" onclick={close} role="presentation">
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="dialog"
      role="dialog"
      aria-modal="true"
      aria-label="Search the atlas"
      onclick={(e) => e.stopPropagation()}
    >
      <div class="head">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7"></circle><path d="M16 16l5 5"></path>
        </svg>
        <input
          bind:this={inputEl}
          bind:value={query}
          oninput={() => (active = 0)}
          placeholder="Search domains, algorithms, terms…"
          aria-label="Search query"
          autocomplete="off"
          spellcheck="false"
        />
        <kbd>esc</kbd>
      </div>

      <div class="results">
        {#if query.trim() === ""}
          <div class="hint">
            <p class="hint-title">Try a domain, a standard, or a question</p>
            <div class="chips">
              {#each ["SSH", "backups", "ML-KEM", "DNSSEC", "CNSA 2.0", "passkeys", "harvest now"] as chip}
                <button onclick={() => { query = chip; active = 0; }}>{chip}</button>
              {/each}
            </div>
            <div class="hint-keys">
              <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
              <span><kbd>↵</kbd> open</span>
              <span><kbd>⌘K</kbd> anywhere</span>
            </div>
          </div>
        {:else if results.length === 0}
          <div class="empty">
            <p>No matches for “{query}”.</p>
            <span>Try “TLS”, “migration”, “signature” or “2030”.</span>
          </div>
        {:else}
          {#each results as item, i (item.href + item.title)}
            <button
              id={`sr-${i}`}
              class="result"
              class:active={i === active}
              onclick={() => go(item)}
              onmouseenter={() => (active = i)}
            >
              <span class="kind">{kindLabel[item.kind] ?? item.kind}</span>
              <span class="body">
                <span class="title">{item.title}</span>
                <span class="text">{item.text.replace(/<[^>]*>/g, "").slice(0, 110)}…</span>
              </span>
              {#if item.tag}<span class="tag">{item.tag}</span>{/if}
            </button>
          {/each}
        {/if}
      </div>

      <div class="foot">
        <span>{query.trim() ? `${results.length} result${results.length === 1 ? "" : "s"}` : "Start typing"}</span>
        <span class="mono">Post-Quantum Atlas</span>
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 200;
    background: color-mix(in oklab, #020407 72%, transparent);
    backdrop-filter: blur(8px);
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: 10vh 16px 16px;
    animation: fade 0.16s ease;
  }
  @keyframes fade {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  .dialog {
    width: min(660px, 100%);
    max-height: 74vh;
    display: flex;
    flex-direction: column;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    border-radius: 14px;
    box-shadow: 0 40px 120px -40px #000;
    overflow: hidden;
    animation: lift 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes lift {
    from { transform: translateY(8px) scale(0.99); opacity: 0; }
    to { transform: none; opacity: 1; }
  }
  .head {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.9rem 1rem;
    border-bottom: 1px solid var(--line);
    color: var(--faint);
    flex: none;
  }
  input {
    flex: 1;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--text);
    font-size: 15px;
    font-family: var(--sans);
  }
  input::placeholder { color: var(--faint); }
  kbd {
    font-family: var(--mono);
    font-size: 10px;
    padding: 2px 5px;
    border: 1px solid var(--line);
    border-radius: 4px;
    color: var(--faint);
    background: var(--panel-2);
  }
  .results {
    overflow-y: auto;
    padding: 6px;
    flex: 1;
  }
  .result {
    display: grid;
    grid-template-columns: 64px 1fr auto;
    align-items: start;
    gap: 0.8rem;
    width: 100%;
    padding: 0.65rem 0.7rem;
    border: 0;
    border-radius: 8px;
    background: transparent;
    text-align: left;
    color: var(--text-soft);
  }
  .result.active {
    background: var(--panel-2);
    color: var(--text);
  }
  .kind {
    font-family: var(--mono);
    font-size: 9.5px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--faint);
    padding-top: 3px;
  }
  .result.active .kind { color: var(--kem); }
  .body { min-width: 0; display: block; }
  .title {
    display: block;
    font-size: 13.5px;
    color: var(--text);
    line-height: 1.35;
  }
  .text {
    display: block;
    font-size: 11.5px;
    color: var(--faint);
    line-height: 1.45;
    margin-top: 2px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tag {
    font-family: var(--mono);
    font-size: 9px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--faint);
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 1px 4px;
    margin-top: 2px;
    white-space: nowrap;
  }
  .hint { padding: 1.2rem 1rem 1.4rem; }
  .hint-title {
    font-family: var(--mono);
    font-size: 10px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--faint);
    margin: 0 0 0.7rem;
  }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chips button {
    padding: 0.3rem 0.6rem;
    border: 1px solid var(--line);
    border-radius: 20px;
    background: var(--panel-2);
    color: var(--text-soft);
    font-size: 12px;
    font-family: var(--mono);
  }
  .chips button:hover { border-color: var(--line-strong); color: var(--text); }
  .hint-keys {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
    margin-top: 1.4rem;
    font-size: 10.5px;
    color: var(--faint);
    font-family: var(--mono);
  }
  .hint-keys span { display: inline-flex; align-items: center; gap: 4px; }
  .empty { padding: 2rem 1rem; text-align: center; color: var(--muted); }
  .empty p { margin: 0 0 0.3rem; font-size: 14px; }
  .empty span { font-size: 12px; color: var(--faint); }
  .foot {
    display: flex;
    justify-content: space-between;
    padding: 0.55rem 1rem;
    border-top: 1px solid var(--line);
    font-size: 10px;
    color: var(--faint);
    flex: none;
  }
  .mono { font-family: var(--mono); }
</style>
