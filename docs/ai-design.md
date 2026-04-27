# AI Design

## Agent A

- A* computes the current best route.
- IDDFS is the fallback when A* cannot reach the goal.
- Minimax with alpha-beta pruning scores legal actions against Agent B replies.

## Agent B

- Fuzzy logic measures urgency from distance, time, energy, and path pressure.
- The urgency score maps to `placeRoadblock`, `placeTrafficJam`, `reposition`, or `wait`.
- Placement targets prefer cells on Agent A's current route within placement range.
