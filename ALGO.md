# Algorithm Walkthrough

This file explains how each agent's algorithm works in the current modular `src/` implementation.

The two agents do not use the same kind of intelligence:

- Agent A uses graph search and adversarial search.
- Agent B uses fuzzy logic for urgency, then heuristic search for obstacle placement and short-range movement.

## 1. Agent A: Pathfinding + Minimax

Agent A is the delivery agent. Its job is to reach the goal before time runs out.

Its decision process is not just "follow the shortest path." It does three layers of work:

1. find a route
2. generate legal actions
3. search future turns with minimax

## 2. Agent A Route Search

### A* is the primary route finder

Agent A starts each turn by calling `astar(start, goal, grid)`.

What A* is doing here:

- It treats each passable tile as a node.
- It expands neighbors in four directions only: up, down, left, right.
- It never walks into `wall` or `roadblock`.
- It can walk into `empty`, `fast`, `slow`, `trafficjam`, `start`, and `goal`.

For each candidate cell, A* computes:

- `g`: real travel cost from Agent A's current position to that cell
- `h`: Manhattan distance from that cell to the goal
- `f = g + h`

The search always pops the node with the lowest `f` from the priority queue first.

### Why A* matters in this game

A* is not used only for movement. It affects several later decisions:

- it provides the current best route to the goal
- it provides the current route cost shown in the UI
- it gives Agent A a path for `boost`
- it gives minimax a distance estimate during evaluation
- it gives Agent B a route to attack

### Actual movement cost model

In the `src/` code, A* uses these costs:

- `empty`: `1`
- `fast`: `1`
- `slow`: `2`
- `trafficjam`: `3`
- `start`: `0`
- `goal`: `0`

Important note:

- `fast` tiles are visually marked as special, but in this code they do not reduce path cost below `1`.

### If A* cannot find a route

Agent A falls back to `iddfs(start, goal, grid)`.

That fallback means:

- it tries depth limit `1`, then `2`, then `3`, up to `50`
- each depth attempt uses recursive depth-limited search
- it returns the first valid path it discovers

This fallback is less cost-aware than A*. It is a reachability backup, not an optimal weighted-path solver.

## 3. Agent A Legal Action Search

After route search, Agent A builds the set of legal actions with `getLegalActionsA(state)`.

The algorithm checks four action families.

### Move

For each passable adjacent tile:

1. read the destination type
2. compute `moveCost(type)`
3. if Agent A has enough energy, add a `move` action

This means Agent A does not blindly move along the A* route. It considers every legal adjacent move as a branch in minimax.

### Boost

If Agent A has at least `4` energy and the current route has enough length:

- the algorithm adds a `boost` action
- the boost uses the computed path and jumps two route steps ahead

In practice, `boost` is a search branch that asks:

- is paying a large immediate energy cost worth gaining position now?

### Remove Obstacle

If Agent A has enough energy and obstacle tokens:

- it checks the four adjacent cells
- if any adjacent cell contains `roadblock` or `trafficjam`, it adds a `removeObstacle` branch

This is important because Agent A's search is not purely navigational. It also considers editing the board state.

### Wait

`wait` is always legal.

That gives minimax one more strategic option:

- do nothing now and recover energy for later turns

## 4. Agent A Minimax Search

Once the legal actions are known, Agent A runs minimax with alpha-beta pruning.

This is the main "thinking ahead" algorithm.

### What minimax assumes

Minimax models the game as alternating turns:

- maximizing player: Agent A
- minimizing player: Agent B

Agent A assumes:

- "I will choose the action that maximizes my long-term score."
- "Then Agent B will choose the reply that minimizes my long-term score."

### Search depth

The configured depth is `3`.

At the root of `agentADecide(state)`:

1. try one candidate action for Agent A
2. simulate the board after that action
3. call minimax on the resulting state with depth `2`

So the tree effectively explores future alternating A/B decisions for a short horizon.

### How simulation works

Each hypothetical branch uses:

- `cloneState(state)` to copy the full game state
- `applyAgentAAction(...)` or `applyAgentBAction(...)` to mutate the clone

That means minimax is not reasoning abstractly. It is testing the same state transition rules used by the real game loop.

### Terminal conditions

Minimax stops when:

- `depth === 0`, or
- the simulated state is already game over

At that point it calls `evaluate(state)`.

## 5. Agent A Evaluation Function

The evaluation function converts a simulated state into a single score.

Higher score is better for Agent A.

The score is built from these terms:

- `(distB - distA) * 3`
- `agentA.energy * 0.5`
- `- obstaclesOnPath(...) * 2.5`
- `+ turnsRemaining * 0.2`
- `- 2` if Agent A has no obstacle tokens
- `+ 1000` if Agent A already reached goal
- `- 1000` if time is over

### What that means in action

`distA`

- shorter A* path cost from Agent A to goal is good

`distB`

- larger A* path cost from Agent B to goal increases the score
- this does not mean Agent B is trying to reach the goal
- it just means the evaluator prefers states where Agent B is less centrally positioned on the board

`obstaclesOnPath`

- if roadblocks or traffic jams lie directly on Agent A's current best route, the score drops

`energy`

- Agent A prefers states where it still has resources to move, boost, or clear obstacles

### Why this matters

The chosen move is not necessarily the cheapest move right now.

Agent A may choose a move that:

- keeps future options open
- avoids a likely block next turn
- preserves energy
- reduces route pressure even if the immediate step looks longer

## 6. Agent A Alpha-Beta Pruning

Minimax uses alpha-beta pruning to cut off branches that cannot improve the final answer.

Definitions:

- `alpha`: the best score Agent A can already guarantee
- `beta`: the best score Agent B can already force

When `beta <= alpha`:

- the remaining branch cannot change the decision
- the algorithm stops exploring that branch

The code counts these cutoffs in `tracker.count`, which is later shown in the UI as the prune count.

### Practical effect

Without pruning, Agent A would simulate every possible action sequence at depth 3.

With pruning:

- obviously bad future branches are skipped
- the search runs faster
- the decision still matches minimax's logic

## 7. Agent A Full Turn Example

A typical Agent A turn looks like this:

1. Read current grid, including temporary obstacles.
2. Run A* from current position to goal.
3. If A* fails, run IDDFS.
4. Generate all legal actions: move, boost, remove, wait.
5. For each action, simulate the board.
6. Assume Agent B responds adversarially.
7. Use minimax to score the future.
8. Keep the action with the highest score.
9. Execute that action in the real game state.

That is why Agent A feels strategic rather than purely reactive.

## 8. Agent B: Fuzzy Logic + Heuristic Search

Agent B is not using minimax.

Its algorithm is simpler and more specialized:

1. estimate how urgent the situation is
2. generate a few tactical options
3. pick an action based on urgency thresholds

So Agent B is not doing deep game-tree search. It is doing:

- fuzzy reasoning for "how dangerous is Agent A right now?"
- heuristic search for "where should I place an obstacle?" and "where should I move?"

## 9. Agent B Fuzzy Input Stage

At the start of `agentBDecide(state)`, Agent B computes four inputs.

### Distance

`distance = manhattan(agentA.position, goal)`

This is not weighted path cost. It is plain Manhattan distance.

### Time

`time = turnsRemaining`

As the round counter gets low, urgency should rise.

### Energy

`energy = agentA.energy`

This allows Agent B to distinguish:

- a dangerous Agent A that can still move aggressively
- a weakened Agent A that may stall out

### Pressure

`pressureValue = obstaclesOnPath(...)`

This checks how many of Agent B's obstacles already sit on Agent A's current A* route.

Then it compresses that into:

- `pressure.low = 1` if there are no obstacles on the route
- `pressure.high = 1` if there is at least one obstacle on the route

This is a coarse binary signal, not a gradual one.

## 10. Agent B Fuzzification

The raw numbers are converted into membership values.

Examples:

- distance can be partly `near` and partly `medium`
- time can be partly `medium` and partly `high`
- energy can be partly `low` and partly `medium`

The code uses:

- trapezoids for outer categories
- triangles for middle categories

This means Agent B does not switch abruptly from one mode to another at one exact number. It blends categories.

## 11. Agent B Rule Evaluation

The function `applyRules(dist, time, energy, pressure)` applies a small fuzzy rule base.

Examples of encoded rules:

- near goal + low time => `VeryHigh`
- near goal + medium time => `High`
- near goal + high time => `Medium`
- medium distance + low time => `High`
- medium distance + low Agent A energy => `Low`
- far distance + high time => `VeryLow`
- high pressure => `Low`
- near goal + low pressure => `VeryHigh`

### What this means strategically

Agent B becomes more aggressive when:

- Agent A is close to the goal
- there is little time left
- there are not already enough obstacles affecting the route

Agent B becomes less aggressive when:

- Agent A is still far away
- lots of time remains
- there is already obstacle pressure on the path

## 12. Agent B Defuzzification

After the rules fire, Agent B converts all rule outputs into one number: `urgency`.

The labels map to centers:

- `VeryHigh = 0.9`
- `High = 0.7`
- `Medium = 0.5`
- `Low = 0.3`
- `VeryLow = 0.1`

The final urgency is a weighted average of those centers by rule strength.

So the result is a continuous value between `0` and `1`, not a hard category.

## 13. Agent B Obstacle Placement Search

After urgency is known, Agent B still needs actual legal actions.

This is where `getBestObstaclePlacement(state, type)` acts like a focused search over the route cells.

### Candidate generation

Agent B first gets Agent A's route:

- use A* path if available
- otherwise use IDDFS path

Then for each route cell after Agent A's current tile:

1. reject it if it is farther than placement range `4` from Agent B
2. reject it if it is `wall`, `roadblock`, or `trafficjam`
3. reject it if it is the start, goal, Agent A, or Agent B position
4. compute a heuristic value

### Placement heuristic

The value is:

- later/remaining route importance
- plus a bias for roadblocks over traffic jams
- minus distance from Agent A

More exactly, the code rewards:

- cells that lie meaningfully on Agent A's route
- roadblock placements more than traffic jam placements
- cells close enough to matter soon

### Fallback behavior

If no route cell is legal or in range:

- Agent B looks at the neighbors of Agent A
- if any of those are within placement range of Agent B, they become low-value candidates

This prevents Agent B from failing completely when it cannot attack the main path directly.

## 14. Agent B Reposition Search

If Agent B cannot or should not place an obstacle, it may `reposition`.

This is a shallow one-step search:

1. take Agent B's adjacent passable neighbors from `baseGrid`
2. sort them by Manhattan distance to Agent A
3. choose the closest one

Important consequence:

- Agent B movement ignores temporary obstacles while choosing where to step
- it still respects walls

This is not long-horizon pursuit. It is greedy local movement.

## 15. Agent B Action Selection

Once legal actions exist, Agent B picks according to urgency:

- urgency `>= 0.8`: choose `placeRoadblock` if possible
- urgency `>= 0.6`: choose `placeTrafficJam` if possible
- urgency `>= 0.4`: choose `reposition` if possible
- otherwise: `wait`

If the preferred action does not exist, Agent B falls back to another legal action, usually `wait`.

### Why this is not minimax

Agent B does not:

- simulate several future alternating turns
- evaluate large game trees
- search for globally optimal play

Instead it uses:

- fuzzy threat estimation
- heuristic obstacle targeting
- greedy local movement

That makes Agent B cheaper to compute, but also less globally strategic than Agent A.

## 16. Agent B Full Turn Example

A typical Agent B turn looks like this:

1. Measure how close Agent A is to the goal.
2. Check how much time remains.
3. Check how much energy Agent A still has.
4. Check whether existing obstacles are already pressuring Agent A's route.
5. Convert those signals into fuzzy memberships.
6. Fire the rule set and compute urgency.
7. Build legal actions:
   - maybe place roadblock
   - maybe place traffic jam
   - maybe reposition
   - always wait
8. If placing is possible and urgency is high, attack the route.
9. If urgency is moderate, move closer so future placements can reach.
10. Otherwise conserve resources by waiting.

## 17. How The Two Algorithms Interact

The interesting behavior comes from the mismatch between the two agent designs.

Agent A:

- searches deeper
- simulates the opponent
- optimizes a future score

Agent B:

- estimates danger with fuzzy logic
- chooses from a smaller tactical menu
- uses heuristics instead of deep search

This creates a specific gameplay pattern:

- Agent A plans around likely disruption
- Agent B reacts to whether Agent A looks threatening
- Agent B's obstacles change the graph
- Agent A replans on the changed graph next turn

So the game loop is really:

1. Agent A searches the current graph.
2. Agent B modifies the graph or moves to modify it later.
3. Agent A searches again on the new graph.

## 18. Bottom Line

If you want the shortest summary:

- Agent A uses A* for route search, IDDFS as backup, and minimax with alpha-beta pruning for action choice.
- Agent B uses fuzzy logic to score urgency, heuristic route-cell search for obstacle placement, and greedy one-step movement for repositioning.

That is the core algorithmic split in this project.
