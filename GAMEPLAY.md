# The Midnight Delivery Gameplay Guide

This file explains the gameplay flow of **The Midnight Delivery** step by step.

## 1. Goal of the Game

The game is a turn-based AI contest between two agents on a **12 x 12 city grid**.

- **Agent A (Delivery AI)** tries to carry the package from the **start cell** to the **goal cell**.
- **Agent B (Obstacle AI)** tries to stop or delay Agent A until the timer runs out.

The game ends when:

- Agent A reaches the goal, or
- the total turn limit reaches zero.

## 2. Grid Setup

At the start of a new game:

1. A random 12 x 12 grid is generated.
2. The map contains different cell types:
   - `empty`: normal road
   - `slow`: congested road
   - `fast`: favorable road
   - `wall`: impassable building
   - `roadblock`: obstacle placed by Agent B
   - `trafficjam`: penalty obstacle placed by Agent B
   - `start`: Agent A spawn point
   - `goal`: destination
3. The game validates that a path exists from start to goal before play begins.

## 3. Initial State

When the game starts:

- Agent A begins at the `start` cell.
- Agent B begins near the opposite side of the grid.
- Agent A starts with:
  - `20` energy
  - `3` obstacle-removal tokens
- Agent B starts with:
  - `15` energy
  - `5` obstacle tokens
- The game timer starts at `60` rounds.

## 4. Turn Structure

Each round has three parts:

1. **Agent A half-turn**
2. **Agent B half-turn**
3. **End-of-round update**

This continues until one side wins.

## 5. Agent A Half-Turn

Agent A acts first in every round.

### Step A1: Find the best path

Agent A first tries to compute the best route from its current position to the goal.

- It uses **A\*** to search for the lowest-cost route.
- If A\* fails because the path is blocked, it uses **IDDFS** as a fallback replanning method.

### Step A2: Generate possible actions

Agent A checks all legal actions it can currently perform. These may include:

- `Move`
- `Boost`
- `Wait`
- `RemoveObstacle`

### Step A3: Evaluate actions with Minimax

Agent A then predicts the likely response from Agent B.

1. It simulates each possible action.
2. It runs **Minimax with Alpha-Beta Pruning** to score the future outcomes.
3. It chooses the action with the best score.

### Step A4: Execute the chosen action

After a decision is made, Agent A performs one action:

- **Move**: move one cell to a legal adjacent cell
- **Boost**: move two cells along the current best path
- **Wait**: recover energy
- **RemoveObstacle**: clear an adjacent `roadblock` or `trafficjam`

### Step A5: Check for immediate win

If Agent A reaches the `goal` cell after its move, the game ends immediately and **Agent A wins**.

## 6. Agent B Half-Turn

If Agent A has not already won, Agent B takes its turn.

### Step B1: Measure the situation

Agent B evaluates the board using fuzzy-logic input variables:

- Agent A distance to goal
- Time remaining
- Agent A energy
- Path pressure

Path pressure means how much obstacle pressure is already affecting Agent A's route.

### Step B2: Fuzzify the inputs

Each input is converted into fuzzy labels such as:

- distance: `Near`, `Medium`, `Far`
- time: `Low`, `Medium`, `High`
- energy: `Low`, `Medium`, `High`
- pressure: `Low`, `High`

### Step B3: Apply fuzzy rules

Agent B runs the rule base to estimate urgency.

Example idea:

- If Agent A is near the goal and time is low, urgency becomes very high.
- If Agent A is far and time is high, urgency becomes low.

### Step B4: Defuzzify to a single urgency value

The fuzzy rule results are combined into one urgency score between `0.0` and `1.0`.

### Step B5: Choose an action

Based on urgency and available resources, Agent B chooses one action:

- `PlaceRoadblock`
- `PlaceTrafficJam`
- `Reposition`
- `Wait`

Typical behavior:

- very high urgency: place a roadblock
- high urgency: place a traffic jam
- medium urgency: reposition closer to the route
- low urgency: wait and recover energy

### Step B6: Execute the action

Agent B then performs the selected action:

- **PlaceRoadblock**: places an impassable obstacle
- **PlaceTrafficJam**: places a costly obstacle
- **Reposition**: moves one cell
- **Wait**: recovers energy

## 7. End-of-Round Update

After both agents act, the game performs round cleanup.

### Step C1: Increase round count

- `currentTurn` increases by `1`
- `turnsRemaining` decreases by `1`

### Step C2: Decrease obstacle duration

Every active obstacle loses one turn of lifetime.

### Step C3: Remove expired obstacles

If an obstacle reaches zero remaining turns, it is removed from the grid.

### Step C4: Enforce FIFO obstacle queue

Agent B can only keep **3 active obstacles** at once.

If Agent B places a 4th obstacle:

1. the oldest active obstacle is removed first
2. the new obstacle is added

### Step C5: Update log and UI

The game records the decisions made during the round and updates:

- the grid
- energy bars
- token counts
- minimax prune count
- A\* path cost
- fuzzy values
- decision log

### Step C6: Check for timeout loss

If `turnsRemaining` becomes `0`, the game ends and **Agent B wins**.

## 8. Agent A Actions and Costs

### Move

- Moves to one adjacent legal cell
- Energy cost depends on destination tile:
  - `empty`: 1
  - `fast`: 1
  - `slow`: 2
  - `trafficjam`: 3

### Boost

- Moves two cells along the best route
- Costs `4` energy

### Wait

- Restores `3` energy

### RemoveObstacle

- Removes one adjacent `roadblock` or `trafficjam`
- Costs `2` energy
- Costs `2` Agent A tokens

### Important restrictions

- Energy cannot go below `0`
- Agent A cannot move if energy is `0`

## 9. Agent B Actions and Costs

### PlaceRoadblock

- Token cost: `2`
- Creates an impassable obstacle
- Lasts `5` turns

### PlaceTrafficJam

- Token cost: `1`
- Creates a movement-penalty obstacle
- Lasts `8` turns

### Reposition

- Energy cost: `1`
- Moves Agent B one cell

### Wait

- Restores `3` energy

### Important restrictions

- Agent B cannot place obstacles if it has `0` tokens
- Obstacle placement must respect placement range rules

## 10. How a Full Round Looks

Here is the full gameplay flow in order:

1. Agent A computes a path to the goal.
2. Agent A generates legal actions.
3. Agent A uses Minimax with Alpha-Beta Pruning.
4. Agent A performs the chosen action.
5. If Agent A reaches the goal, Agent A wins.
6. Agent B computes fuzzy inputs.
7. Agent B applies fuzzy rules.
8. Agent B converts the rules into an urgency value.
9. Agent B chooses and performs an action.
10. The round counter increases.
11. The timer decreases.
12. Obstacles lose duration.
13. Expired obstacles are removed.
14. FIFO obstacle handling is applied if needed.
15. The log and interface update.
16. If time is over, Agent B wins.
17. Otherwise, the next round starts.

## 11. Winning Conditions

### Agent A wins if:

- it reaches the `goal` cell before time runs out

### Agent B wins if:

- the timer reaches `0` before Agent A reaches the goal

## 12. What the Player Sees in the UI

The game runs automatically because both sides are AI-controlled. The viewer can observe:

- the live grid state
- Agent A and Agent B positions
- obstacle placement and expiry
- energy and token bars
- Agent A action decisions
- Agent B urgency and fuzzy values
- minimax pruning statistics
- the rolling decision log

## 13. Restarting the Game

When restart is triggered:

1. the current loop stops
2. a new random map is generated
3. both agents reset to their starting resources
4. obstacle lists are cleared
5. the timer resets to `60`
6. the UI refreshes for a completely new run
