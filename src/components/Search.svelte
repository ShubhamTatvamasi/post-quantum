<script lang="ts">
  import { tick } from "svelte";
  import type { SearchItem } from "@/lib/searchIndex";
  import { url } from "@/lib/site";
  import { isolateBackground, trapFocus } from "@/lib/dialog";

  type SearchModule = typeof import("@/lib/searchIndex");

  let open = $state(false);
  let query = $state("");
  let active = $state(0);
  let searchModule = $state<SearchModule | null>(null);
  let loading = $state(false);
  let loadFailed = $state(false);
  let inputEl = $state<HTMLInputElement | null>(null);
  let dialogEl = $state<HTMLElement | null>(null);
  let returnFocus: HTMLElement | null = null;

  const resultSet = $derived(
    searchModule ? searchModule.search(query) : { items: [], total: 0 },
  );
  const results = $derived(resultSet.items);
  const total = $derived(resultSet.total);

  async function loadSearch() {
    if (searchModule || loading) return;
    loading = true;
    loadFailed = false;
    try {
      searchModule = await import("@/lib/searchIndex");
    } catch {
      loadFailed = true;
    } finally {
      loading = false;
    }
  }

  function show(trigger?: HTMLElement) {
    if (open || document.querySelector('[aria-modal="true"]')) return;
    const activeElement = document.activeElement;
    const activeIsUseful =
      activeElement instanceof HTMLElement &&
      activeElement !== document.body &&
      activeElement !== document.documentElement;
    returnFocus = trigger ?? (activeIsUseful ? activeElement : document.getElementById("main"));
    open = true;
    query = "";
    active = 0;
    void loadSearch();
  }

  function close(restoreFocus = true) {
    if (!open) return;
    const target = returnFocus;
    returnFocus = null;
    open = false;
    if (restoreFocus) {
      tick().then(() => {
        if (target?.isConnected) target.focus({ preventScroll: true });
      });
    }
  }

  function go(item: SearchItem | undefined) {
    if (!item) return;
    const destination = new URL(url(item.href), window.location.href);
    const sameDocument =
      destination.pathname === window.location.pathname &&
      destination.search === window.location.search;
    const sameLocation = destination.href === window.location.href;
    close(sameDocument);
    if (!sameLocation) window.location.href = destination.href;
    if (sameDocument && sameLocation) {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  }

  function chooseQuery(value: string) {
    query = value;
    active = 0;
    void tick().then(() => inputEl?.focus());
  }

  async function retryLoad() {
    await loadSearch();
    if (searchModule) inputEl?.focus();
  }

  function onKey(e: KeyboardEvent) {
    if (e.defaultPrevented || e.isComposing) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (open) close();
      else show();
      return;
    }
    if (e.key === "/" && !open && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
      e.preventDefault();
      show();
      return;
    }
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.target !== inputEl) {
      trapFocus(e, dialogEl);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      active = Math.min(active + 1, Math.max(results.length - 1, 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      active = Math.max(active - 1, 0);
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    } else {
      trapFocus(e, dialogEl);
    }
  }

  $effect(() => {
    const triggers = [...document.querySelectorAll("[data-open-search]")];
    if (!triggers.length) return;
    const handler = (event: Event) => {
      const trigger = event.currentTarget as HTMLElement;
      const details = trigger.closest("details");
      const focusTarget = details?.querySelector("summary") ?? trigger;
      document
        .querySelectorAll("details[open]")
        .forEach((item) => item.removeAttribute("open"));
      show(focusTarget);
    };
    triggers.forEach((trigger) => trigger.addEventListener("click", handler));
    return () =>
      triggers.forEach((trigger) => trigger.removeEventListener("click", handler));
  });

  $effect(() => {
    if (!open) return;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const restoreBackground = isolateBackground(dialogEl);
    tick().then(() => inputEl?.focus());
    return () => {
      restoreBackground();
      document.documentElement.style.overflow = previousOverflow;
    };
  });

  $effect(() => {
    if (!open || !results.length) return;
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
  <div class="backdrop" onclick={() => close()} role="presentation">
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      bind:this={dialogEl}
      class="dialog"
      role="dialog"
      aria-modal="true"
      aria-label="Search the atlas"
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
    >
      <div class="head">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7"></circle><path d="M16 16l5 5"></path>
        </svg>
        <input
          bind:this={inputEl}
          bind:value={query}
          type="search"
          enterkeyhint="search"
          oninput={() => (active = 0)}
          placeholder="Search domains, algorithms, terms…"
          aria-label="Search query"
          role="combobox"
          aria-expanded={query.trim() !== "" && results.length > 0}
          aria-autocomplete="list"
          aria-controls={query.trim() && results.length ? "search-results" : undefined}
          aria-activedescendant={query.trim() && results[active] ? `sr-${active}` : undefined}
          autocomplete="off"
          spellcheck="false"
        />
        <kbd aria-hidden="true">esc</kbd>
        <button type="button" class="close" aria-label="Close search" title="Close search" onclick={() => close()}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18"></path>
          </svg>
        </button>
      </div>

      <div class="results">
        {#if loadFailed}
          <div class="empty" role="alert">
            <p>Search could not be loaded.</p>
            <button type="button" class="retry" onclick={() => void retryLoad()}>Try again</button>
          </div>
        {:else if query.trim() === ""}
          <div class="hint">
            <p class="hint-title">Try a domain, a standard, or a question</p>
            <div class="chips">
              {#each ["SSH", "backups", "ML-KEM", "DNSSEC", "CNSA 2.0", "passkeys", "harvest now"] as chip}
                <button type="button" onclick={() => chooseQuery(chip)}>{chip}</button>
              {/each}
            </div>
            <div class="hint-keys">
              <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
              <span><kbd>↵</kbd> open</span>
              <span><kbd>⌘K</kbd> anywhere</span>
            </div>
          </div>
        {:else if loading && !searchModule}
          <div class="empty" role="status">
            <p>Loading the search index…</p>
          </div>
        {:else if results.length === 0}
          <div class="empty">
            <p>No matches for “{query}”.</p>
            <span>Try “TLS”, “migration”, “signature” or “2030”.</span>
          </div>
        {:else}
          <div id="search-results" role="listbox" aria-label="Search results">
            {#each results as item, i (item.href + item.title)}
              <button type="button"
                id={`sr-${i}`}
                class="result"
                class:active={i === active}
                role="option"
                aria-selected={i === active}
                tabindex="-1"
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
          </div>
        {/if}
      </div>

      <div class="foot">
        <span role="status" aria-live="polite">
          {query.trim()
            ? loadFailed
              ? "Search unavailable"
              : loading && !searchModule
                ? "Loading search…"
                : total > results.length
                  ? `Showing ${results.length} of ${total} results`
                  : `${results.length} result${results.length === 1 ? "" : "s"}`
            : "Start typing"}
        </span>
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
  input:focus-visible {
    outline: 2px solid var(--kem);
    outline-offset: 5px;
    border-radius: 2px;
  }
  .close {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    flex: none;
    margin-block: -4px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--faint);
  }
  .close:hover {
    background: var(--panel-2);
    color: var(--text);
  }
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
  .empty .retry {
    padding: 0.4rem 0.7rem;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel-2);
    color: var(--text);
    font-size: 12px;
  }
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
