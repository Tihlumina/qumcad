export function renderAbout(): string {
  return `
    <main class="page">
      <header class="page-header">
        <h1>About Qumcad</h1>
        <p class="tagline">
          A Victorian railway interlocking frame, resurrected as a mutual-exclusion control tower for parallel AI agents.
        </p>
      </header>

      <!-- Hero fact strip -->
      <section class="about-hero">
        <div class="about-hero-card"><div class="about-hero-value">1856</div><div class="about-hero-label">mechanical interlocking invented</div></div>
        <div class="about-hero-card"><div class="about-hero-value">8</div><div class="about-hero-label">interlocked levers</div></div>
        <div class="about-hero-card"><div class="about-hero-value">P1 · P2</div><div class="about-hero-label">correctness properties</div></div>
        <div class="about-hero-card"><div class="about-hero-value">54</div><div class="about-hero-label">passing tests</div></div>
      </section>

      <!-- The problem -->
      <section class="doc-section">
        <h2>The problem</h2>
        <p>
          Modern software teams increasingly run multiple AI agents in parallel. One agent migrates a database schema,
          another updates a lockfile, a third deploys to production. Individually, each is safe. Run together against
          shared resources, they collide — and the failures are silent: a migration runs against a schema another agent
          is rewriting, a deployment ships a lockfile that no longer matches the code.
        </p>
        <p>
          Traditional coordination — locks, queues, human review — is too coarse and too slow for agents that operate
          in seconds. The problem demands a mechanism that makes conflicting intents <em>impossible</em>, not merely
          discouraged.
        </p>
      </section>

      <!-- Timeline: 1856 → 2026 -->
      <section class="doc-section">
        <h2>Two problems, one solution</h2>
        <p>The same failure mode appeared 170 years apart. The fix is identical in spirit.</p>
        <div class="timeline">
          <div class="timeline-item">
            <div class="timeline-year">1856</div>
            <div class="timeline-body">
              <div class="timeline-title">British railways</div>
              <p>Two signalmen clear conflicting routes into the same junction. Trains collide. The fix: iron bars and tappets that make a conflicting lever physically impossible to pull.</p>
            </div>
          </div>
          <div class="timeline-item">
            <div class="timeline-year">2026</div>
            <div class="timeline-body">
              <div class="timeline-title">Parallel AI agents</div>
              <p>Two agents clear conflicting intents against the same shared resource. Silent corruption. The fix: an interlocking matrix that blocks the conflicting pull and names the rule it violated.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- The resurrection -->
      <section class="doc-section">
        <h2>The resurrection</h2>
        <p>
          In 1856, British railways faced an identical problem. Two signalmen could clear conflicting routes into the
          same junction, and trains would collide. Their solution was <strong>mechanical interlocking</strong>: iron
          bars and tappets that made pulling a conflicting lever <em>physically impossible</em>. The machine, not the
          operator, enforced the rule.
        </p>
        <p>
          Qumcad resurrects that discipline. Each lever is an agent intent. Each interlocking rule is a hard constraint.
          When a conflicting intent is attempted, the engine blocks it and explains which rule was violated.
        </p>
      </section>

      <!-- How it works -->
      <section class="doc-section">
        <h2>How it works</h2>
        <div class="card-row">
          <div class="card">
            <h3>Interlocking engine</h3>
            <p>
              An 8-lever frame with a Tappet locking matrix. Two presets: <code>STANDARD_SAFE</code> enforces every
              lock; <code>CURSED_MISSING_CROSSOVER_LOCK</code> deliberately omits one, as a fault-injection case.
            </p>
          </div>
          <div class="card">
            <h3>Independent oracle</h3>
            <p>
              A separate module asserts P1 (no conflicting routes) and P2 (signal/point lock integrity). It never
              reads the preset ID — it judges the physical state on its own terms.
            </p>
          </div>
          <div class="card">
            <h3>Property-based testing</h3>
            <p>
              fast-check generates random lever sequences, asserts the oracle after every step, and shrinks any
              failure to a minimal counterexample.
            </p>
          </div>
        </div>
      </section>

      <!-- What makes this different -->
      <section class="doc-section">
        <h2>What makes this different</h2>
        <div class="different-grid">
          <div class="different-card">
            <div class="different-title">Hard constraints, not warnings</div>
            <p>The engine refuses the operation. It does not log a warning and proceed — the conflicting state is never reachable.</p>
          </div>
          <div class="different-card">
            <div class="different-title">An oracle that cannot be fooled</div>
            <p>The independent topology oracle never reads the preset ID. If the SUT has a bug, the oracle does not share it.</p>
          </div>
          <div class="different-card">
            <div class="different-title">Faults proven, not asserted</div>
            <p>The CURSED preset is a real bug, found by fast-check, and shrunk from 11 steps to 6. The evidence is reproducible by seed.</p>
          </div>
          <div class="different-card">
            <div class="different-title">Built on a written spec</div>
            <p>Every rule traces back to an EARS requirement and a design property. The code is accountable to the spec, not the other way around.</p>
          </div>
        </div>
      </section>

      <!-- Built with Kiro -->
      <section class="doc-section">
        <h2>Built with Kiro</h2>
        <p>
          Qumcad was developed using Kiro's Spec-Driven Development workflow. Requirements, architecture, and the task
          plan live in <code>.kiro/specs/qumcad/</code>. Steering documents in <code>.kiro/steering/</code> keep the
          project context persistent across sessions. A hook in <code>.kiro/hooks/</code> runs the property suite on
          every save under <code>src/lib/</code>.
        </p>
        <p>
          <a href="#/docs">See the full spec and spec-to-code traces &rarr;</a>
        </p>
      </section>

      <!-- FAQ -->
      <section class="doc-section">
        <h2>FAQ</h2>
        <div class="faq-list">
          <details class="faq-item">
            <summary>Why railway interlocking and not a generic lock manager?</summary>
            <div class="faq-body">
              <p>Interlocking is not a lock — it is a mechanical impossibility. A lock manager grants or denies requests at runtime; interlocking makes the conflicting configuration unreachable in the first place. The distinction matters because agents can retry, race, and interleave in ways a queue cannot anticipate.</p>
            </div>
          </details>
          <details class="faq-item">
            <summary>What exactly does the CURSED preset remove?</summary>
            <div class="faq-body">
              <p>It removes the crossover lock between the Builder Agent (<code>signal1</code>) and the Deployer Agent (<code>signal4</code>). Every other rule stays in force. The fault is narrow on purpose — it isolates one missing constraint so the property-based test can prove that exact gap.</p>
            </div>
          </details>
          <details class="faq-item">
            <summary>How does fast-check prove the bug?</summary>
            <div class="faq-body">
              <p>fast-check generates random sequences of lever operations, unfiltered. After every step it asks the independent oracle whether P1 and P2 still hold. In the CURSED preset, it eventually finds a sequence that clears both signals. Shrinking then removes every operation that is not necessary to reproduce the failure, producing the 6-step minimal counterexample.</p>
            </div>
          </details>
          <details class="faq-item">
            <summary>Is the oracle really independent?</summary>
            <div class="faq-body">
              <p>Yes. <code>evaluatePhysicalTopology(state)</code> takes only the lever state. It has no parameter for the preset ID and no access to the interlocking rules. It asserts the physical invariants on their own terms, which is why a bug in the interlocking engine cannot hide behind a bug in the oracle.</p>
            </div>
          </details>
        </div>
      </section>

      <!-- Credits -->
      <section class="doc-section">
        <h2>Credits</h2>
        <div class="credits-grid">
          <div class="credit-card">
            <div class="credit-role">Built for</div>
            <div class="credit-name">Kiroween 2026 — Resurrection category</div>
          </div>
          <div class="credit-card">
            <div class="credit-role">Tooling</div>
            <div class="credit-name">Kiro IDE · TypeScript · Vite · fast-check · Vitest</div>
          </div>
          <div class="credit-card">
            <div class="credit-role">Inspiration</div>
            <div class="credit-name">Victorian railway mechanical interlocking, 1856</div>
          </div>
        </div>
      </section>

      <!-- Resources -->
      <section class="doc-section">
        <h2>Resources</h2>
        <div class="resource-links">
          <a class="btn" href="#/frame">Lever Frame</a>
          <a class="btn" href="#/evidence">Evidence Room</a>
          <a class="btn" href="#/docs">Documentation</a>
          <a class="btn" href="#/console">Control Tower</a>
        </div>
      </section>

      <div class="console-cta">
        <a class="btn primary" href="#/frame">Try the lever frame &rarr;</a>
        <a class="btn" href="#/evidence">View evidence</a>
      </div>
    </main>
  `;
}