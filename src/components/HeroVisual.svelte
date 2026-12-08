<script lang="ts">
  import { icons } from "@/lib/icons";
  import { currentYear } from "@/lib/site";

  const minYear = currentYear;
  const maxYear = 2040;
  let year = $state(minYear);
  const qday = 2034;
  const broken = $derived(year >= qday);
  const progress = $derived((year - minYear) / (maxYear - minYear));
  const archive = $derived(Math.round(120 + progress * 1180));

  function advance() {
    year = qday;
  }
</script>

<div class="hero-viz" role="group" aria-label="Interactive harvest-now-decrypt-later comparison">
  <div class="viz-head">
    <div>
      <p class="viz-kicker"><span class="pulse"></span> Interactive · the record-now problem</p>
      <p class="viz-question">Advance the clock. Watch what the archive can read.</p>
    </div>
    <div class="clock">
      <span class="clock-year">{year}</span>
      <span class="clock-label">{year === qday ? "Q-day" : broken ? "after Q-day" : "before Q-day"}</span>
    </div>
  </div>

  <div class="slider-wrap">
    <input
      type="range"
      min={minYear}
      max={maxYear}
      step="1"
      bind:value={year}
      aria-label="Year"
      aria-valuetext={`${year}: ${broken ? "at or after Q-day; classical recordings are readable, hybrid recordings remain sealed" : "before Q-day; both recordings remain sealed"}`}
    />
    <span class="qmark" style={`left: ${((qday - minYear) / (maxYear - minYear)) * 100}%`}>
      <span>Q-day · {qday}</span>
    </span>
    <div class="slider-ends">
      <span>{minYear}</span>
      <button type="button" onclick={advance} class="advance">jump to Q-day →</button>
      <span>{maxYear}</span>
    </div>
  </div>

  <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">
    In {year}, {broken
      ? "the classical X25519 archive is readable. The hybrid archive remains protected under the ML-KEM and combiner assumptions."
      : "both archives remain sealed. Recorded classical sessions will become vulnerable if a cryptographically relevant quantum computer arrives."}
  </p>

  <div class="lanes">
    <article class="lane" class:broken>
      <header>
        <div>
          <p class="lane-tag">Today's default</p>
          <h3>X25519 + AES-256-GCM</h3>
        </div>
        <span class="state" class:state-bad={broken} class:state-warn={!broken}>
          {broken ? "broken" : "recorded"}
        </span>
      </header>

      <div class="wire" aria-hidden="true">
        <span class="node">C</span>
        <span class="track"></span>
        {#each [0, 1, 2, 3] as i}
          <span class="packet" style={`animation-delay: ${i * 0.55}s`}></span>
        {/each}
        <span class="eve">adversary</span>
        <span class="node">S</span>
      </div>

      <div class="vault">
        <div class="vault-icon">
          {@html `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true" focusable="false">${icons[broken ? "unlock" : "lock"]}</svg>`}
        </div>
        <div class="vault-body">
          <div class="vault-row">
            <span class="vault-label">Adversary archive</span>
            <span class="vault-size">{archive} GB</span>
          </div>
          <div class="bar"><span style={`width:${Math.max(12, progress * 100)}%`}></span></div>
          <p class="vault-note">
            {#if broken}
              <strong>Readable.</strong> Recorded X25519 sessions can now be decrypted retroactively.
            {:else}
              Sealed — for now. The maths has an expiry date.
            {/if}
          </p>
        </div>
      </div>
    </article>

    <article class="lane lane-hybrid" class:broken>
      <header>
        <div>
          <p class="lane-tag">The migration</p>
          <h3>X25519 + ML-KEM-768 + AES-256-GCM</h3>
        </div>
        <span class="state" class:state-good={broken} class:state-warn={!broken}>
          {broken ? "still sealed" : "recorded"}
        </span>
      </header>

      <div class="wire" aria-hidden="true">
        <span class="node">C</span>
        <span class="track track-pq"></span>
        {#each [0, 1, 2, 3] as i}
          <span class="packet packet-pq" style={`animation-delay: ${i * 0.55}s`}></span>
        {/each}
        <span class="eve">adversary</span>
        <span class="node">S</span>
      </div>

      <div class="vault">
        <div class="vault-icon">
          {@html `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true" focusable="false">${icons.lock}</svg>`}
        </div>
        <div class="vault-body">
          <div class="vault-row">
            <span class="vault-label">Adversary archive</span>
            <span class="vault-size">{archive} GB</span>
          </div>
          <div class="bar"><span class="bar-pq" style={`width:${Math.max(12, progress * 100)}%`}></span></div>
          <p class="vault-note">
            {#if broken}
              <strong>Still opaque.</strong> Under the ML-KEM and combiner assumptions, the recording does not reveal the session key.
            {:else}
              Sealed, with a second, independent lock.
            {/if}
          </p>
        </div>
      </div>
    </article>
  </div>

  <p class="viz-foot">
    The classical session is not insecure today. It is <em>being recorded</em> today.
    A hybrid session adds an independent secret that the recording does not reveal under
    the algorithm and combiner assumptions. Archive size is illustrative.
  </p>
</div>

<style>
  .hero-viz {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 16px;
    padding: clamp(16px, 2.4vw, 26px);
    box-shadow: var(--shadow);
  }
  .viz-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 1.5rem;
    margin-bottom: 1.1rem;
  }
  .viz-kicker {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0 0 0.3rem;
    font-family: var(--mono);
    font-size: 10px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--faint);
  }
  .pulse {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--kem);
    box-shadow: 0 0 0 4px var(--kem-dim);
    animation: breathe 2.4s ease-in-out infinite;
  }
  @keyframes breathe {
    50% { box-shadow: 0 0 0 7px transparent; }
  }
  .viz-question {
    margin: 0;
    font-size: 14.5px;
    color: var(--text-soft);
  }
  .clock {
    text-align: right;
    flex: none;
  }
  .clock-year {
    display: block;
    font-family: var(--mono);
    font-size: clamp(26px, 3vw, 36px);
    line-height: 1;
    letter-spacing: -0.04em;
    color: var(--text);
    font-variant-numeric: tabular-nums;
  }
  .clock-label {
    font-family: var(--mono);
    font-size: 9.5px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--sig);
  }
  .slider-wrap { position: relative; margin-bottom: 1.4rem; }
  input[type="range"] {
    width: 100%;
    height: 22px;
    margin: 0;
    appearance: none;
    background: transparent;
    cursor: pointer;
  }
  input[type="range"]::-webkit-slider-runnable-track {
    height: 2px;
    background: linear-gradient(90deg, var(--kem), var(--line-strong));
    border-radius: 2px;
  }
  input[type="range"]::-moz-range-track {
    height: 2px;
    background: var(--line-strong);
  }
  input[type="range"]::-webkit-slider-thumb {
    appearance: none;
    width: 12px;
    height: 12px;
    margin-top: -5px;
    border-radius: 50%;
    background: var(--text);
    border: 2px solid var(--bg);
    box-shadow: 0 0 0 1px var(--line-strong);
  }
  input[type="range"]::-moz-range-thumb {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--text);
    border: 2px solid var(--bg);
  }
  .qmark {
    position: absolute;
    top: -3px;
    transform: translateX(-50%);
    pointer-events: none;
  }
  .qmark::before {
    content: "";
    display: block;
    width: 1px;
    height: 26px;
    margin: 0 auto;
    background: var(--sig);
    opacity: 0.6;
  }
  .qmark span {
    position: absolute;
    top: -19px;
    left: 50%;
    transform: translateX(-50%);
    font-family: var(--mono);
    font-size: 9px;
    letter-spacing: 0.06em;
    color: var(--sig);
    white-space: nowrap;
  }
  .slider-ends {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 4px;
    font-family: var(--mono);
    font-size: 9.5px;
    color: var(--faint);
  }
  .advance {
    border: 0;
    background: transparent;
    color: var(--sig);
    font-family: var(--mono);
    font-size: 9.5px;
    letter-spacing: 0.04em;
    padding: 2px 4px;
  }
  .advance:hover { text-decoration: underline; text-underline-offset: 3px; }
  .lanes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .lane {
    border: 1px solid var(--line);
    border-radius: 11px;
    padding: 14px;
    background: var(--bg-soft);
    transition: border-color 0.4s, background 0.4s;
  }
  .lane.broken:not(.lane-hybrid) {
    border-color: color-mix(in oklab, var(--risk) 40%, transparent);
    background: color-mix(in oklab, var(--risk) 4%, var(--bg-soft));
  }
  .lane-hybrid.broken {
    border-color: color-mix(in oklab, var(--kem) 35%, transparent);
  }
  .lane header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.8rem;
    margin-bottom: 12px;
  }
  .lane-tag {
    margin: 0 0 2px;
    font-family: var(--mono);
    font-size: 9px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--faint);
  }
  .lane h3 {
    margin: 0;
    font-family: var(--mono);
    font-size: 12.5px;
    font-weight: 500;
    letter-spacing: -0.01em;
    color: var(--text-soft);
  }
  .state {
    flex: none;
    font-family: var(--mono);
    font-size: 9px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 2px 6px;
    border-radius: 4px;
    border: 1px solid var(--line);
  }
  .state-warn { color: var(--sig); border-color: color-mix(in oklab, var(--sig) 30%, transparent); }
  .state-bad { color: var(--risk); border-color: color-mix(in oklab, var(--risk) 35%, transparent); background: var(--risk-dim); }
  .state-good { color: var(--kem); border-color: color-mix(in oklab, var(--kem) 30%, transparent); background: var(--kem-dim); }
  .wire {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0;
    height: 34px;
    margin-bottom: 12px;
  }
  .node {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    flex: none;
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    font-family: var(--mono);
    font-size: 9.5px;
    color: var(--muted);
    background: var(--panel);
    z-index: 2;
  }
  .track {
    position: absolute;
    left: 24px;
    right: 24px;
    top: 50%;
    height: 1px;
    background: repeating-linear-gradient(90deg, var(--line-strong) 0 4px, transparent 4px 8px);
  }
  .lane.broken:not(.lane-hybrid) .track { background: repeating-linear-gradient(90deg, var(--risk) 0 4px, transparent 4px 8px); opacity: 0.5; }
  .track-pq { background: repeating-linear-gradient(90deg, color-mix(in oklab, var(--kem) 60%, transparent) 0 4px, transparent 4px 8px); }
  .packet {
    position: absolute;
    top: 50%;
    margin-top: -2.5px;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--sig);
    animation: flow 2.6s linear infinite;
  }
  .packet-pq { background: var(--kem); }
  .lane.broken:not(.lane-hybrid) .packet { background: var(--risk); }
  @keyframes flow {
    0% { left: 26px; opacity: 0; }
    12% { opacity: 1; }
    88% { opacity: 1; }
    100% { left: calc(100% - 30px); opacity: 0; }
  }
  .eve {
    position: absolute;
    left: 50%;
    top: -9px;
    transform: translateX(-50%);
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--faint);
    background: var(--bg-soft);
    padding: 0 3px;
  }
  .vault {
    display: flex;
    gap: 10px;
    padding-top: 11px;
    border-top: 1px dashed var(--line);
  }
  .vault-icon {
    width: 20px;
    height: 20px;
    flex: none;
    color: var(--muted);
    margin-top: 2px;
  }
  .lane.broken:not(.lane-hybrid) .vault-icon { color: var(--risk); }
  .lane-hybrid .vault-icon { color: var(--kem); }
  .vault-icon :global(svg) { width: 100%; height: 100%; }
  .vault-body { flex: 1; min-width: 0; }
  .vault-row {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    font-family: var(--mono);
    font-size: 9.5px;
    color: var(--faint);
    letter-spacing: 0.03em;
  }
  .vault-size { color: var(--text-soft); font-variant-numeric: tabular-nums; }
  .bar {
    height: 3px;
    margin: 6px 0 8px;
    background: var(--panel-3);
    border-radius: 3px;
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--sig);
    transition: width 0.5s var(--ease);
  }
  .bar-pq { background: var(--kem) !important; }
  .lane.broken:not(.lane-hybrid) .bar span { background: var(--risk); }
  .vault-note {
    margin: 0;
    font-size: 11.5px;
    line-height: 1.45;
    color: var(--muted);
  }
  .vault-note strong { color: var(--text); font-weight: 600; }
  .viz-foot {
    margin: 1rem 0 0;
    font-size: 11.5px;
    color: var(--faint);
    line-height: 1.5;
  }
  .viz-foot em { color: var(--text-soft); font-style: normal; }
  @media (max-width: 720px) {
    .lanes { grid-template-columns: 1fr; }
    .viz-head { gap: 1rem; }
    .viz-question { font-size: 13px; }
  }
</style>
