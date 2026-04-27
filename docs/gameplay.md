# Gameplay

Two AI agents play on a 12x12 grid.

- Agent A tries to reach the goal before the timer expires.
- Agent B spends tokens to place roadblocks and traffic jams.
- Each interval executes Agent A, then Agent B, then end-of-round upkeep.
- Obstacles expire automatically, and the obstacle queue uses FIFO when full.
