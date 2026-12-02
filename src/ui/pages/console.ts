import type { InterlockState, LeverId, LeverState, PresetId } from '../../lib/interlocking';
import {
  LEVER_IDS,
  applyOperation,
  attemptPull,
  attemptRelease,
  initialInterlockState,
} from '../../lib/interlocking';
import { evaluatePhysicalTopology } from '../../lib/topology-oracle';

const LEVER_LABELS: Record<LeverId, { name: string; role: string }> = {
  signal1: { name: 'Builder Agent', role: 'schema migration' },
  point2: { name: 'DB lock', role: 'shared resource' },
  fpl3: { name: 'Schema FPL', role: 'facing-point lock' },
  signal4: { name: 'Deployer Agent', role: 'deployment' },
  point5: { name: 'Deploy lock', role: 'shared resource' },
  fpl6: { name: 'Pipeline FPL', role: 'facing-point lock' },
  signal7: { name: 'Migrator Agent', role: 'data migration' },
  point8: { name: 'Migrate lock', role: 'shared resource' },
};

const RULE_TABLE: Array<{ lever: LeverId; safe: string; cursed: string }> = [
  { lever: 'signal1', safe: 'point2 PULL + fpl3 PULL + signal4 RELEASE', cursed: 'point2 PULL + fpl3 PULL' },
  { lever: 'signal4', safe: 'point5 PULL + fpl6 PULL + signal1 RELEASE', cursed: 'point5 PULL + fpl6 PULL' },
  { lever: 'signal7', safe: 'point8 PULL + fpl6 PULL', cursed: 'point8 PULL + fpl6 PULL' },
];

type ConsoleEvent = { time: string; message: string; kind: 'safe' | 'cursed' | 'neutral' };

const consoleStore = {
  state: initialInterlockState(),
  preset: 'STANDARD_SAFE' as PresetId,
  events: [] as ConsoleEvent[],
  pullCounts: Object.fromEntries(LEVER_IDS.map((l) => [l, 0])) as Record<LeverId, number>,
};

function now(): string {
  return new Date().toLocaleTimeString('en-GB', { hour12: false });
}

function pushEvent(message: string, kind: ConsoleEvent['kind'] = 'neutral'): void {
  consoleStore.events.unshift({ time: now(), message, kind });
  if (consoleStore.events.length > 12) consoleStore.events.pop();
}

function renderMiniFrame(state: InterlockState): string {
  return LEVER_IDS.map((lever) => {
    const pulled = state[lever] === 'PULL';
    const label = LEVER_LABELS[lever];
    return `
      <div class="mini-lever ${pulled ? 'pulled' : ''}" title="${label.name} (${lever})">
        <span class="mini-lever-dot"></span>
        <span class="mini-lever-name">${label.name}</span>
        <span class="mini-lever-state">${state[lever]}</span>
      </div>
    `;
  }).join('');
}

function renderHeatStrip(): string {
  const max = Math.max(1, ...Object.values(consoleStore.pullCounts));
  return LEVER_IDS.map((lever) => {
    const count = consoleStore.pullCounts[lever];
    const pct = Math.round((count / max) * 100);
    return `
      <div class="heat-row">
        <span class="heat-name">${LEVER_LABELS[lever].name}</span>
        <div class="heat-track"><div class="heat-fill" style="width:${pct}%"></div></div>
        <span class="heat-count">${count}</span>
      </div>
    `;
  }).join('');
}

function renderEventFeed(): string {
  if (consoleStore.events.length === 0) {
    return '<div class="log-empty">No console events yet. Try the preset buttons or the quick actions.</div>';
  }
  return consoleStore.events
    .map(
      (e) =>
        `<div class="log-entry ${e.kind === 'safe' ? 'allowed' : e.kind === 'cursed' ? 'blocked' : ''}"><span class="log-time">${e.time}</span><span>${e.message}</span></div>`
    )
    .join('');
}

function renderExplanation(): string {
  const s = consoleStore.state;
  const activeAgents = (['signal1', 'signal4', 'signal7'] as LeverId[])
    .filter((l) => s[l] === 'PULL')
    .map((l) => LEVER_LABELS[l].name);
  const locked = (['point2', 'fpl3', 'point5', 'fpl6', 'point8'] as LeverId[])
    .filter((l) => s[l] === 'PULL')
    .map((l) => LEVER_LABELS[l].name);
  const oracle = evaluatePhysicalTopology(s);
  const oracleText = oracle.p1Passed && oracle.p2Passed ? 'both correctness properties hold' : 'a correctness property is violated';
  return `
    <p>
      <strong>Active agents:</strong> ${activeAgents.length ? activeAgents.join(', ') : 'none'}.
    </p>
    <p>
      <strong>Locked resources:</strong> ${locked.length ? locked.join(', ') : 'none'}.
    </p>
    <p>
      <strong>Oracle:</strong> ${oracleText}.
    </p>
  `;
}

function renderRuleTable(): string {
  return `
    <table class="rule-table">
      <thead>
        <tr><th>Lever</th><th>STANDARD_SAFE</th><th>CURSED</th></tr>
      </thead>
      <tbody>
        ${RULE_TABLE.map(
          (r) =>
            `<tr><td class="rule-lever">${LEVER_LABELS[r.lever].name}</td><td class="rule-safe">${r.safe}</td><td class="rule-cursed">${r.cursed}</td></tr>`
        ).join('')}
      </tbody>
    </table>
  `;
}

export function renderConsole(): string {
  return `
    <main class="page">
      <header class="page-header">
        <h1>Qumcad Control Tower</h1>
        <p class="tagline">
          Victorian mechanical interlocking, resurrected as a mutual-exclusion control tower for high-concurrency AI agent pipelines.
        </p>
      </header>

      <section class="console-status" id="console-status">
        <div class="indicator" data-indicator="p1">
          <span class="dot"></span>
          <span class="indicator-label">Junction-throat block (P1)</span>
          <span class="indicator-value">Clear</span>
        </div>
        <div class="indicator" data-indicator="p2">
          <span class="dot"></span>
          <span class="indicator-label">Signal/point lock integrity (P2)</span>
          <span class="indicator-value">OK</span>
        </div>
        <div class="indicator" data-indicator="preset">
          <span class="dot"></span>
          <span class="indicator-label">Active preset</span>
          <span class="indicator-value">STANDARD_SAFE</span>
        </div>
      </section>

      <section class="console-controls">
        <div class="preset-bar">
          <span class="label">Operating preset:</span>
          <button class="btn active" data-console-preset="STANDARD_SAFE">STANDARD_SAFE</button>
          <button class="btn cursed" data-console-preset="CURSED_MISSING_CROSSOVER_LOCK">CURSED_MODE</button>
        </div>
        <div class="console-actions">
          <button class="btn" id="console-reset">Reset frame <kbd>R</kbd></button>
          <button class="btn" id="console-safe-run">Run safe sequence <kbd>S</kbd></button>
          <button class="btn" id="console-cursed-run">Run cursed sequence <kbd>C</kbd></button>
        </div>
      </section>
      <p class="kbd-hint">Keyboard shortcuts: <kbd>R</kbd> reset · <kbd>S</kbd> safe run · <kbd>C</kbd> cursed run</p>

      <section class="card console-mini-frame-card">
        <div class="console-card-head">
          <h2>Lever frame snapshot</h2>
          <a class="btn" href="#/frame">Open full frame &rarr;</a>
        </div>
        <div class="mini-frame" id="console-mini-frame"></div>
      </section>

      <div class="console-split">
        <div class="card">
          <h2>Live explanation</h2>
          <div id="console-explanation"></div>
        </div>
        <div class="card">
          <h2>Operation feed</h2>
          <div class="log" id="console-event-feed"></div>
        </div>
      </div>

      <section class="card console-heat-card">
        <h2>Lever contribution since load</h2>
        <div class="heat-strip" id="console-heat"></div>
      </section>

      <div class="card-row">
        <div class="card">
          <h2>Architecture</h2>
          <p>
            An 1856 railway signal box made conflicting routes physically impossible.
            Qumcad applies the same hard-wired discipline to AI agents contending for shared
            critical resources — such as schema migrations, lockfiles, and cloud infrastructure deployments.
          </p>
          <div class="arch-diagram">
            <div class="arch-node">Agent intents</div>
            <div class="arch-arrow">&rarr;</div>
            <div class="arch-node arch-node-green">Interlocking engine</div>
            <div class="arch-arrow">&rarr;</div>
            <div class="arch-node">Independent oracle</div>
            <div class="arch-arrow">&rarr;</div>
            <div class="arch-node arch-node-amber">fast-check PBT</div>
          </div>
        </div>
        <div class="card">
          <h2>Verification engine</h2>
          <p>
            An interlocking matrix actively blocks unsafe conflicting lever pulls.
            An independent oracle asserts P1 (no conflicting routes) and P2
            (signal/point lock integrity). A fast-check property suite automatically detects and minimizes race conditions.
          </p>
          <div class="metric-grid">
            <div class="metric"><div class="metric-value">2,000</div><div class="metric-label">safe runs</div></div>
            <div class="metric"><div class="metric-value metric-amber">850</div><div class="metric-label">cursed runs</div></div>
            <div class="metric"><div class="metric-value metric-amber">6</div><div class="metric-label">step minimal counterexample</div></div>
          </div>
        </div>
      </div>

      <section class="card console-rule-card">
        <h2>Preset comparison</h2>
        <p>The CURSED preset removes exactly one protection: the crossover lock between Builder and Deployer.</p>
        ${renderRuleTable()}
      </section>

      <section class="console-stats">
        <div class="console-stat"><div class="console-stat-value">8</div><div class="console-stat-label">interlocked levers</div></div>
        <div class="console-stat"><div class="console-stat-value">2</div><div class="console-stat-label">presets (safe / cursed)</div></div>
        <div class="console-stat"><div class="console-stat-value">P1 · P2</div><div class="console-stat-label">correctness properties</div></div>
        <div class="console-stat"><div class="console-stat-value">54</div><div class="console-stat-label">unit + property tests</div></div>
      </section>

      <div class="console-cta">
        <a class="btn primary" href="#/frame">Launch lever frame &rarr;</a>
        <a class="btn" href="#/evidence">Inspect test evidence</a>
        <a class="btn" href="#/docs">Read the specs</a>
      </div>
    </main>
  `;
}

/* ── Console interactivity ──────────────────────────────── */

function refreshConsole(): void {
  const oracle = evaluatePhysicalTopology(consoleStore.state);

  const p1 = document.querySelector<HTMLElement>('[data-indicator="p1"]');
  if (p1) {
    p1.classList.toggle('violated', !oracle.p1Passed);
    const v = p1.querySelector('.indicator-value');
    if (v) v.textContent = oracle.p1Passed ? 'Clear' : 'Violated';
  }
  const p2 = document.querySelector<HTMLElement>('[data-indicator="p2"]');
  if (p2) {
    p2.classList.toggle('violated', !oracle.p2Passed);
    const v = p2.querySelector('.indicator-value');
    if (v) v.textContent = oracle.p2Passed ? 'OK' : 'Violated';
  }
  const presetEl = document.querySelector<HTMLElement>('[data-indicator="preset"]');
  if (presetEl) {
    const v = presetEl.querySelector('.indicator-value');
    if (v) v.textContent = consoleStore.preset;
  }

  const mini = document.getElementById('console-mini-frame');
  if (mini) mini.innerHTML = renderMiniFrame(consoleStore.state);

  const expl = document.getElementById('console-explanation');
  if (expl) expl.innerHTML = renderExplanation();

  const feed = document.getElementById('console-event-feed');
  if (feed) feed.innerHTML = renderEventFeed();

  const heat = document.getElementById('console-heat');
  if (heat) heat.innerHTML = renderHeatStrip();
}

function applyOp(lever: LeverId, action: LeverState): void {
  const result =
    action === 'PULL'
      ? attemptPull(consoleStore.state, lever, consoleStore.preset)
      : attemptRelease(consoleStore.state, lever, consoleStore.preset);
  if (result.allowed) {
    consoleStore.state = applyOperation(
      consoleStore.state,
      { leverId: lever, action },
      consoleStore.preset
    );
    if (action === 'PULL') consoleStore.pullCounts[lever]++;
  }
}

function runSequence(steps: Array<{ leverId: LeverId; action: LeverState }>): void {
  consoleStore.state = initialInterlockState();
  refreshConsole();
  let i = 0;
  const tick = (): void => {
    if (i >= steps.length) return;
    const op = steps[i]!;
    i++;
    applyOp(op.leverId, op.action);
    refreshConsole();
    window.setTimeout(tick, 450);
  };
  tick();
}

const SAFE_SEQUENCE: Array<{ leverId: LeverId; action: LeverState }> = [
  { leverId: 'point2', action: 'PULL' },
  { leverId: 'fpl3', action: 'PULL' },
  { leverId: 'signal1', action: 'PULL' },
];

const CURSED_SEQUENCE: Array<{ leverId: LeverId; action: LeverState }> = [
  { leverId: 'point2', action: 'PULL' },
  { leverId: 'fpl3', action: 'PULL' },
  { leverId: 'point5', action: 'PULL' },
  { leverId: 'fpl6', action: 'PULL' },
  { leverId: 'signal1', action: 'PULL' },
  { leverId: 'signal4', action: 'PULL' },
];

function setPreset(preset: PresetId): void {
  consoleStore.preset = preset;
  consoleStore.state = initialInterlockState();
  document.querySelectorAll<HTMLButtonElement>('[data-console-preset]').forEach((b) => {
    b.classList.toggle('active', b.dataset.consolePreset === preset);
  });
  pushEvent(`Preset switched to ${preset}`, preset === 'STANDARD_SAFE' ? 'safe' : 'cursed');
  refreshConsole();
}

function attachConsoleListeners(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-console-preset]').forEach((btn) => {
    btn.addEventListener('click', () => setPreset(btn.dataset.consolePreset as PresetId));
  });

  document.getElementById('console-reset')?.addEventListener('click', () => {
    consoleStore.state = initialInterlockState();
    pushEvent('Frame reset', 'neutral');
    refreshConsole();
  });

  document.getElementById('console-safe-run')?.addEventListener('click', () => {
    setPreset('STANDARD_SAFE');
    pushEvent('Running safe sequence', 'safe');
    runSequence(SAFE_SEQUENCE);
  });

  document.getElementById('console-cursed-run')?.addEventListener('click', () => {
    setPreset('CURSED_MISSING_CROSSOVER_LOCK');
    pushEvent('Running cursed sequence', 'cursed');
    runSequence(CURSED_SEQUENCE);
  });

  document.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    const key = e.key.toLowerCase();
    if (key === 'r') document.getElementById('console-reset')?.click();
    else if (key === 's') document.getElementById('console-safe-run')?.click();
    else if (key === 'c') document.getElementById('console-cursed-run')?.click();
  });
}

window.addEventListener('qumcad:page-rendered', (e) => {
  const detail = (e as CustomEvent).detail;
  if (detail?.route === 'console') {
    refreshConsole();
    attachConsoleListeners();
  }
});