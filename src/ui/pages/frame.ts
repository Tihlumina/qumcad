import type {
  InterlockState,
  LeverId,
  LeverState,
  PresetId,
} from '../../lib/interlocking';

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

const SIGNAL_LEVERS: LeverId[] = ['signal1', 'signal4', 'signal7'];
const LOCK_LEVERS: LeverId[] = ['point2', 'fpl3', 'point5', 'fpl6', 'point8'];

let state: InterlockState = initialInterlockState();
let preset: PresetId = 'STANDARD_SAFE';
const reasons = new Map<LeverId, string>();
const log: Array<{ time: string; message: string; allowed: boolean }> = [];
const pullCounts = Object.fromEntries(LEVER_IDS.map((l) => [l, 0])) as Record<LeverId, number>;
let logFilter: 'all' | 'allowed' | 'blocked' = 'all';

function timestamp(): string {
  return new Date().toLocaleTimeString('en-GB', { hour12: false });
}

function pushLog(message: string, allowed: boolean): void {
  log.unshift({ time: timestamp(), message, allowed });
  if (log.length > 80) log.pop();
}



function renderLever(lever: LeverId): string {
  const current = state[lever];
  const reason = reasons.get(lever);
  const pulled = current === 'PULL';
  const label = LEVER_LABELS[lever];
  const count = pullCounts[lever];
  return `
    <div class="lever ${pulled ? 'pulled' : ''} ${reason ? 'blocked' : ''}" data-lever-card="${lever}">
      <div class="lever-name">${label.name}</div>
      <div class="lever-role">${lever} · ${label.role}</div>
      <div class="lever-state">${current}</div>
      <div class="lever-count">${count} pull${count === 1 ? '' : 's'}</div>
      <div class="lever-actions">
        <button class="btn ${pulled ? 'active' : ''}" data-lever="${lever}" data-action="PULL">PULL</button>
        <button class="btn ${!pulled ? 'active' : ''}" data-lever="${lever}" data-action="RELEASE">RELEASE</button>
      </div>
      ${reason ? `<div class="lever-reason">${reason}</div>` : ''}
    </div>
  `;
}

function renderTopology(): string {
  const northActive = state.signal1 === 'PULL';
  const southActive = state.signal4 === 'PULL';
  const migrateActive = state.signal7 === 'PULL';
  const throatConflict = northActive && southActive;

  const blockClass = (active: boolean, conflict = false): string =>
    `track-block${active ? ' active' : ''}${conflict ? ' conflict' : ''}`;

  return `
    <div class="topology">
      <div class="${blockClass(northActive)}">north-approach</div>
      <div class="track-link ${northActive ? 'active' : ''}"></div>
      <div class="${blockClass(northActive || southActive, throatConflict)}">junction-throat</div>
      <div class="track-link ${southActive ? 'active' : ''}"></div>
      <div class="${blockClass(southActive)}">south-approach</div>
      <div class="track-link ${migrateActive ? 'active' : ''}"></div>
      <div class="${blockClass(migrateActive)}">schema-bridge</div>
    </div>
  `;
}

function renderActiveSummary(): string {
  const agents = SIGNAL_LEVERS.filter((l) => state[l] === 'PULL').map((l) => LEVER_LABELS[l].name);
  const locks = LOCK_LEVERS.filter((l) => state[l] === 'PULL').map((l) => LEVER_LABELS[l].name);
  const oracle = evaluatePhysicalTopology(state);
  return `
    <div class="active-summary-row"><span class="active-summary-key">Active agents</span><span>${agents.length ? agents.join(', ') : '—'}</span></div>
    <div class="active-summary-row"><span class="active-summary-key">Locked resources</span><span>${locks.length ? locks.join(', ') : '—'}</span></div>
    <div class="active-summary-row"><span class="active-summary-key">P1</span><span class="${oracle.p1Passed ? 'ok' : 'bad'}">${oracle.p1Passed ? 'Clear' : 'Violated'}</span></div>
    <div class="active-summary-row"><span class="active-summary-key">P2</span><span class="${oracle.p2Passed ? 'ok' : 'bad'}">${oracle.p2Passed ? 'OK' : 'Violated'}</span></div>
  `;
}

function renderLeverRegistry(): string {
  return `
    <table class="lever-table">
      <thead><tr><th>Lever</th><th>Agent / Resource</th><th>Role</th><th>State</th><th>Pulls</th></tr></thead>
      <tbody>
        ${LEVER_IDS.map((lever) => {
          const label = LEVER_LABELS[lever];
          const pulled = state[lever] === 'PULL';
          return `<tr>
            <td class="lever-table-id">${lever}</td>
            <td>${label.name}</td>
            <td class="lever-table-role">${label.role}</td>
            <td class="${pulled ? 'ok' : 'muted'}">${state[lever]}</td>
            <td class="lever-table-count">${pullCounts[lever]}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  `;
}

function renderLog(): string {
  const filtered = log.filter((e) =>
    logFilter === 'all' ? true : logFilter === 'allowed' ? e.allowed : !e.allowed
  );
  if (filtered.length === 0) {
    return '<div class="log-empty">No matching operations.</div>';
  }
  return filtered
    .map(
      (e) =>
        `<div class="log-entry ${e.allowed ? 'allowed' : 'blocked'}"><span class="log-time">${e.time}</span><span>${e.message}</span></div>`
    )
    .join('');
}

function renderFrameStats(): string {
  const oracle = evaluatePhysicalTopology(state);
  const allowedCount = log.filter((e) => e.allowed).length;
  const blockedCount = log.filter((e) => !e.allowed).length;
  return `
    <div class="frame-stat"><div class="frame-stat-value">${allowedCount}</div><div class="frame-stat-label">allowed ops</div></div>
    <div class="frame-stat"><div class="frame-stat-value frame-stat-bad">${blockedCount}</div><div class="frame-stat-label">blocked ops</div></div>
    <div class="frame-stat"><div class="frame-stat-value">${LEVER_IDS.filter((l) => state[l] === 'PULL').length}</div><div class="frame-stat-label">levers pulled</div></div>
    <div class="frame-stat"><div class="frame-stat-value ${oracle.p1Passed && oracle.p2Passed ? '' : 'frame-stat-bad'}">${oracle.p1Passed && oracle.p2Passed ? 'OK' : 'FAIL'}</div><div class="frame-stat-label">oracle status</div></div>
  `;
}

function renderIndicators(): string {
  const oracle = evaluatePhysicalTopology(state);
  return `
    <div class="indicator ${oracle.p1Passed ? '' : 'violated'}">
      <span class="dot"></span>
      <span class="indicator-label">Junction-throat block (P1)</span>
      <span class="indicator-value">${oracle.p1Passed ? 'Clear' : 'Violated'}</span>
    </div>
    <div class="indicator ${oracle.p2Passed ? '' : 'violated'}">
      <span class="dot"></span>
      <span class="indicator-label">Signal/point lock integrity (P2)</span>
      <span class="indicator-value">${oracle.p2Passed ? 'OK' : 'Violated'}</span>
    </div>
  `;
}

export function renderFrame(): string {
  return `
    <main class="page">
      <header class="page-header">
        <h1>Interactive Lever Frame</h1>
        <p class="tagline">Interact with interlocking levers to represent agent resource intent. Conflicting route activations are safely blocked in real-time.</p>
      </header>

      <div class="preset-bar">
        <span class="label">Operating preset:</span>
        <button class="btn ${preset === 'STANDARD_SAFE' ? 'active' : ''}" data-preset="STANDARD_SAFE">STANDARD_SAFE</button>
        <button class="btn cursed ${preset === 'CURSED_MISSING_CROSSOVER_LOCK' ? 'active' : ''}" data-preset="CURSED_MISSING_CROSSOVER_LOCK">CURSED_MODE</button>
        <button class="btn" id="frame-reset">Reset frame</button>
      </div>

      <div class="frame-stats" id="frame-stats">${renderFrameStats()}</div>

      <div class="card-row" id="frame-indicators">${renderIndicators()}</div>

      <div class="card" style="margin-bottom:1.5rem">
        <h2 style="font-size:1rem;margin-bottom:0.75rem">Track occupancy</h2>
        <div id="frame-topology">${renderTopology()}</div>
      </div>

      <div class="frame-split">
        <div class="card">
          <h2 style="font-size:1rem;margin-bottom:0.75rem">Active state</h2>
          <div id="frame-active-summary">${renderActiveSummary()}</div>
        </div>
        <div class="card">
          <h2 style="font-size:1rem;margin-bottom:0.75rem">Lever registry</h2>
          <div class="lever-table-wrap" id="frame-lever-registry">${renderLeverRegistry()}</div>
        </div>
      </div>

      <div class="card" style="margin-bottom: 1.5rem;">
        <div class="lever-frame">
          ${LEVER_IDS.map(renderLever).join('')}
        </div>
      </div>

      <div class="card">
        <div class="console-card-head">
          <h2 style="font-size:1.1rem;margin-bottom:0">Operation log</h2>
          <div class="log-filter">
            <button class="btn ${logFilter === 'all' ? 'active' : ''}" data-log-filter="all">All</button>
            <button class="btn ${logFilter === 'allowed' ? 'active' : ''}" data-log-filter="allowed">Allowed</button>
            <button class="btn ${logFilter === 'blocked' ? 'active' : ''}" data-log-filter="blocked">Blocked</button>
          </div>
        </div>
        <div class="log" id="operation-log">${renderLog()}</div>
      </div>
    </main>
  `;
}



function updateLeverCard(lever: LeverId): void {
  const card = document.querySelector<HTMLElement>(`[data-lever-card="${lever}"]`);
  if (!card) return;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = renderLever(lever);
  card.replaceWith(wrapper.firstElementChild!);
}

function refreshPanels(): void {
  const stats = document.getElementById('frame-stats');
  if (stats) stats.innerHTML = renderFrameStats();

  const indicators = document.getElementById('frame-indicators');
  if (indicators) indicators.innerHTML = renderIndicators();

  const topology = document.getElementById('frame-topology');
  if (topology) topology.innerHTML = renderTopology();

  const summary = document.getElementById('frame-active-summary');
  if (summary) summary.innerHTML = renderActiveSummary();

  const registry = document.getElementById('frame-lever-registry');
  if (registry) registry.innerHTML = renderLeverRegistry();

  const logEl = document.getElementById('operation-log');
  if (logEl) logEl.innerHTML = renderLog();
}

function refreshAllLevers(): void {
  LEVER_IDS.forEach(updateLeverCard);
}


function handleOperation(lever: LeverId, action: LeverState): void {
  reasons.delete(lever);
  const result =
    action === 'PULL'
      ? attemptPull(state, lever, preset)
      : attemptRelease(state, lever, preset);

  if (!result.allowed) {
    reasons.set(lever, result.reason ?? 'blocked');
    const reason = result.reason ?? '';
    const match = reason.match(/(EARS-ILK-\d+)/);
    const ruleId = match?.[1];
    const linkified = ruleId
      ? reason.replace(ruleId, `<a href="#/docs" data-rule="${ruleId}">${ruleId}</a>`)
      : reason;
    pushLog(`${LEVER_LABELS[lever].name} (${lever}) ${action} blocked — ${linkified}`, false);
  } else {
    state = applyOperation(state, { leverId: lever, action }, preset);
    if (action === 'PULL') pullCounts[lever]++;
    pushLog(`${LEVER_LABELS[lever].name} (${lever}) ${action} allowed`, true);
  }

  updateLeverCard(lever);
  refreshPanels();
}

function attachListeners(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      preset = btn.dataset.preset as PresetId;
      reasons.clear();
      pushLog(`Preset switched to ${preset}`, true);

      document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((b) => {
        const isActive = b.dataset.preset === preset;
        b.classList.toggle('active', isActive);
        b.classList.toggle('cursed', b.dataset.preset === 'CURSED_MISSING_CROSSOVER_LOCK');
      });

      refreshAllLevers();
      refreshPanels();
    });
  });

  
  const frameEl = document.querySelector<HTMLElement>('.lever-frame');
  if (frameEl && !frameEl.dataset.bound) {
    frameEl.dataset.bound = 'true';
    frameEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-lever]');
      if (!btn) return;
      handleOperation(btn.dataset.lever as LeverId, btn.dataset.action as LeverState);
    });
  }

  document.getElementById('frame-reset')?.addEventListener('click', () => {
    state = initialInterlockState();
    reasons.clear();
    log.length = 0;
    pushLog('Frame reset', true);
    refreshAllLevers();
    refreshPanels();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-log-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      logFilter = btn.dataset.logFilter as typeof logFilter;
      document.querySelectorAll<HTMLButtonElement>('[data-log-filter]').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      const logEl = document.getElementById('operation-log');
      if (logEl) logEl.innerHTML = renderLog();
    });
  });

  const logEl = document.getElementById('operation-log');
  if (logEl && !logEl.dataset.bound) {
    logEl.dataset.bound = 'true';
    logEl.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.dataset.rule) {
        window.setTimeout(() => {
          document.getElementById('rule-' + target.dataset.rule)?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      }
    });
  }
}

window.addEventListener('qumcad:page-rendered', (e) => {
  const detail = (e as CustomEvent).detail;
  if (detail?.route === 'frame') attachListeners();
});



const MINIMAL_COUNTEREXAMPLE: Array<{ leverId: LeverId; action: LeverState }> = [
  { leverId: 'point5', action: 'PULL' },
  { leverId: 'point2', action: 'PULL' },
  { leverId: 'fpl3', action: 'PULL' },
  { leverId: 'fpl6', action: 'PULL' },
  { leverId: 'signal1', action: 'PULL' },
  { leverId: 'signal4', action: 'PULL' },
];

async function startReplay(): Promise<void> {
  state = initialInterlockState();
  preset = 'CURSED_MISSING_CROSSOVER_LOCK';
  reasons.clear();
  log.length = 0;

  document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((b) => {
    b.classList.toggle('active', b.dataset.preset === preset);
  });

  refreshAllLevers();
  refreshPanels();

  for (const op of MINIMAL_COUNTEREXAMPLE) {
    handleOperation(op.leverId, op.action);
    await new Promise((r) => setTimeout(r, 700));
  }
  pushLog('Replay complete — P1 violation reproduced', false);

  const logEl = document.getElementById('operation-log');
  if (logEl) logEl.innerHTML = renderLog();
}

window.addEventListener('qumcad:replay', () => {
  if (window.location.hash !== '#/frame') {
    window.location.hash = '#/frame';
    window.setTimeout(startReplay, 120);
  } else {
    startReplay();
  }
});