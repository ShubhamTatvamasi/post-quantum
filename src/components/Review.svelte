<script lang="ts">
  import { reviewCards } from "@/data/learn";
  import { tick } from "svelte";

  const tags = ["All", ...Array.from(new Set(reviewCards.map((c) => c.tag)))];
  let tag = $state("All");
  let order = $state<number[]>(reviewCards.map((_, i) => i));
  let pos = $state(0);
  let revealed = $state(false);
  let known = $state(0);
  let again = $state(0);
  let cardEl = $state<HTMLButtonElement | null>(null);
  let summaryEl = $state<HTMLHeadingElement | null>(null);

  const current = $derived(order[pos] !== undefined ? reviewCards[order[pos]] : null);
  const progress = $derived(order.length ? (pos / order.length) * 100 : 0);
  const done = $derived(pos >= order.length);

  function setTag(t: string) {
    tag = t;
    const idx = reviewCards
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => t === "All" || c.tag === t)
      .map(({ i }) => i);
    order = idx;
    pos = 0;
    revealed = false;
    known = 0;
    again = 0;
  }

  function reveal() {
    if (!revealed && current) revealed = true;
  }

  function next(wasKnown: boolean) {
    if (!current || !revealed) return;
    if (wasKnown) known += 1;
    else again += 1;
    pos += 1;
    revealed = false;
    tick().then(() => {
      if (done) summaryEl?.focus();
      else cardEl?.focus();
    });
  }

  function restart() {
    pos = 0;
    revealed = false;
    known = 0;
    again = 0;
    order = [...order];
    tick().then(() => cardEl?.focus());
  }

  function shuffle() {
    const a = [...order];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    order = a;
    pos = 0;
    revealed = false;
    known = 0;
    again = 0;
    tick().then(() => cardEl?.focus());
  }

  function onKey(e: KeyboardEvent) {
    if (e.defaultPrevented || !current || document.querySelector('[aria-modal="true"]')) return;
    const target = e.target;
    if (target === cardEl && e.key === "Enter" && revealed) {
      e.preventDefault();
      next(true);
      return;
    }
    if (
      target instanceof Element &&
      target.closest(
        'input, textarea, select, button, a, summary, [role=button], [role=link], [contenteditable]:not([contenteditable="false"])',
      )
    ) {
      return;
    }
    if (e.key === " " && !revealed) {
      e.preventDefault();
      reveal();
    } else if (e.key === "Enter" && revealed) {
      e.preventDefault();
      next(true);
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="review">
  <div class="bar">
    <div class="tags" role="group" aria-label="Filter review cards">
      {#each tags as t}
        <button type="button" aria-pressed={tag === t} class:on={tag === t} onclick={() => setTag(t)}>{t}</button>
      {/each}
    </div>
    <div class="stats">
      <span class="stat known">{known} known</span>
      <span class="stat again">{again} again</span>
      <button type="button" class="shuffle" onclick={shuffle}>shuffle</button>
    </div>
  </div>

  <div class="progress"><span style={`width:${progress}%`}></span></div>

  {#if done}
    <div class="summary">
      <p class="s-kicker">Session complete</p>
      <h2 bind:this={summaryEl} tabindex="-1">{known} of {order.length} recalled</h2>
      <p>
        {#if known === order.length}
          Clean sweep. Come back in a week and see what stuck.
        {:else}
          The cards you marked “again” are the ones to reread. The atlas page behind each
          card has the longer explanation.
        {/if}
      </p>
      <div class="s-actions">
        <button type="button" class="btn btn-kem" onclick={restart}>Run it again</button>
        <button type="button" class="btn btn-ghost" onclick={shuffle}>Shuffle</button>
      </div>
    </div>
  {:else if current}
    <div class="card" class:revealed>
      <button
        type="button"
        class="card-reveal"
        bind:this={cardEl}
        aria-expanded={revealed}
        aria-controls="review-answer"
        onclick={reveal}
      >
        <span class="card-top">
          <span class="card-tag">{current.tag}</span>
          <span class="card-count">{pos + 1} / {order.length}</span>
        </span>
        <span class="question">{current.q}</span>
        {#if !revealed}
          <span class="answer">
            <span class="hint">Click, or press space, to reveal.</span>
          </span>
        {/if}
      </button>
      <div id="review-answer" class:answer={revealed} aria-live="polite" aria-atomic="true">
        {#if revealed}
          <p>{current.a}</p>
        {/if}
      </div>
    </div>

    <div class="actions">
      <button type="button" class="act again" disabled={!revealed} onclick={() => next(false)}>
        <span class="a-k">Again</span>
        <span class="a-sub">didn't recall</span>
      </button>
      <button type="button" class="act got" disabled={!revealed} onclick={() => next(true)}>
        <span class="a-k">Got it</span>
        <span class="a-sub">recalled</span>
      </button>
    </div>
    <p class="kbd-hint"><kbd>space</kbd> reveal · <kbd>enter</kbd> got it</p>
  {/if}
</div>

<style>
  .bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin-bottom: 14px; }
  .tags { display: flex; flex-wrap: wrap; gap: 4px; }
  .tags button {
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    font-family: var(--mono);
    font-size: 9.5px;
    padding: 0.28rem 0.55rem;
    border-radius: 5px;
  }
  .tags button:hover { color: var(--text); background: var(--panel-2); }
  .tags button.on { color: var(--text); background: var(--panel-2); border-color: var(--line-strong); }
  .stats { display: flex; align-items: center; gap: 10px; font-family: var(--mono); font-size: 9px; }
  .stat { padding: 2px 6px; border-radius: 4px; border: 1px solid var(--line); }
  .known { color: var(--sym); }
  .again { color: var(--sig); }
  .shuffle { border: 0; background: transparent; color: var(--faint); font-family: var(--mono); font-size: 9px; }
  .shuffle:hover { color: var(--text); }
  .progress { height: 2px; background: var(--panel-3); border-radius: 2px; overflow: hidden; margin-bottom: 20px; }
  .progress span { display: block; height: 100%; background: linear-gradient(90deg, var(--kem), var(--sig)); transition: width 0.3s var(--ease); }
  .card {
    min-height: 330px;
    display: flex;
    flex-direction: column;
    padding: clamp(20px, 3vw, 34px);
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--panel);
    transition: border-color 0.2s;
  }
  .card:hover { border-color: var(--line-strong); }
  .card:has(.card-reveal:focus-visible) { outline: 2px solid var(--kem); outline-offset: 3px; }
  .card.revealed { border-color: color-mix(in oklab, var(--kem) 30%, var(--line)); }
  .card-reveal {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .card-reveal:focus-visible { outline: none; }
  .card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 26px; }
  .card-tag { font-family: var(--mono); font-size: 8.5px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--kem); }
  .card-count { font-family: var(--mono); font-size: 9px; color: var(--faint); }
  .question {
    font-family: var(--serif);
    font-size: clamp(22px, 3vw, 31px);
    line-height: 1.28;
    letter-spacing: -0.02em;
    color: var(--text);
    margin: 0 0 22px;
    max-width: 40ch;
  }
  .answer {
    margin-top: auto;
    padding-top: 18px;
    border-top: 1px solid var(--line);
  }
  .answer p { margin: 0; font-size: 13.5px; line-height: 1.7; color: var(--text-soft); max-width: 68ch; }
  .answer .hint { display: block; line-height: 1.7; color: var(--faint); font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.04em; }
  .actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
  .act {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 15px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--panel);
    color: var(--text-soft);
  }
  .act:disabled { opacity: 0.4; cursor: default; }
  .act.again:not(:disabled):hover { border-color: color-mix(in oklab, var(--sig) 45%, transparent); background: var(--sig-dim); }
  .act.got:not(:disabled):hover { border-color: color-mix(in oklab, var(--sym) 45%, transparent); background: var(--sym-dim); }
  .a-k { font-family: var(--mono); font-size: 11px; }
  .a-sub { font-size: 9px; color: var(--faint); }
  .kbd-hint { text-align: center; margin: 12px 0 0; font-family: var(--mono); font-size: 8.5px; color: var(--faint); }
  kbd { padding: 1px 4px; border: 1px solid var(--line); border-radius: 3px; background: var(--panel-2); }
  .summary { padding: 40px 24px; text-align: center; border: 1px solid var(--line); border-radius: 14px; background: var(--panel); }
  .s-kicker { font-family: var(--mono); font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--sym); margin: 0 0 8px; }
  .summary h2 { font-family: var(--serif); font-size: clamp(26px, 4vw, 40px); font-weight: 400; margin: 0 0 10px; }
  .summary p { margin: 0 auto 20px; font-size: 12.5px; line-height: 1.6; color: var(--muted); max-width: 50ch; }
  .s-actions { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; }
  @media (max-width: 560px) {
    .actions { grid-template-columns: 1fr; }
    .card { min-height: 280px; }
  }
</style>
