# Qumcad

### A mutual-exclusion control tower for parallel AI agents — resurrected from an 1856 railway signal box.

Every agent intent is a lever. Every interlocking rule is a hard constraint. Conflicting intents are blocked *before* they execute, and an independent oracle proves the engine cannot be fooled.

**Kiroween 2026** · Resurrection category · Built with Kiro Spec-Driven Development

[Live demo](https://qumcad.vercel.app) · [Demo video](https://youtu.be/VJescAujaV8?si=jFlm-Qzn47btpEkT) · [Evidence Room](https://qumcad.vercel.app/#/evidence)

[![Qumcad demo thumbnail](https://img.youtube.com/vi/VJescAujaV8/hqdefault.jpg)](https://youtu.be/VJescAujaV8?si=jFlm-Qzn47btpEkT)

*Click the thumbnail to watch the demo.*


## Table of contents

1. [The problem](#the-problem)
2. [The solution](#the-solution)
3. [Quick links](#quick-links)
4. [Features](#features)
5. [How it works](#how-it-works)
6. [The interlocking engine](#the-interlocking-engine)
7. [The independent oracle](#the-independent-oracle)
8. [Property-based testing](#property-based-testing)
9. [The evidence](#the-evidence)
10. [Presets](#presets)
11. [Data model](#data-model)
12. [Project structure](#project-structure)
13. [Tech stack](#tech-stack)
14. [Getting started](#getting-started)
15. [Deploying to Vercel](#deploying-to-vercel)
16. [Verify it yourself](#verify-it-yourself)
17. [Kiro usage](#kiro-usage)
18. [Hackathon judging criteria](#hackathon-judging-criteria)
19. [Known limitations](#known-limitations)
20. [Roadmap](#roadmap)
21. [Acknowledgments](#acknowledgments)

---

## The problem

Modern software teams increasingly run multiple AI agents in parallel. One agent migrates a database schema, another updates a lockfile, a third deploys to production. Individually, each is safe. Run together against shared resources, they collide and the failures are silent:

- A migration runs against a schema another agent is rewriting.
- A deployment ships a lockfile that no longer matches the code.
- Two agents both believe they hold the same lock.

Traditional coordination — locks, queues, human review — is too coarse and too slow for agents that operate in seconds. A lock manager grants or denies at runtime; it cannot anticipate the interleavings of autonomous agents. The problem demands a mechanism that makes conflicting intents **impossible**, not merely discouraged.

## The solution

**Qumcad makes the conflicting state unreachable.**

In 1856, British railways faced an identical problem. Two signalmen could clear conflicting routes into the same junction, and trains would collide. Their solution was **mechanical interlocking**: iron bars and tappets that made pulling a conflicting lever *physically impossible*. The machine, not the operator, enforced the rule.

Qumcad applies that discipline to software:

1. Each **lever** is an agent intent — a schema migration, a lockfile update, a deployment.
2. Each **interlocking rule** is a hard constraint expressed in EARS format.
3. When a conflicting pull is attempted, the engine **blocks it** and returns the exact rule it violated.
4. An **independent oracle** asserts two correctness properties (P1, P2) against the physical state after every operation.
5. A **property-based test suite** generates random lever sequences, finds any conflict the engine misses, and shrinks it to a minimal counterexample.

The product gets sharper every time the suite runs, because the proof is reproducible by seed.

## Quick links

| Resource | Link |
|---|---|
| Live app | https://qumcad.vercel.app/ |
| Demo video | *(https://youtu.be/VJescAujaV8?si=jFlm-Qzn47btpEkT)* |
| Evidence Room | https://qumcad.vercel.app/#/evidence |
| Source code | https://github.com/Tihumlina/qumcad |
| Hackathon | Kiroween 2026 — Resurrection |

## Features

| Feature | What it does | Where |
|---|---|---|
| 8-lever interlocking frame | Each lever is an agent intent with a Tappet locking matrix | `#/frame` |
| Hard constraint blocking | Conflicting pulls are refused, not warned | `src/lib/interlocking.ts` |
| Independent topology oracle | Asserts P1 and P2 without reading the preset ID | `src/lib/topology-oracle.ts` |
| Property-based testing | fast-check generates unfiltered random sequences, asserts after every step | `src/lib/pbt-exorcist.ts` |
| Counterexample shrinking | Failures shrink to a minimal reproducible sequence with a seed | `pbt-evidence.txt` |
| Two presets | `STANDARD_SAFE` enforces every lock; `CURSED` removes one | `#/frame` |
| Live control tower | Status strip, preset toggle, safe/cursed sequence runs, lever heat strip | `#/console` |
| Track topology diagram | Visualises block occupancy and the junction-throat conflict | `#/frame` |
| Operation log with EARS links | Every blocked pull links to the rule it violated | `#/frame` → `#/docs` |
| Replay minimal counterexample | Re-executes the 6-step proof live on the lever frame | `#/evidence` |
| Shrink timeline | 11 → 9 → 8 → 7 → 6 steps, each removal described | `#/evidence` |
| Spec-to-code traces | Shows how each spec line produced a concrete code decision | `#/docs` |

## How it works

```mermaid
sequenceDiagram
    autonumber
    actor U as User / Agent
    participant E as Interlocking engine
    participant O as Independent oracle
    participant P as fast-check PBT

    U->>E: attemptPull(lever, preset)
    E->>E: check Tappet locking matrix
    alt dependency unmet
        E-->>U: { allowed: false, reason: "EARS-ILK-01: ..." }
    else dependency met
        E-->>U: { allowed: true }
        E->>O: evaluatePhysicalTopology(state)
        O-->>E: { p1Passed, p2Passed, violations }
    end

    Note over P,O: In CURSED preset, P generates random sequences,<br/>asserts P1/P2 after every step, and shrinks failures.
    P->>E: random lever operation sequence
    P->>O: assert after each step
    O-->>P: violation → shrink to minimal counterexample
```

**Design principle:** the oracle is never given the preset ID. It judges the physical state on its own terms, so a bug in the engine cannot hide behind a bug in the oracle.

## The interlocking engine

`src/lib/interlocking.ts` holds the state of eight levers and the Tappet locking matrix. For each lever, the matrix declares which other levers must be in what state before it can be pulled.

| Lever | Agent / resource | Role |
|---|---|---|
| `signal1` | Builder Agent | schema migration |
| `point2` | DB lock | shared resource |
| `fpl3` | Schema FPL | facing-point lock |
| `signal4` | Deployer Agent | deployment |
| `point5` | Deploy lock | shared resource |
| `fpl6` | Pipeline FPL | facing-point lock |
| `signal7` | Migrator Agent | data migration |
| `point8` | Migrate lock | shared resource |

`attemptPull(state, lever, preset)` returns `{ allowed: true }` or `{ allowed: false, reason: "EARS-ILK-01: ..." }`. `attemptRelease` applies the same logic to releases — a point an active signal depends on cannot be released.

## The independent oracle

`src/lib/topology-oracle.ts` exports a single function:

```typescript
evaluatePhysicalTopology(state: InterlockState): OracleResult
```

It takes **only** the lever state. It has no parameter for the preset ID and no access to the interlocking rules. It asserts two properties:

- **P1 — No conflicting routes:** no two active routes may occupy overlapping physical track blocks.
- **P2 — Signal/point lock integrity:** every cleared signal must have its points aligned and its FPL plunged.

This separation is what makes the property-based test meaningful. If the engine has a bug, the oracle does not share it.

## Property-based testing

`src/lib/pbt-exorcist.ts` uses fast-check to generate **unfiltered** random sequences of lever operations — any lever, any action, any length. After every single step it asks the oracle whether P1 and P2 still hold.

- In `STANDARD_SAFE`, no random sequence ever violates the oracle.
- In `CURSED`, fast-check eventually finds a sequence that clears both signals, then **shrinks** it: it removes operations one at a time, keeping only those necessary to reproduce the failure.

The shrinking is what produces the evidence. An 11-step counterexample collapses to six steps, and the seed makes it reproducible.

## The evidence

### STANDARD_SAFE — all runs pass

```json
{
  "runs": 2000,
  "numShrinks": 0,
  "seed": -1853336700,
  "failed": false
}
```

### CURSED_MISSING_CROSSOVER_LOCK — collision caught and shrunk

```json
{
  "runs": 850,
  "numShrinks": 5,
  "seed": 1801376230,
  "failed": true,
  "originalCounterexample": [
    { "leverId": "fpl3", "action": "PULL" },
    { "leverId": "signal7", "action": "PULL" },
    { "leverId": "point5", "action": "RELEASE" },
    { "leverId": "point5", "action": "PULL" },
    { "leverId": "fpl6", "action": "PULL" },
    { "leverId": "signal1", "action": "PULL" },
    { "leverId": "point2", "action": "PULL" },
    { "leverId": "fpl3", "action": "PULL" },
    { "leverId": "fpl6", "action": "PULL" },
    { "leverId": "signal1", "action": "PULL" },
    { "leverId": "signal4", "action": "PULL" }
  ],
  "minimalCounterexample": [
    { "leverId": "point5", "action": "PULL" },
    { "leverId": "point2", "action": "PULL" },
    { "leverId": "fpl3", "action": "PULL" },
    { "leverId": "fpl6", "action": "PULL" },
    { "leverId": "signal1", "action": "PULL" },
    { "leverId": "signal4", "action": "PULL" }
  ],
  "shrinkRatio": 1.8333333333333333,
  "violations": [
    "P1_NO_CONFLICTING_ROUTES: signal1 and signal4 are both cleared, occupying the shared junction-throat block"
  ],
  "finalState": {
    "signal1": "PULL",
    "point2": "PULL",
    "fpl3": "PULL",
    "signal4": "PULL",
    "point5": "PULL",
    "fpl6": "PULL",
    "signal7": "RELEASE",
    "point8": "RELEASE"
  }
}
```

The CURSED preset omits the crossover lock between `signal1` and `signal4`. fast-check discovers that both signals can be cleared simultaneously and shrinks an 11-step counterexample to a 6-step minimal sequence (1.83x reduction), collapsing a redundant `point5` release/pull pair along the way. Seed `1801376230` reproduces the failure exactly.

**Test suite:** 54 tests across 5 files, all passing.

| Suite | Tests | What it covers |
|---|---|---|
| `interlocking.test.ts` | 27 | Tappet matrix, presets, release guards, immutability |
| `topology-oracle.test.ts` | 8 | P1 and P2 on constructed states |
| `pbt-exorcist.test.ts` | 7 | PBT runs, shrink extraction, seed capture |
| `reachability.test.ts` | 6 | Every lever is reachable under STANDARD_SAFE |
| `dangerous-sequence.test.ts` | 6 | Hand-written hostile sequences |

## Presets

| Preset | Behaviour | Purpose |
|---|---|---|
| `STANDARD_SAFE` | Enforces every interlocking rule | Demonstration of correct behaviour |
| `CURSED_MISSING_CROSSOVER_LOCK` | Removes the crossover lock between `signal1` and `signal4`; every other rule stays in force | Fault injection — the bug fast-check finds |

The fault is narrow on purpose. It isolates one missing constraint so the property-based test can prove that exact gap.

## Data model

### Lever state

```typescript
type LeverState = 'PULL' | 'RELEASE';

type PresetId = 'STANDARD_SAFE' | 'CURSED_MISSING_CROSSOVER_LOCK';

interface InterlockState {
  signal1: LeverState;
  point2: LeverState;
  fpl3: LeverState;
  signal4: LeverState;
  point5: LeverState;
  fpl6: LeverState;
  signal7: LeverState;
  point8: LeverState;
}
```

### Oracle result

```typescript
interface OracleResult {
  p1Passed: boolean;
  p2Passed: boolean;
  violations: string[];
}
```

### Interlocking rule

```typescript
interface LockRule {
  lever: LeverId;
  requires: Partial<Record<LeverId, LeverState>>;
  earsRule: string;
}
```

## Project structure

```
qumcad/
├── .kiro/
│   ├── specs/qumcad/
│   │   ├── requirements.md     EARS-format interlocking rules
│   │   ├── design.md           Architecture + correctness properties P1/P2
│   │   └── tasks.md            Dependency-ordered plan with wave DAG
│   ├── steering/
│   │   ├── product.md          What Qumcad is and who it serves
│   │   ├── tech.md             Stack, constraints, oracle independence rule
│   │   └── structure.md        Strict modular boundaries
│   └── hooks/
│       └── pbt-on-save.json    Runs the property suite on save
├── public/
│   └── qumcad-icon.svg         Nav + favicon icon
├── src/
│   ├── lib/
│   │   ├── interlocking.ts     Lever state, Tappet matrix, presets
│   │   ├── topology-oracle.ts  Independent physical oracle (P1, P2)
│   │   └── pbt-exorcist.ts     fast-check property suite
│   ├── test/
│   │   ├── interlocking.test.ts
│   │   ├── topology-oracle.test.ts
│   │   ├── pbt-exorcist.test.ts
│   │   ├── reachability.test.ts
│   │   └── dangerous-sequence.test.ts
│   └── ui/
│       ├── main.ts             Hash router, nav, page transitions
│       ├── style.css           Design system + motion + responsive
│       └── pages/
│           ├── console.ts
│           ├── frame.ts
│           ├── evidence.ts
│           ├── doc.ts
│           └── about.ts
├── index.html
├── package.json
├── tsconfig.json
└── README.md
```

## Tech stack

| Layer | Technology |
|---|---|
| Language | TypeScript (strict, `verbatimModuleSyntax`) |
| UI | Vanilla TypeScript + Vite (no framework) |
| Test runner | Vitest |
| Property-based testing | fast-check |
| Routing | Hash routing (`#/console`, `#/frame`, …) |
| Hosting | Vercel |
| Development tool | Kiro IDE (Specs, Steering, Hooks) |

## Getting started

**Prerequisites:** Node.js 20 or newer.

```bash
git clone https://github.com/Tihumlina/qumcad.git
cd qumcad
npm install
```

Run the dev server:

```bash
npm run dev
```

Open the printed URL (usually `http://localhost:5173`). The console page loads by default.

Run the test suite:

```bash
npx vitest run
```

Run the property-based evidence and save it:

```bash
npx tsx -e "import { runPBT } from './src/lib/pbt-exorcist'; console.log(JSON.stringify(runPBT('STANDARD_SAFE'), null, 2)); console.log(JSON.stringify(runPBT('CURSED_MISSING_CROSSOVER_LOCK'), null, 2));" > pbt-evidence.txt
```

## Deploying to Vercel

1. Push the repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Vercel auto-detects Vite; keep the default build command (`vite build`) and output directory (`dist`).
4. Deploy. The production URL is ready immediately — no environment variables are required.

Qumcad uses hash routing, so no `vercel.json` rewrite rules are needed.

## Verify it yourself

| Check | How |
|---|---|
| Interlocking works | On `#/frame`, pull `signal1` before `point2` and `fpl3` — it is blocked with `EARS-ILK-01` |
| Crossover lock | Pull `signal1`, then try `signal4` — blocked by the crossover lock |
| CURSED fault | Switch to `CURSED`, pull the six-step sequence — junction-throat turns red, P1 violated |
| Oracle independence | Inspect `src/lib/topology-oracle.ts` — the function signature has no `presetId` |
| PBT evidence | Run the `tsx` command above and compare with the evidence section |
| Shrink reproducibility | Re-run with seed `1801376230` — the same 6-step counterexample appears |
| Replay | On `#/evidence`, click **Replay minimal counterexample** — the app replays it live |

## Kiro usage

Qumcad was built with Kiro's Spec-Driven Development workflow.

| Kiro feature | Where | What it did |
|---|---|---|
| Specs | `.kiro/specs/qumcad/` | Requirements in EARS format, design with P1/P2, task plan with wave DAG |
| Steering | `.kiro/steering/` | Persistent context: product, stack constraints, module boundaries |
| Hooks | `.kiro/hooks/pbt-on-save.json` | Runs `npx vitest run src/lib` on every save under `src/lib/` |

**Spec-to-code traces:**

- `tech.md` — *"The oracle must never receive or read `presetId`"* → `evaluatePhysicalTopology(state: InterlockState)` signature, with no preset parameter.
- `EARS-ILK-01` — *"WHEN Signal #1 is requested to CLEAR, THE SYSTEM SHALL require Point #2 to be PULL and FPL #3 to be PULL"* → `STANDARD_SAFE_RULES` entry for `signal1`, plus the matching unit test.
- `design.md Property 1` — *"no two active routes may occupy overlapping physical track blocks"* → `P1_NO_CONFLICTING_ROUTES` check in the oracle, plus the stepwise fast-check assertion.

## Hackathon judging criteria

| Criterion | Weight | How Qumcad addresses it |
|---|---|---|
| Potential Impact | 20% | Solves a real, current problem: parallel AI agents colliding on shared resources |
| Technological Implementation | 20% | Independent oracle, property-based testing with shrinking, deep Kiro usage (Specs + Steering + Hooks) |
| Design | 20% | Five-page product experience, responsive layout, motion system, live replay |
| Innovation / Idea | 20% | Victorian mechanical interlocking resurrected for AI agents — technically grounded, not costume |
| Presentation | 20% | Demo video, live app, README, Evidence Room, spec-to-code traces |

**Category:** Resurrection.

## Known limitations

| Limitation | Detail |
|---|---|
| Abstract levers | Levers map to agent intents conceptually; there is no live integration with a real agent runtime yet |
| Two presets only | `STANDARD_SAFE` and `CURSED` — no user-defined rule sets |
| Small frame | Eight levers is enough to demonstrate the concept but not a production topology |
| Browser-only | No server-side persistence; state resets on refresh |
| PBT run time | The CURSED suite runs ~850 iterations before failure; a larger `numRuns` would take longer |

## Roadmap

| Item | Status |
|---|---|
| 8-lever interlocking engine with Tappet matrix | Done |
| Independent topology oracle (P1, P2) | Done |
| fast-check property suite with shrinking | Done |
| Five-page UI with live replay | Done |
| Kiro Specs + Steering + Hooks | Done |
| Live agent runtime integration | Next |
| User-defined interlocking rules | Next |
| Server-side state persistence | Next |
| WebSocket-driven multi-agent demo | Planned |
| Exportable counterexample reports | Planned |

## Acknowledgments

Built for **Kiroween 2026**, Resurrection category.

Thanks to the Kiro team for the Spec-Driven Development workflow, and to the fast-check maintainers for a shrinker that produces genuinely minimal counterexamples.

**Qumcad** · Make conflicting intents impossible.

Built by TIHLUMINA · (https://github.com/Tihlumina)
