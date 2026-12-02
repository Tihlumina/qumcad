export function renderDocs(): string {
  return `
    <main class="page">
      <header class="page-header">
        <h1>Documentation</h1>
        <p class="tagline">Comprehensive structural guidelines and workflow specifications.</p>
      </header>

      <!-- Build provenance -->
      <section class="doc-section">
        <h2>Build provenance</h2>
        <div class="provenance-grid">
          <div class="provenance-card"><div class="provenance-label">Hackathon</div><div class="provenance-value">Kiroween 2026</div></div>
          <div class="provenance-card"><div class="provenance-label">Category</div><div class="provenance-value">Resurrection</div></div>
          <div class="provenance-card"><div class="provenance-label">Kiro surfaces</div><div class="provenance-value">IDE · Specs · Steering · Hooks</div></div>
          <div class="provenance-card"><div class="provenance-label">Test count</div><div class="provenance-value">54 passing</div></div>
        </div>
      </section>

      <!-- Kiro workflow diagram -->
      <section class="doc-section">
        <h2>Kiro workflow</h2>
        <p>Every feature in Qumcad passed through the same five-stage loop.</p>
        <div class="workflow-diagram">
          <div class="workflow-node"><span class="workflow-index">1</span><span class="workflow-title">Requirement</span><span class="workflow-detail">EARS rule in requirements.md</span></div>
          <div class="workflow-arrow">&rarr;</div>
          <div class="workflow-node"><span class="workflow-index">2</span><span class="workflow-title">Design</span><span class="workflow-detail">component, property, or guard in design.md</span></div>
          <div class="workflow-arrow">&rarr;</div>
          <div class="workflow-node"><span class="workflow-index">3</span><span class="workflow-title">Task</span><span class="workflow-detail">numbered step in tasks.md</span></div>
          <div class="workflow-arrow">&rarr;</div>
          <div class="workflow-node workflow-node-green"><span class="workflow-index">4</span><span class="workflow-title">Implement</span><span class="workflow-detail">code generated against the spec</span></div>
          <div class="workflow-arrow">&rarr;</div>
          <div class="workflow-node workflow-node-amber"><span class="workflow-index">5</span><span class="workflow-title">Verify</span><span class="workflow-detail">hook runs vitest + PBT on save</span></div>
        </div>
      </section>

      <!-- Specs -->
      <section class="doc-section">
        <h2>Specifications</h2>
        <p>Requirements, behavioral designs, and step-by-step tasks reside in <code>.kiro/specs/qumcad/</code>.</p>
        <div class="doc-tree">.kiro/specs/qumcad/
├── requirements.md     EARS-format interlocking rules
├── design.md           Architecture + correctness properties P1/P2
└── tasks.md            Dependency-ordered plan with wave DAG</div>
      </section>

      <!-- Steering -->
      <section class="doc-section">
        <h2>Steering guides</h2>
        <p>Persistent project context definitions live under <code>.kiro/steering/</code>.</p>
        <div class="doc-tree">.kiro/steering/
├── product.md          What Qumcad is and who it serves
├── tech.md             Stack, constraints, oracle independence rule
└── structure.md        Strict modular boundaries</div>
      </section>

      <!-- Hooks -->
      <section class="doc-section">
        <h2>Automation hooks</h2>
        <p><code>.kiro/hooks/pbt-on-save.json</code> automatically executes the property testing suite whenever any file under <code>src/lib/</code> is saved.</p>
        <div class="evidence-block">{
  "version": "v1",
  "hooks": [
    {
      "name": "Run PBT on library save",
      "when": { "type": "fileSave", "patterns": ["src/lib/**/*.ts"] },
      "then": { "type": "runCommand", "command": "npx vitest run src/lib" }
    }
  ]
}</div>
      </section>

      <!-- How the spec shaped the code -->
      <section class="doc-section">
        <h2>How the spec shaped the code</h2>
        <p>Three concrete traces from a steering rule or EARS requirement to the code it produced.</p>
        <div class="trace-list">
          <div class="trace-item">
            <div class="trace-source"><span class="badge">tech.md</span> "The oracle must never receive or read <code>presetId</code>."</div>
            <div class="trace-arrow">&darr;</div>
            <div class="trace-target"><code>evaluatePhysicalTopology(state: InterlockState): OracleResult</code> — signature takes only lever state, so the oracle cannot be corrupted by the same fault that corrupts the SUT.</div>
          </div>
          <div class="trace-item">
            <div class="trace-source"><span class="badge">EARS-ILK-01</span> "WHEN Signal #1 is requested to CLEAR, THE SYSTEM SHALL require Point #2 to be PULL and FPL #3 to be PULL."</div>
            <div class="trace-arrow">&darr;</div>
            <div class="trace-target"><code>STANDARD_SAFE_RULES</code> entry for <code>signal1</code> with <code>requires: { point2: 'PULL', fpl3: 'PULL' }</code>, and unit test <em>"signal1 requires point2=PULL and fpl3=PULL"</em>.</div>
          </div>
          <div class="trace-item">
            <div class="trace-source"><span class="badge amber">design.md</span> "Property 1: no two active routes may occupy overlapping physical track blocks."</div>
            <div class="trace-arrow">&darr;</div>
            <div class="trace-target"><code>P1_NO_CONFLICTING_ROUTES</code> check inside <code>evaluatePhysicalTopology</code>, plus the fast-check stepwise assertion in <code>pbt-exorcist.ts</code>.</div>
          </div>
        </div>
      </section>

      <!-- EARS rules, expandable -->
      <section class="doc-section">
        <h2>Interlocking rules (EARS)</h2>
        <p>Click a rule to see where it is enforced in the codebase.</p>
        <div class="rule-list">
          <details class="rule-item" id="rule-EARS-ILK-01">
            <summary><span class="rule-id">EARS-ILK-01</span> Signal #1 clearance requires Point #2 and FPL #3</summary>
            <div class="rule-body">
              <p><strong>Statement:</strong> WHEN Signal #1 is requested to CLEAR, THE SYSTEM SHALL require Point #2 to be PULL and FPL #3 to be PULL.</p>
              <p><strong>Enforced in:</strong> <code>interlocking.ts</code> → <code>STANDARD_SAFE_RULES</code> for <code>signal1</code>. <code>attemptPull</code> returns <code>{ allowed: false, reason: "EARS-ILK-01: …" }</code> when the dependency is unmet.</p>
              <p><strong>Validated by:</strong> <em>interlocking.test.ts → "signal1 requires point2=PULL and fpl3=PULL"</em>.</p>
            </div>
          </details>

          <details class="rule-item" id="rule-EARS-ILK-02">
            <summary><span class="rule-id">EARS-ILK-02</span> Point #2 release is prohibited while Signal #1 is cleared</summary>
            <div class="rule-body">
              <p><strong>Statement:</strong> WHEN Point #2 is RELEASE, THE SYSTEM SHALL prohibit Signal #1 from being pulled to CLEAR.</p>
              <p><strong>Enforced in:</strong> <code>interlocking.ts</code> → <code>attemptRelease</code> release guard. A point that an active signal depends on cannot be released.</p>
              <p><strong>Validated by:</strong> <em>interlocking.test.ts → "blocks releasing point2 while signal1 is cleared"</em>.</p>
            </div>
          </details>

          <details class="rule-item" id="rule-EARS-ILK-03">
            <summary><span class="rule-id">EARS-ILK-03</span> Overlapping routes are blocked at the junction-throat</summary>
            <div class="rule-body">
              <p><strong>Statement:</strong> WHEN any two routes would simultaneously occupy overlapping physical track blocks, THE SYSTEM SHALL block the later route's signal.</p>
              <p><strong>Enforced in:</strong> <code>interlocking.ts</code> → crossover lock between <code>signal1</code> and <code>signal4</code> under <code>STANDARD_SAFE</code>, plus the <code>P1_NO_CONFLICTING_ROUTES</code> check in <code>topology-oracle.ts</code>.</p>
              <p><strong>Validated by:</strong> <em>topology-oracle.test.ts</em> and the <code>CURSED</code> PBT run that produces the 6-step minimal counterexample.</p>
            </div>
          </details>
        </div>
      </section>

      <!-- Page anatomy -->
      <section class="doc-section">
        <h2>Page anatomy</h2>
        <table class="test-table">
          <thead><tr><th>Page</th><th>Route</th><th>What it demonstrates</th></tr></thead>
          <tbody>
            <tr><td class="test-suite">Console</td><td><code>#/console</code></td><td>Live status, preset comparison, safe/cursed sequence runs, lever heat strip</td></tr>
            <tr><td class="test-suite">Lever Frame</td><td><code>#/frame</code></td><td>Interactive interlocking, track topology, active-state summary, filtered log</td></tr>
            <tr><td class="test-suite">Evidence Room</td><td><code>#/evidence</code></td><td>PBT results, shrink timeline, P1/P2 definitions, test suite breakdown, replay</td></tr>
            <tr><td class="test-suite">Documentation</td><td><code>#/docs</code></td><td>Specs, steering, hooks, EARS rules, spec-to-code traces</td></tr>
            <tr><td class="test-suite">About</td><td><code>#/about</code></td><td>Problem, 1856→2026 timeline, resurrection, architecture, differentiators, FAQ, credits, resources</td></tr>
          </tbody>
        </table>
      </section>
    </main>
  `;
}