# The Midnight Delivery Gameplay Guide

This document describes what the current `src/` implementation actually does each round.

## 1. Objective

- Agent A tries to reach the goal tile before the round counter reaches `0`.
- Agent B does not try to deliver anything. Its only job is to delay Agent A by placing obstacles or moving into a better blocking position.
- The game ends immediately when:
  - Agent A stands on the goal, or
  - `turnsRemaining` becomes `0`, which gives the win to Agent B.

## 2. Board Setup

The board is a `12 x 12` grid.

- `start` is fixed at `(1, 1)`.
- `goal` is fixed at `(10, 10)`.
- Agent A starts on `start`.
- Agent B starts at `(11, 11)`, the bottom-right corner.

The generated base map contains:

- `empty`: normal road
- `slow`: passable, but moving into it costs more energy
- `fast`: passable, but in the current `src/` code it costs the same as `empty`
- `wall`: permanent impassable tile

Before play starts, the map generator keeps retrying until there is at least one path from start to goal.

## 3. Tile Meaning

### Slow Zone

- A slow zone is passable.
- If Agent A moves into it, the move costs `2` energy instead of `1`.
- Slow zones are part of the original generated map. Agent B does not create them.

### Fast Lane

- A fast lane is passable.
- In the current `src/mapengine.js` and `src/delivery-ai.js` implementation, moving into `fast` still costs `1`, the same as `empty`.
- That means fast lanes currently do not provide a true movement discount. They are visually distinct, but not mechanically faster in this codepath.

### Traffic Jam

- A traffic jam is a temporary obstacle placed by Agent B.
- It is still passable.
- If Agent A moves into it, that move costs `3` energy.
- It lasts `8` rounds unless it expires earlier because of FIFO removal.

### Red Block

- The red block in the UI is a `roadblock`.
- It is temporary and placed by Agent B.
- It is not passable at all. Pathfinding treats it the same way it treats a wall.
- It lasts `5` rounds unless it is removed first.

### Wall

- A wall is part of the generated map.
- It is permanent during the run.
- Neither agent can move through it.
- Agent A cannot remove walls. It can only remove temporary obstacles.

## 4. Round Structure

Every round follows this exact order:

1. Agent A decides.
2. Agent A acts.
3. If Agent A reaches the goal, the game ends immediately.
4. Agent B decides.
5. Agent B acts.
6. End-of-round cleanup runs.
7. The next round starts if nobody has won.

## 5. What Agent A Does Each Round

### Step A1: Compute a route

Agent A first tries to find a route from its current position to the goal.

- It uses A* first.
- If A* fails, it falls back to IDDFS.
- The route is used both for movement choices and for minimax evaluation.

### Step A2: Build legal actions

Agent A can generate these actions:

- `move`: move one tile to an adjacent passable cell
- `boost`: jump two steps along the chosen route
- `removeObstacle`: remove one adjacent `roadblock` or `trafficjam`
- `wait`: recover energy

Restrictions:

- Agent A can only move if it has enough energy for the destination tile.
- Agent A can only boost if it has at least `4` energy and the route has at least two future steps.
- Agent A can only remove an obstacle if:
  - the obstacle is adjacent,
  - Agent A has at least `2` energy,
  - Agent A has at least `2` obstacle tokens.

### Step A3: Score actions with minimax

For each legal action:

1. Agent A simulates taking that action.
2. It runs minimax with alpha-beta pruning to depth `3`.
3. It assumes Agent B will choose the reply that hurts Agent A the most.
4. It keeps the action with the highest score.

The evaluation favors:

- shorter A-to-goal path cost
- more Agent A energy
- fewer obstacles on Agent A's current route
- more turns remaining

### Step A4: Execute the chosen action

Action effects:

- `move`:
  - `empty` costs `1`
  - `fast` costs `1`
  - `slow` costs `2`
  - `trafficjam` costs `3`
- `boost`:
  - costs `4`
  - moves Agent A to the second step in the planned boost path
- `wait`:
  - restores `3` energy, capped at the starting max
- `removeObstacle`:
  - removes one adjacent `roadblock` or `trafficjam`
  - costs `2` energy
  - costs `2` Agent A tokens

### Step A5: Check win condition

If Agent A's new position equals the goal tile, the game ends and Agent A wins immediately. Agent B does not get a turn after that.

## 6. What Agent B Does Each Round

### Why Agent B moves

Agent B can only place obstacles within Manhattan distance `4` of its own position.

Because of that range limit, Agent B cannot always affect Agent A's route from where it currently stands. When its urgency is moderate, it may choose `reposition` so that future obstacle placements can reach Agent A's path.

In other words, Agent B moves to get into obstacle-placement range, not to reach the goal for its own sake.

### Why Agent B does not always place obstacles immediately

Agent B is not coded to spam obstacles every turn.

Its logic is:

1. measure how dangerous Agent A currently is
2. convert that into an urgency score
3. choose between placing, repositioning, or waiting

That means Agent B can have a legal obstacle placement available and still choose not to use it yet.

The main reason is the urgency thresholds in the decision code:

- urgency `>= 0.8`: prefer `placeRoadblock`
- urgency `>= 0.6`: prefer `placeTrafficJam`
- urgency `>= 0.4`: prefer `reposition`
- below `0.4`: `wait`

So when Agent A is still far from the goal, Agent B often does not see the situation as urgent enough to spend tokens. In those states it usually moves closer or waits.

### Why Agent B usually becomes more aggressive near the goal

The fuzzy rules make urgency higher when:

- Agent A is near the goal
- time is getting low
- there is not already enough obstacle pressure on Agent A's route

The fuzzy rules make urgency lower when:

- Agent A is still far from the goal
- there is still plenty of time left
- Agent B already has at least one obstacle on Agent A's current route

So the current design intentionally makes Agent B more conservative early and more aggressive late.

### Step B1: Measure the situation

Agent B calculates:

- Agent A's Manhattan distance to the goal
- turns remaining
- Agent A's energy
- path pressure

`path pressure` means how many `roadblock` or `trafficjam` tiles are already sitting on Agent A's current A* route.

### Step B2: Convert values to fuzzy labels

Agent B converts the raw values into fuzzy sets such as:

- distance: `near`, `medium`, `far`
- time: `low`, `medium`, `high`
- energy: `low`, `medium`, `high`
- pressure: `low`, `high`

### Step B3: Apply fuzzy rules

The rules produce an urgency score.

Examples from the code:

- if Agent A is near the goal and time is low, urgency becomes very high
- if Agent A is far and time is high, urgency becomes very low
- if there is already obstacle pressure on the path, urgency is reduced
- if Agent A is near and path pressure is low, urgency becomes very high

### Step B4: Build legal actions

Agent B may be able to:

- `placeRoadblock`
- `placeTrafficJam`
- `reposition`
- `wait`

Placement logic:

- Agent B looks at Agent A's current route.
- It tries to place the obstacle on a route cell within range `4`.
- It refuses to place on:
  - walls
  - existing obstacles
  - start
  - goal
  - Agent A's tile
  - Agent B's tile

If there is no good route cell in range, it falls back to a neighbor of Agent A that is within placement range.

### Step B5: Choose the action

The current thresholds are:

- urgency `>= 0.8`: prefer `placeRoadblock`
- urgency `>= 0.6`: prefer `placeTrafficJam`
- urgency `>= 0.4`: prefer `reposition`
- otherwise: `wait`

If the preferred action is unavailable because of token shortage or no valid target, Agent B falls back to whatever legal option exists, often `wait`.

### Step B6: Reposition behavior

When Agent B repositions:

- it spends `1` energy
- it moves exactly one tile
- it chooses the adjacent passable tile that minimizes Manhattan distance to Agent A

Important detail:

- the movement search for Agent B uses `baseGrid`, not the live obstacle grid
- that means Agent B ignores temporary `roadblock` and `trafficjam` tiles while choosing its reposition step
- it still cannot move through `wall`, because walls exist in both grids

## 7. End-of-Round Cleanup

After both agents act:

1. `currentTurn` increases by `1`
2. `turnsRemaining` decreases by `1`
3. every active obstacle loses `1` turn of duration
4. expired obstacles are removed
5. the round summary is added to the log
6. the game checks whether time has run out

## 8. Obstacle Queue and Expiry

Agent B can keep at most `3` active obstacles.

When Agent B places a new obstacle while already at the limit:

1. the oldest obstacle is removed first with `shift()`
2. the new obstacle is appended

This is strict FIFO behavior.

Durations:

- `roadblock`: `5` rounds
- `trafficjam`: `8` rounds

## 9. Can Agent B Reach the Goal?

Yes, physically it can.

- The goal tile is passable.
- Agent B's reposition code does not forbid moving onto the goal.
- Winning does not depend on Agent B reaching the goal.

So the important distinction is:

- Agent B can stand on the goal tile if its one-step chase logic takes it there.
- But standing on the goal does not make Agent B win.
- Agent B only wins by running out the turn counter before Agent A reaches the goal.

## 10. Practical Summary

If you watch one full round, this is what is happening:

1. Agent A searches for a route.
2. Agent A simulates all legal actions with minimax.
3. Agent A spends energy to move, boost, wait, or remove an adjacent obstacle.
4. If Agent A lands on the goal, the run ends.
5. Agent B estimates urgency with fuzzy logic.
6. Agent B either places a blocking tile, places a costly traffic tile, moves closer to Agent A, or waits.
7. Temporary obstacles age by one round.
8. Expired obstacles disappear.
9. If no rounds remain, Agent B wins. Otherwise the cycle repeats.

## 11. Important Implementation Notes

These points are easy to misunderstand when reading only the UI:

- `fast` tiles are not actually faster in the current modular `src/` code. They cost the same as `empty`.
- `trafficjam` is passable and increases movement cost.
- `roadblock` is the red impassable obstacle.
- `wall` is permanent and cannot be removed.
- Agent B moves mainly to get obstacle placement range on Agent A's route.
