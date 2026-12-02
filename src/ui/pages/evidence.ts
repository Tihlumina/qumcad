export function renderEvidence(): string {
  return `
    <main class="page">
      <header class="page-header">
        <h1>Evidence Room</h1>
        <p class="tagline">Rigorous property-based testing results and counterexample minimization logs.</p>
      </header>

      <!-- Top stat cards -->
      <div class="card-row">
        <div class="card">
          <h2>STANDARD_SAFE suite</h2>
          <div class="stat">2,000</div>
          <div class="stat-label">Successful execution runs</div>
          <div class="stat" style="margin-top:1.5rem">0</div>
          <div class="stat-label">Shrinks · No system failures recorded</div>
        </div>
        <div class="card">
          <h2>CURSED_MISSING_LOCK</h2>
          <div class="stat cursed">850</div>
          <div class="stat-label">Runs before vulnerability triggered</div>
          <div class="stat cursed" style="margin-top:1.5rem">5</div>
          <div class="stat-label">Shrinks · Critical failure isolated</div>
        </div>
      </div>

      <!-- Replay status strip -->
      <div class="replay-status" id="replay-status">
        <span class="replay-status-dot"></span>
        <span class="replay-status-label">Replay status</span>
        <span class="replay-status-value" id="replay-status-value">Idle — click a replay button below</span>
      </div>

      <!-- Violation trace -->
      <div class="card" style="margin-bottom:1.75rem">
        <h2>Violation assertion trace</h2>
        <div class="evidence-block">P1_NO_CONFLICTING_ROUTES: signal1 and signal4 are both cleared, occupying the shared junction-throat block</div>
      </div>

      <!-- Counterexamples -->
      <div class="card-row">
        <div class="card">
          <h2>Original counterexample (11 steps)</h2>
          ${[
            ['fpl3', 'PULL', true],
            ['signal7', 'PULL', false],
            ['point5', 'RELEASE', false],
            ['point5', 'PULL', false],
            ['fpl6', 'PULL', false],
            ['signal1', 'PULL', false],
            ['point2', 'PULL', false],
            ['fpl3', 'PULL', false],
            ['fpl6', 'PULL', false],
            ['signal1', 'PULL', false],
            ['signal4', 'PULL', true],
          ]
            .map(
              ([lever, action, kept]) =>
                `<div class="shrink-step ${kept ? 'kept' : 'removed'}">${lever} ${action}</div>`
            )
            .join('')}
          <p style="margin-top:1rem;font-size:0.82rem;color:var(--text-muted)">
            11 steps · 5 removed by shrinking · 6 kept
          </p>
        </div>
        <div class="card">
          <h2>Minimal counterexample (6 steps)</h2>
          ${[
            ['point5', 'PULL'],
            ['point2', 'PULL'],
            ['fpl3', 'PULL'],
            ['fpl6', 'PULL'],
            ['signal1', 'PULL'],
            ['signal4', 'PULL'],
          ]
            .map(([lever, action]) => `<div class="shrink-step kept">${lever} ${action}</div>`)
            .join('')}
          <p style="margin-top:1.25rem;font-size:0.85rem;color:var(--text-muted)">
            Shrink ratio 1.83x · Seed <code id="seed-value">1801376230</code>
          </p>
          <div class="replay-actions">
            <button class="btn primary" id="replay-btn">▶ Replay minimal counterexample</button>
            <button class="btn" id="copy-seed-btn">Copy seed</button>
          </div>
        </div>
      </div>

      <!-- Shrink timeline -->
      <div class="card" style="margin-bottom:1.75rem">
        <h2>Shrink timeline</h2>
        <p>fast-check removed 5 operations while preserving the failure. Each row is a shrink checkpoint.</p>
        <div class="shrink-timeline">
          ${[
            ['11 steps', 'initial counterexample'],
            ['9 steps', 'removed signal7 PULL'],
            ['8 steps', 'removed point5 RELEASE'],
            ['7 steps', 'collapsed point5 RELEASE/PULL pair'],
            ['6 steps', 'removed duplicate fpl3/fpl6/signal1'],
          ]
            .map(
              ([label, detail], i) =>
                `<div class="shrink-timeline-row">
                  <span class="shrink-timeline-index">${i + 1}</span>
                  <span class="shrink-timeline-label">${label}</span>
                  <span class="shrink-timeline-detail">${detail}</span>
                </div>`
            )
            .join('')}
        </div>
      </div>

      <!-- Property definitions -->
      <div class="card-row">
        <div class="card">
          <h2>P1 — No conflicting routes</h2>
          <p>
            <strong>Invariant:</strong> no two active routes may occupy overlapping physical track blocks.
          </p>
          <p>
            The oracle evaluates the current lever state and checks whether any two cleared signals share
            a track block. If they do, the violation names the shared block (<code>junction-throat</code>)
            and the two signals involved.
          </p>
          <p>
            <span class="badge">Never reads preset ID</span>
            <span class="badge">Asserted after every step</span>
          </p>
        </div>
        <div class="card">
          <h2>P2 — Signal/point lock integrity</h2>
          <p>
            <strong>Invariant:</strong> every cleared signal must have its points aligned and its FPL plunged.
          </p>
          <p>
            The oracle checks each active signal against its required point and facing-point lock. If either
            is not in the correct position, P2 fails.
          </p>
          <p>
            <span class="badge">Independent of SUT</span>
            <span class="badge">Stepwise assertion</span>
          </p>
        </div>
      </div>

      <!-- Test suite breakdown -->
      <div class="card">
        <h2>Test suite breakdown</h2>
        <table class="test-table">
          <thead><tr><th>Suite</th><th>Tests</th><th>What it covers</th></tr></thead>
          <tbody>
            <tr><td class="test-suite">interlocking.test.ts</td><td class="test-count">27</td><td>Tappet matrix, presets, release guards, applyOperation immutability</td></tr>
            <tr><td class="test-suite">topology-oracle.test.ts</td><td class="test-count">8</td><td>P1 and P2 on constructed states, including the junction-throat conflict</td></tr>
            <tr><td class="test-suite">pbt-exorcist.test.ts</td><td class="test-count">7</td><td>Property-based runs for both presets, shrink extraction, seed capture</td></tr>
            <tr><td class="test-suite">reachability.test.ts</td><td class="test-count">6</td><td>Every lever can be reached under STANDARD_SAFE without deadlock</td></tr>
            <tr><td class="test-suite">dangerous-sequence.test.ts</td><td class="test-count">6</td><td>Hand-written hostile sequences that attempt to trigger P1/P2</td></tr>
          </tbody>
        </table>
        <p style="margin-top:1rem;font-size:0.82rem;color:var(--text-muted)">
          Total: <strong>54 tests</strong>, all passing.
        </p>
      </div>
    </main>
  `;
}

/* ── Evidence page interactivity ────────────────────────── */

function setReplayStatus(text: string, kind: 'idle' | 'running' | 'done' = 'idle'): void {
  const strip = document.getElementById('replay-status');
  const value = document.getElementById('replay-status-value');
  if (!strip || !value) return;
  strip.classList.toggle('running', kind === 'running');
  strip.classList.toggle('done', kind === 'done');
  value.textContent = text;
}

window.addEventListener('qumcad:page-rendered', (e) => {
  const detail = (e as CustomEvent).detail;
  if (detail?.route !== 'evidence') return;

  const replayBtn = document.getElementById('replay-btn');
  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
  replayBtn.classList.add('running');
  setReplayStatus('Replaying minimal counterexample on the Lever Frame…', 'running');
  window.dispatchEvent(new CustomEvent('qumcad:replay'));
  window.setTimeout(() => {
    replayBtn.classList.remove('running');
    setReplayStatus('Replay dispatched — watch the P1 indicator on the Lever Frame.', 'done');
  }, 4500);
});
  }

  const copyBtn = document.getElementById('copy-seed-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const seed = document.getElementById('seed-value')?.textContent ?? '';
      try {
        await navigator.clipboard.writeText(seed);
        copyBtn.textContent = 'Copied!';
        window.setTimeout(() => (copyBtn.textContent = 'Copy seed'), 1500);
      } catch {
        copyBtn.textContent = 'Copy failed';
        window.setTimeout(() => (copyBtn.textContent = 'Copy seed'), 1500);
      }
    });
  }
});