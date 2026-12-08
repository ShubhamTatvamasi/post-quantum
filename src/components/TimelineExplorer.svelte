<script lang="ts">
  import { timeline, timelineEventId, kindMeta, type EventKind } from "@/data/timeline";
  import { onMount, tick } from "svelte";
  import { currentYear } from "@/lib/site";

  let kind = $state<EventKind | "all">("all");

  const kinds: (EventKind | "all")[] = ["all", "standard", "deploy", "policy", "research"];
  const filtered = $derived(
    timeline.filter((e) => kind === "all" || e.kind === kind),
  );

  const minYear = 1990;
  const maxYear = 2040;
  const pct = (y: number) => ((y - minYear) / (maxYear - minYear)) * 100;
  const eventPct = (date: string, year: number) => {
    const [, monthText, dayText] = date.split("-");
    const month = monthText ? Number(monthText) : 6;
    const day = dayText ? Number(dayText) : 15;
    return pct(year + (month - 1 + (day - 1) / 31) / 12);
  };

  const decades = [1990, 2000, 2010, 2020, 2030, 2040];

  async function syncHash() {
    const id = location.hash.slice(1);
    const event = timeline.find((item) => timelineEventId(item) === id);
    if (!event) return;
    if (kind !== "all" && event.kind !== kind) kind = "all";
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

<div class="tlx">
  <div class="filters" role="group" aria-label="Filter timeline events">
    {#each kinds as k}
      <button type="button" aria-pressed={kind === k} class:on={kind === k} onclick={() => (kind = k)}>
        {#if k !== "all"}<span class="kdot" style={`background:${kindMeta[k].color}`}></span>{/if}
        {k === "all" ? "Everything" : kindMeta[k].label}
      </button>
    {/each}
    <span class="count" role="status" aria-live="polite">{filtered.length} events</span>
  </div>

  <div class="axis-wrap">
    <div class="axis">
      {#each decades as d}
        <span class="decade" style={`left:${pct(d)}%`}>{d}</span>
        <span class="year-tick" style={`left:${pct(d)}%`}></span>
      {/each}
      <span class="now" style={`left:${pct(currentYear)}%`}><span>now</span></span>
      {#each filtered as e}
        <span
          class="dot"
          style={`left:${eventPct(e.date, e.year)}%;background:${kindMeta[e.kind].color}`}
          aria-hidden="true"
        ></span>
      {/each}
    </div>
    <div class="axis-line"></div>
  </div>

  <div class="list">
    {#each filtered as e}
      <article id={timelineEventId(e)} class="event" aria-labelledby={`${timelineEventId(e)}-title`} tabindex="-1">
        <div class="when">
          <span class="year">{e.year}</span>
          {#if e.date.includes("-")}<span class="date">{e.date.slice(5)}</span>{/if}
        </div>
        <div class="marker" style={`--c:${kindMeta[e.kind].color}`}></div>
        <div class="body">
          <div class="event-top">
            <span class="kind" style={`color:${kindMeta[e.kind].color}`}>{kindMeta[e.kind].label}</span>
            {#if e.tag}<span class="tag">{e.tag}</span>{/if}
          </div>
          <h3 id={`${timelineEventId(e)}-title`}>{e.title}</h3>
          <p>{e.body}</p>
          {#if e.sources.length}
            <div class="sources">
              <span>Sources</span>
              {#each e.sources as source}
                <a href={source.href}>{source.label}<span aria-hidden="true"> ↗</span></a>
              {/each}
            </div>
          {/if}
        </div>
      </article>
    {/each}
  </div>
</div>

<style>
  .tlx { width: 100%; }
  .filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
    margin-bottom: 18px;
  }
  .filters button {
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
  }
  .filters button:hover { color: var(--text); background: var(--panel-2); }
  .filters button.on { color: var(--text); background: var(--panel-2); border-color: var(--line-strong); }
  .kdot { width: 5px; height: 5px; border-radius: 50%; }
  .count { margin-left: auto; font-family: var(--mono); font-size: 9.5px; color: var(--faint); }
  .axis-wrap {
    position: relative;
    padding: 26px 0 24px;
    margin-bottom: 10px;
    border-bottom: 1px solid var(--line);
  }
  .axis { position: relative; height: 26px; }
  .axis-line {
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 1px;
    background: var(--line-strong);
    z-index: 0;
  }
  .decade {
    position: absolute;
    top: -18px;
    transform: translateX(-50%);
    font-family: var(--mono);
    font-size: 8.5px;
    color: var(--faint);
  }
  .year-tick {
    position: absolute;
    top: 50%;
    width: 1px;
    height: 7px;
    margin-top: -3px;
    background: var(--line-strong);
  }
  .now {
    position: absolute;
    top: 50%;
    bottom: 0;
    width: 1px;
    margin-top: -8px;
    height: 18px;
    background: var(--text-soft);
    z-index: 2;
  }
  .now span {
    position: absolute;
    bottom: -14px;
    left: 50%;
    transform: translateX(-50%);
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-soft);
  }
  .dot {
    position: absolute;
    top: 50%;
    width: 8px;
    height: 8px;
    margin: -4px 0 0 -4px;
    border-radius: 50%;
    border: 1.5px solid var(--bg);
    z-index: 3;
    pointer-events: none;
  }
  .list { display: flex; flex-direction: column; }
  .event {
    display: grid;
    grid-template-columns: 72px 20px 1fr;
    gap: 0;
    padding: 18px 0;
    border-bottom: 1px solid var(--line);
    border-radius: 6px;
    transition: background 0.4s;
    scroll-margin-top: 96px;
  }
  .event:last-child { border-bottom: 0; }
  .event.flash { background: color-mix(in oklab, var(--kem) 7%, transparent); }
  .when { text-align: right; padding-right: 14px; padding-top: 1px; }
  .year {
    display: block;
    font-family: var(--mono);
    font-size: 12px;
    color: var(--text-soft);
    font-variant-numeric: tabular-nums;
  }
  .date {
    display: block;
    font-family: var(--mono);
    font-size: 8.5px;
    color: var(--faint);
    margin-top: 1px;
  }
  .marker {
    position: relative;
    border-left: 1px solid var(--line);
  }
  .marker::before {
    content: "";
    position: absolute;
    left: -4px;
    top: 5px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--c);
    border: 2px solid var(--bg);
  }
  .body { padding-left: 16px; }
  .event-top { display: flex; align-items: center; gap: 0.6rem; margin-bottom: 4px; }
  .kind {
    font-family: var(--mono);
    font-size: 8.5px;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }
  .tag {
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--faint);
    border: 1px solid var(--line);
    border-radius: 3px;
    padding: 1px 4px;
  }
  .body h3 { margin: 0 0 4px; font-size: 14.5px; letter-spacing: -0.01em; }
  .body p { margin: 0; font-size: 12.5px; line-height: 1.6; color: var(--muted); max-width: 78ch; }
  .sources { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 12px; margin-top: 8px; font-family: var(--mono); font-size: 9px; }
  .sources > span { color: var(--faint); letter-spacing: 0.08em; text-transform: uppercase; }
  .sources a { color: var(--link); }
  @media (max-width: 620px) {
    .event { grid-template-columns: 46px 16px 1fr; }
    .when { padding-right: 8px; }
    .body { padding-left: 10px; }
    .axis-wrap { display: none; }
  }
</style>
