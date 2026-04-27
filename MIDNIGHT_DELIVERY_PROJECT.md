# The Midnight Delivery
### AI Lab Project — CSE, KUET
**Year:** 3rd | **Semester:** 2nd | **Date:** 2026

---

## Team

| Member | Roll | Responsibility |
|---|---|---|
| Dip Shekhor Datta | 2107047 | Project setup, core engine, Delivery AI (Agent A) |
| Arafat Islam | 2107044 | Obstacle AI (Agent B), UI, styling, integration |

---

## Project Overview

The Midnight Delivery is a turn-based, 2-agent AI strategy game built as a
single HTML file with plain JavaScript and CSS. Two AI agents compete on a
12×12 city grid. Agent A (Delivery AI) must carry a package from start to
goal before the timer runs out. Agent B (Obstacle AI) actively blocks Agent A
by placing obstacles, consuming resources, and repositioning strategically.

The project demonstrates two classical AI techniques:
- **Minimax with Alpha-Beta Pruning** — controls Agent A (Dip's part)
- **Fuzzy Logic** — controls Agent B (Arafat's part)

---

## Repository Structure

```
midnight-delivery/
│
├── index.html                  ← Final assembled game (both members merge here)
│
├── README.md                   ← Project description and how to run
│
├── docs/
│   ├── MIDNIGHT_DELIVERY_PROJECT.md   ← This file (full project brief)
│   ├── gameplay.md             ← Gameplay rules and mechanics
│   └── ai-design.md            ← AI algorithm design notes
│
├── src/
│   ├── config.js               ← Game constants (Dip)
│   ├── gamestate.js            ← State object and initialization (Dip)
│   ├── mapengine.js            ← Grid generation and pathfinding utils (Dip)
│   ├── priorityqueue.js        ← Min-heap for A* (Dip)
│   ├── delivery-ai.js          ← Agent A: A*, IDDFS, Minimax, Alpha-Beta (Dip)
│   ├── obstacle-ai.js          ← Agent B: Fuzzy Logic engine (Arafat)
│   ├── gameloop.js             ← Turn manager, win/lose detection (Arafat)
│   └── ui-renderer.js          ← Grid drawing, panels, log (Arafat)
│
├── styles/
│   └── main.css                ← All styling (Arafat)
│
└── assets/
    └── (any icons or fonts if needed)
```

> **Note for submission:** The final `index.html` is a self-contained
> single-file version where all JS and CSS are inlined. The `src/` and
> `styles/` folders exist so that GitHub shows individual contributions
> clearly per file per member.

---

## Contribution Split

### Dip Shekhor Datta (2107047) — Phase 1 + Agent A

```
src/config.js           Game-wide constants
src/gamestate.js        State initialization and reset
src/mapengine.js        Grid generation, BFS, adjacency, move costs
src/priorityqueue.js    Min-heap data structure for A*
src/delivery-ai.js      A* pathfinding
                        IDDFS replanning fallback
                        Minimax algorithm
                        Alpha-Beta Pruning
                        agentADecide() main function
docs/ai-design.md       Algorithm design documentation (Agent A section)
README.md               Project description
```

### Arafat Islam (2107044) — Agent B + UI + Integration

```
src/obstacle-ai.js      Fuzzy membership functions
                        Fuzzy rule evaluation
                        Centroid defuzzification
                        Obstacle placement strategy
                        FIFO queue management
                        agentBDecide() main function
src/gameloop.js         Turn structure
                        Win/lose detection
                        Obstacle expiry
                        Speed control
src/ui-renderer.js      Grid rendering
                        Agent panels (energy bars, token counts)
                        Decision log
                        Win/lose overlay
styles/main.css         Full visual design and color system
docs/ai-design.md       Algorithm design documentation (Agent B section)
index.html              Final assembly of all modules into one file
```

---

## Build Phases

### Phase 1 — Foundation (Dip)
> **Files:** `config.js`, `gamestate.js`, `mapengine.js`, `priorityqueue.js`

Sets up everything the game depends on. Must be completed first so Arafat
can build on a working state and grid.

**Deliverables:**
- `CONFIG` object with all game constants
- `initGameState()` returning a complete fresh state
- `generateGrid()` with walls, slow roads, fast roads randomly placed
- `bfsValidate()` confirming a valid path exists before game starts
- `getNeighbors()` returning legal adjacent cells
- `moveCost()` returning energy cost per cell type
- `PriorityQueue` min-heap class

**Test:** Run `bfsValidate()` on a generated grid and log the path to console.
Confirm start and goal are always connected.

---

### Phase 2 — Delivery AI (Dip)
> **File:** `delivery-ai.js`

The core AI for Agent A. Built on top of Phase 1 utilities.

**Deliverables:**
- `astar(start, goal, grid)` — returns path array and total cost
- `iddfs(start, goal, grid)` — fallback replanner when A* finds no path
- `minimax(state, depth, alpha, beta, isMaximizing)` — returns best score
- `evaluate(state)` — heuristic scoring function
- `getLegalActionsA(state)` — returns all valid actions for Agent A
- `simulate(state, action, agent)` — returns new state after action
- `agentADecide(state)` — master function returning chosen action + reasoning

**Test:** Run Agent A alone on a static grid with no Agent B. Confirm it
reaches the goal every time using A* and Minimax.

---

### Phase 3 — Obstacle AI (Arafat)
> **File:** `obstacle-ai.js`

Fuzzy Logic engine for Agent B. Built in parallel with Phase 2.

**Deliverables:**
- Membership functions for all 4 fuzzy inputs
- Rule base (8 rules minimum)
- Centroid defuzzification producing urgency value 0.0–1.0
- `getBestObstaclePlacement(state, type)` — finds best cell to place obstacle
- `addObstacle(obstacle, state)` — enforces FIFO queue (max 3)
- `getLegalActionsB(state)` — returns valid actions for Agent B
- `agentBDecide(state)` — master function returning chosen action + reasoning

**Test:** Run Agent B's fuzzy engine with hardcoded inputs and verify urgency
output matches expected rule outcomes.

---

### Phase 4 — Game Loop + UI (Arafat)
> **Files:** `gameloop.js`, `ui-renderer.js`, `main.css`

Wires both AIs together and renders everything.

**Deliverables:**
- `runTurn()` — calls both AI decide functions, executes actions, checks
  win/lose, decrements timer, expires obstacles, calls render
- `startGame()` and `restartGame()`
- `setInterval` loop controlled by speed slider
- `renderGrid(state)` — updates all cell div classes
- `renderPanels(state)` — updates energy bars, token counts, action text,
  minimax stats, fuzzy values
- `renderLog(entry)` — prepends turn entry to decision log
- Win/lose overlay with restart prompt
- Full visual styling using the color system below

---

### Phase 5 — Integration and Polish (Both)
> **File:** `index.html`

Both members inline their modules into one final HTML file. Test together,
balance difficulty, fix edge cases.

**Checklist:**
- [ ] Agent A always finds a path unless truly blocked
- [ ] IDDFS triggers when A* fails and finds alternate route
- [ ] Alpha-Beta cut count shown correctly in UI
- [ ] Fuzzy membership values shown live in Agent B panel
- [ ] Obstacles expire after correct number of turns
- [ ] FIFO queue removes oldest obstacle when 4th is placed
- [ ] Energy cannot go below 0
- [ ] Agent A cannot move if energy is 0
- [ ] Agent B cannot place if tokens are 0
- [ ] Speed slider changes turn interval correctly
- [ ] Restart generates a new random map
- [ ] Decision log scrolls and shows last 10 entries

---

## Game State Object

```javascript
const GameState = {
  grid: [],                   // 12x12 array of cell type strings
  agentA: {
    position: { row: 0, col: 0 },
    energy: 20,
    obstacleTokens: 3
  },
  agentB: {
    position: { row: 11, col: 11 },
    energy: 15,
    obstacleTokens: 5
  },
  activeObstacles: [],        // max 3, FIFO — { type, row, col, turnsLeft, placedAtTurn }
  turnsRemaining: 60,
  currentTurn: 0,
  phase: 'A',                 // 'A' or 'B'
  goal: { row: 10, col: 10 },
  start: { row: 1, col: 1 },
  gameOver: false,
  winner: null,
  lastActionA: null,
  lastActionB: null,
  prunedBranches: 0,
  aStarCost: 0,
  fuzzyValues: {}
};
```

---

## Grid Cell Types

| Cell Type | Description | Movement Cost |
|---|---|---|
| `'empty'` | Normal road | 1 energy |
| `'slow'` | Congested road | 2 energy |
| `'fast'` | Clear road | 1 energy (scores as 0.5) |
| `'wall'` | Permanent building | Impassable |
| `'roadblock'` | Agent B obstacle | Impassable, lasts 5 turns |
| `'trafficjam'` | Agent B obstacle | +2 energy penalty, lasts 8 turns |
| `'start'` | Agent A spawn | 0 |
| `'goal'` | Destination | 0 |

---

## Turn Structure

```
HALF-TURN A:
  agentADecide(state)
    → runs A* to find current path
    → generates legal actions: Move | Boost | Wait | RemoveObstacle
    → runs Minimax depth 3 with Alpha-Beta
    → returns best action + reasoning string
  Execute action → update position, energy, tokens, grid
  Check win: if agentA.position === goal → AGENT A WINS

HALF-TURN B:
  agentBDecide(state)
    → computes fuzzy inputs
    → applies 8 fuzzy rules
    → defuzzifies to urgency value
    → maps urgency to action: PlaceRoadblock | PlaceTrafficJam | Reposition | Wait
    → returns action + reasoning string
  Execute action → update position, energy, tokens, grid, obstacles
  Enforce FIFO: if activeObstacles.length > 3 → remove oldest

END OF ROUND:
  currentTurn++
  turnsRemaining--
  Decrement turnsLeft on all activeObstacles
  Remove obstacles where turnsLeft <= 0
  Append to decision log
  Check lose: if turnsRemaining === 0 → AGENT B WINS
```

---

## Resource Rules

### Agent A

| Action | Energy Cost | Token Cost | Notes |
|---|---|---|---|
| Move (empty/fast) | -1 | — | Standard |
| Move (slow) | -2 | — | Congested tile |
| Move (trafficjam) | -3 | — | Obstacle penalty |
| Boost | -4 | — | Moves 2 cells along best path |
| Wait | +3 | — | Recover energy |
| Remove obstacle | -2 | -2 tokens | Clears adjacent roadblock or trafficjam |
| Energy minimum | 0 | — | Cannot go below zero |
| Cannot move if | energy = 0 | — | Must wait |

### Agent B

| Action | Energy Cost | Token Cost | Notes |
|---|---|---|---|
| Place Roadblock | — | -2 | Impassable, 5 turns, within 4-cell range |
| Place Traffic Jam | — | -1 | Slow, 8 turns, within 4-cell range |
| Reposition | -1 | — | Move one cell toward A's path |
| Wait | +3 | — | Recover energy |
| Cannot place if | — | tokens = 0 | Must reposition or wait |

---

## Agent A — Delivery AI (Dip's Implementation)

### Algorithms

1. **A\*** — runs every turn, finds optimal path from current position to goal
2. **Minimax + Alpha-Beta Pruning** — selects best action assuming B plays optimally
3. **IDDFS** — triggers only when A\* returns null (path fully blocked)

### Evaluation Function

```javascript
function evaluate(state) {
  const distA = astar(state.agentA.position, state.goal, state.grid)?.cost ?? 999;
  const distB = astar(state.agentB.position, state.goal, state.grid)?.cost ?? 999;

  let score = 0;
  score += (distB - distA) * 3;           // path advantage over B
  score += state.agentA.energy * 0.5;     // energy buffer value
  score -= obstaclesOnPath(state) * 2.5;  // threat on current path
  score += state.turnsRemaining * 0.2;    // urgency factor
  score -= (state.agentA.obstacleTokens === 0 ? 2 : 0); // token risk

  return score;
}
```

### Alpha-Beta Skeleton

```javascript
function minimax(state, depth, alpha, beta, isMaximizing) {
  if (depth === 0 || state.gameOver) return evaluate(state);

  if (isMaximizing) {
    let maxScore = -Infinity;
    for (const action of getLegalActionsA(state)) {
      const newState = simulate(state, action, 'A');
      const score = minimax(newState, depth - 1, alpha, beta, false);
      maxScore = Math.max(maxScore, score);
      alpha = Math.max(alpha, score);
      if (beta <= alpha) { prunedBranches++; break; }
    }
    return maxScore;
  } else {
    let minScore = Infinity;
    for (const action of getLegalActionsB(state)) {
      const newState = simulate(state, action, 'B');
      const score = minimax(newState, depth - 1, alpha, beta, true);
      minScore = Math.min(minScore, score);
      beta = Math.min(beta, score);
      if (beta <= alpha) { prunedBranches++; break; }
    }
    return minScore;
  }
}
```

### A\* Skeleton

```javascript
function astar(start, goal, grid) {
  const open = new PriorityQueue();
  open.push({ pos: start, g: 0, f: manhattan(start, goal), parent: null });
  const visited = new Map();

  while (!open.isEmpty()) {
    const current = open.pop();
    if (posEqual(current.pos, goal)) return { path: reconstruct(current), cost: current.g };

    for (const neighbor of getNeighbors(current.pos, grid)) {
      const g = current.g + moveCost(neighbor.type);
      const f = g + manhattan(neighbor.pos, goal);
      const key = `${neighbor.pos.row},${neighbor.pos.col}`;
      if (!visited.has(key) || g < visited.get(key)) {
        visited.set(key, g);
        open.push({ pos: neighbor.pos, g, f, parent: current });
      }
    }
  }
  return null; // no path → IDDFS fallback
}
```

### IDDFS Skeleton

```javascript
function iddfs(start, goal, grid) {
  for (let depth = 1; depth <= 50; depth++) {
    const result = dls(start, goal, depth, grid, []);
    if (result) return result;
  }
  return null;
}

function dls(pos, goal, limit, grid, visited) {
  if (posEqual(pos, goal)) return [pos];
  if (limit === 0) return null;
  for (const neighbor of getNeighbors(pos, grid)) {
    const key = `${neighbor.pos.row},${neighbor.pos.col}`;
    if (!visited.includes(key)) {
      const result = dls(neighbor.pos, goal, limit - 1, grid, [...visited, key]);
      if (result) return [pos, ...result];
    }
  }
  return null;
}
```

---

## Agent B — Obstacle AI (Arafat's Implementation)

### Algorithm: Fuzzy Logic

**Step 1 — Fuzzify Inputs (4 variables)**

```
agentA_distance_to_goal   → Near | Medium | Far
time_remaining            → Low | Medium | High
agentA_energy             → Low | Medium | High
path_pressure             → Low | High
```

**Step 2 — Membership Functions**

```javascript
function triangle(x, a, b, c) {
  if (x <= a || x >= c) return 0;
  if (x <= b) return (x - a) / (b - a);
  return (c - x) / (c - b);
}

function trapezoid(x, a, b, c, d) {
  if (x <= a || x >= d) return 0;
  if (x >= b && x <= c) return 1;
  if (x < b) return (x - a) / (b - a);
  return (d - x) / (d - c);
}

function fuzzifyDistance(d) {
  return {
    near:   trapezoid(d, 0, 0, 3, 5),
    medium: triangle(d, 3, 6, 9),
    far:    trapezoid(d, 7, 9, 12, 12)
  };
}

function fuzzifyTime(t) {
  return {
    low:    trapezoid(t, 0, 0, 15, 25),
    medium: triangle(t, 15, 30, 45),
    high:   trapezoid(t, 35, 45, 60, 60)
  };
}

function fuzzifyEnergy(e) {
  return {
    low:    trapezoid(e, 0, 0, 5, 9),
    medium: triangle(e, 5, 12, 16),
    high:   trapezoid(e, 12, 16, 20, 20)
  };
}
```

**Step 3 — Fuzzy Rules (8 rules)**

```javascript
// Each rule returns a { label, strength } object
function applyRules(dist, time, energy, pressure) {
  return [
    { label: 'VeryHigh', strength: Math.min(dist.near,   time.low)             }, // Rule 1
    { label: 'High',     strength: Math.min(dist.near,   time.medium)          }, // Rule 2
    { label: 'Medium',   strength: Math.min(dist.near,   time.high)            }, // Rule 3
    { label: 'High',     strength: Math.min(dist.medium, time.low)             }, // Rule 4
    { label: 'Low',      strength: Math.min(dist.medium, energy.low)           }, // Rule 5
    { label: 'VeryLow',  strength: Math.min(dist.far,    time.high)            }, // Rule 6
    { label: 'Low',      strength: pressure.high                               }, // Rule 7
    { label: 'VeryHigh', strength: Math.min(dist.near,   pressure.low)        }, // Rule 8
  ];
}
```

**Step 4 — Defuzzification (Centroid Method)**

```javascript
// Urgency output universe: 0.0 to 1.0
// VeryHigh center: 0.9 | High: 0.7 | Medium: 0.5 | Low: 0.3 | VeryLow: 0.1

function defuzzify(rules) {
  const centers = { VeryHigh: 0.9, High: 0.7, Medium: 0.5, Low: 0.3, VeryLow: 0.1 };
  let num = 0, den = 0;
  for (const rule of rules) {
    num += centers[rule.label] * rule.strength;
    den += rule.strength;
  }
  return den === 0 ? 0.5 : num / den;
}
```

**Step 5 — Action Decision**

```javascript
function agentBDecide(state) {
  const dist    = fuzzifyDistance(manhattan(state.agentA.position, state.goal));
  const time    = fuzzifyTime(state.turnsRemaining);
  const energy  = fuzzifyEnergy(state.agentA.energy);
  const pressure = { low: obstaclesOnPath(state) === 0 ? 1 : 0,
                     high: obstaclesOnPath(state) >= 1 ? 1 : 0 };

  const rules   = applyRules(dist, time, energy, pressure);
  const urgency = defuzzify(rules);

  let action;
  if (urgency >= 0.8 && state.agentB.obstacleTokens >= 2) action = 'placeRoadblock';
  else if (urgency >= 0.6 && state.agentB.obstacleTokens >= 1) action = 'placeTrafficJam';
  else if (urgency >= 0.4 && state.agentB.energy >= 1)         action = 'reposition';
  else                                                          action = 'wait';

  return {
    action,
    urgency,
    fuzzyValues: { dist, time, energy, pressure },
    reasoning: `Urgency=${urgency.toFixed(2)} → ${action}`
  };
}
```

**Step 6 — Obstacle Placement (FIFO Queue)**

```javascript
function addObstacle(obstacle, state) {
  if (state.activeObstacles.length >= CONFIG.MAX_OBSTACLES) {
    const oldest = state.activeObstacles.shift();
    state.grid[oldest.row][oldest.col] = 'empty';
  }
  state.activeObstacles.push(obstacle);
  state.grid[obstacle.row][obstacle.col] = obstacle.type;
}
```

---

## CONFIG Constants

```javascript
const CONFIG = {
  GRID_SIZE:                12,
  TOTAL_TURNS:              60,
  AGENT_A_ENERGY_START:     20,
  AGENT_B_ENERGY_START:     15,
  AGENT_A_TOKENS_START:     3,
  AGENT_B_TOKENS_START:     5,
  ENERGY_MOVE_EMPTY:        1,
  ENERGY_MOVE_SLOW:         2,
  ENERGY_MOVE_TRAFFICJAM:   3,
  ENERGY_BOOST:             4,
  ENERGY_WAIT_GAIN:         3,
  ENERGY_REMOVE_OBSTACLE:   2,
  TOKENS_ROADBLOCK_COST:    2,
  TOKENS_TRAFFICJAM_COST:   1,
  ROADBLOCK_DURATION:       5,
  TRAFFICJAM_DURATION:      8,
  MAX_OBSTACLES:            3,
  AGENT_B_PLACEMENT_RANGE:  4,
  MINIMAX_DEPTH:            3,
  WALL_DENSITY:             0.18,
  SLOW_DENSITY:             0.15,
  FAST_DENSITY:             0.12,
  TURN_INTERVAL_MS:         700,
  CELL_SIZE_PX:             48
};
```

---

## Color Design System

```css
--bg:             #0a0a1a;   /* deep midnight navy — page background      */
--cell-empty:     #1a1a2e;   /* dark blue-grey — normal road              */
--cell-slow:      #16213e;   /* darker blue — congested road              */
--cell-fast:      #1f3a5f;   /* brighter blue — fast road                 */
--cell-wall:      #2d2d44;   /* grey-purple — building                    */
--cell-roadblock: #e63946;   /* strong red — impassable obstacle          */
--cell-trafficjam:#f4a261;   /* amber orange — slow obstacle              */
--cell-goal:      #2d6a4f;   /* deep green — destination (add pulse glow) */
--agent-a:        #ffd700;   /* gold — delivery agent circle              */
--agent-b:        #4cc9f0;   /* cyan — obstacle agent circle              */
--panel-bg:       #12122a;   /* slightly lighter than bg — side panels    */
--panel-border:   #2a2a4a;   /* subtle border                             */
--text-primary:   #e0e0ff;   /* cool white — main text                    */
--text-secondary: #8888aa;   /* muted blue-grey — labels                  */
--accent:         #7b2ff7;   /* purple — highlights, active states        */
--log-bg:         #0d0d1f;   /* darkest — decision log background         */
--energy-bar:     #06d6a0;   /* teal — energy fill                        */
--token-bar:      #f72585;   /* pink — token fill                         */
```

---

## UI Layout

```
┌─────────────────────────────────────────────────────────────────┐
│              THE MIDNIGHT DELIVERY                              │
│           Turn: 12 / 60   |   Phase: Agent A                  │
├─────────────────────────┬───────────────────────────────────────┤
│                         │  ┌─ AGENT A — Delivery ────────────┐ │
│                         │  │ Energy  ████████░░  18 / 20     │ │
│                         │  │ Tokens  ███  3 / 3              │ │
│    12 × 12 CITY GRID    │  │ Action  Boost → (7, 4)          │ │
│                         │  │ Minimax depth=3   cuts=14       │ │
│   🟡  Agent A            │  │ A* cost to goal: 7 cells        │ │
│   🔵  Agent B            │  └─────────────────────────────────┘ │
│   🟢  Goal               │                                      │
│   🔴  Roadblock          │  ┌─ AGENT B — Obstacle ───────────┐ │
│   🟠  Traffic Jam        │  │ Energy  ██████░░░  12 / 15     │ │
│   ░░  Slow Road          │  │ Tokens  ████  4 / 5            │ │
│   ██  Wall               │  │ Action  Roadblock → (6, 5)     │ │
│                         │  │ Urgency 0.82  VERY HIGH         │ │
│                         │  │ Near=0.90  Time=0.60            │ │
│                         │  │ Energy=0.30  Pressure=0.10      │ │
│                         │  └─────────────────────────────────┘ │
│                         │                                      │
│                         │  Speed  [●────────]                  │
│                         │  [▶ Start]  [↺ Restart]             │
├─────────────────────────┴───────────────────────────────────────┤
│  DECISION LOG                                                   │
│  [T12-A] Boost used. A* 9→6. Alpha-Beta cuts: 14.             │
│  [T12-B] Roadblock at (6,5). Urgency=0.82. Near=0.90.        │
│  [T11-A] Moved right. Path clear. Energy: 19→18.             │
│  [T11-B] Waited. Urgency=0.31. Agent A far from goal.        │
└─────────────────────────────────────────────────────────────────┘
```

---

## GitHub Workflow for Collaboration

### Setup (Dip does this first)

```bash
# Dip creates the repo
git init midnight-delivery
cd midnight-delivery
git checkout -b main

# Create folder structure
mkdir src styles docs assets
touch index.html README.md
touch src/config.js src/gamestate.js src/mapengine.js
touch src/priorityqueue.js src/delivery-ai.js
touch src/obstacle-ai.js src/gameloop.js src/ui-renderer.js
touch styles/main.css
touch docs/gameplay.md docs/ai-design.md

git add .
git commit -m "chore: initial project structure"
git push origin main

# Invite Arafat as collaborator on GitHub
```

### Branching Strategy

```bash
# Dip works on his branch
git checkout -b feature/core-engine
# ... build config, gamestate, mapengine, priorityqueue
git commit -m "feat: add CONFIG constants and game state initialization"
git commit -m "feat: add grid generation with wall/slow/fast placement"
git commit -m "feat: add BFS validation and neighbor utilities"
git push origin feature/core-engine

git checkout -b feature/delivery-ai
# ... build astar, iddfs, minimax, alpha-beta
git commit -m "feat: implement A* pathfinding with priority queue"
git commit -m "feat: implement IDDFS fallback replanner"
git commit -m "feat: implement Minimax with Alpha-Beta pruning"
git commit -m "feat: wire agentADecide() master function"
git push origin feature/delivery-ai

# Arafat works on his branches
git checkout -b feature/obstacle-ai
# ... build fuzzy logic engine
git commit -m "feat: add fuzzy membership functions for all 4 inputs"
git commit -m "feat: implement 8 fuzzy rules and centroid defuzzification"
git commit -m "feat: add obstacle placement strategy and FIFO queue"
git commit -m "feat: wire agentBDecide() master function"
git push origin feature/obstacle-ai

git checkout -b feature/ui-and-gameloop
# ... build renderer, loop, css
git commit -m "feat: add game loop with turn management and win/lose detection"
git commit -m "feat: add grid renderer and cell class updates"
git commit -m "feat: add agent panels with energy bars and fuzzy value display"
git commit -m "feat: add decision log and speed slider"
git commit -m "style: implement midnight city color theme"
git push origin feature/ui-and-gameloop

# Both merge to main after review
git checkout main
git merge feature/core-engine
git merge feature/delivery-ai
# Arafat merges his
git merge feature/obstacle-ai
git merge feature/ui-and-gameloop

# Final integration commit
git commit -m "chore: assemble final index.html from all modules"
```

### Commit Message Conventions

```
feat:   new feature added
fix:    bug fixed
style:  CSS or visual changes
docs:   documentation updates
chore:  setup, config, build tasks
test:   testing and balancing
```

---

## What to Show Professors in the Demo

1. **Slow down the speed slider** — watch each turn individually
2. **Decision log** — both AIs explain every decision in plain English
3. **Alpha-Beta cut count** — proves pruning is actually reducing computation
4. **Live fuzzy values** — Near=0.9, Time=0.6 etc. updating each turn
5. **FIFO queue in action** — watch oldest obstacle disappear when 4th is placed
6. **IDDFS triggering** — block A\*'s path completely and watch Agent A replan
7. **Full speed run** — let a game play out then restart for a new random map
8. **Energy drain** — show Agent A forced to wait when energy gets critical

---

## Instructions for New Conversation

Paste this file and say:

> "Build the complete single HTML file game based on this specification.
> Start with Phase 1: create the HTML skeleton, CSS with the color system,
> and the four Phase 1 files (config, gamestate, mapengine, priorityqueue).
> Use all CONFIG constants and color variables exactly as defined.
> Do not simplify or change the design."

Then continue phase by phase. Each phase is self-contained and testable
before moving on to the next.
