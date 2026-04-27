function buildFreshGrid() {
  const grid = generateGrid();
  return {
    baseGrid: cloneGrid(grid),
    grid: cloneGrid(grid)
  };
}

function normalizeGrid(state) {
  state.grid = cloneGrid(state.baseGrid);
  for (const obstacle of state.activeObstacles) {
    state.grid[obstacle.row][obstacle.col] = obstacle.type;
  }
  state.baseGrid[state.start.row][state.start.col] = "start";
  state.baseGrid[state.goal.row][state.goal.col] = "goal";
  state.grid[state.start.row][state.start.col] = "start";
  state.grid[state.goal.row][state.goal.col] = "goal";
}

function initGameState() {
  const start = { row: 1, col: 1 };
  const goal = { row: CONFIG.GRID_SIZE - 2, col: CONFIG.GRID_SIZE - 2 };
  const grids = buildFreshGrid();
  const startPos = { row: start.row, col: start.col };
  const state = {
    grid: grids.grid,
    baseGrid: grids.baseGrid,
    agentA: {
      position: startPos,
      energy: CONFIG.AGENT_A_ENERGY_START,
      obstacleTokens: CONFIG.AGENT_A_TOKENS_START,
      recentPositions: [startPos]
    },
    agentB: {
      position: { row: CONFIG.GRID_SIZE - 1, col: CONFIG.GRID_SIZE - 1 },
      energy: CONFIG.AGENT_B_ENERGY_START,
      obstacleTokens: CONFIG.AGENT_B_TOKENS_START
    },
    activeObstacles: [],
    turnsRemaining: CONFIG.TOTAL_TURNS,
    currentTurn: 0,
    phase: "A",
    goal,
    start,
    gameOver: false,
    winner: null,
    lastActionA: null,
    lastActionB: null,
    prunedBranches: 0,
    aStarCost: 0,
    fuzzyValues: {},
    logEntries: []
  };
  normalizeGrid(state);
  return state;
}

function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

function capEnergy(value, cap) {
  return Math.max(0, Math.min(cap, value));
}

function rememberAgentAPosition(state) {
  const recent = state.agentA.recentPositions ?? [];
  recent.push({ ...state.agentA.position });
  state.agentA.recentPositions = recent.slice(-6);
}

function removeObstacleAt(state, row, col) {
  const index = state.activeObstacles.findIndex((obstacle) => obstacle.row === row && obstacle.col === col);
  if (index === -1) return false;
  state.activeObstacles.splice(index, 1);
  normalizeGrid(state);
  return true;
}

function expireObstacles(state) {
  state.activeObstacles = state.activeObstacles
    .map((obstacle) => ({ ...obstacle, turnsLeft: obstacle.turnsLeft - 1 }))
    .filter((obstacle) => obstacle.turnsLeft > 0);
  normalizeGrid(state);
}

function checkGameOver(state) {
  if (posEqual(state.agentA.position, state.goal)) {
    state.gameOver = true;
    state.winner = "A";
    return true;
  }
  if (state.turnsRemaining <= 0) {
    state.gameOver = true;
    state.winner = "B";
    return true;
  }
  return false;
}

function appendLog(state, entry) {
  state.logEntries.unshift(entry);
  if (state.logEntries.length > 10) {
    state.logEntries = state.logEntries.slice(0, 10);
  }
}

function finishRound(state, roundSummary) {
  state.currentTurn += 1;
  state.turnsRemaining -= 1;
  expireObstacles(state);
  appendLog(state, roundSummary);
  checkGameOver(state);
  state.phase = "A";
}

function applyAgentAAction(state, action) {
  const next = state;
  if (!action) return next;

  if (action.type === "move" && action.to) {
    const tileType = next.grid[action.to.row][action.to.col];
    const cost = moveCost(tileType);
    if (next.agentA.energy >= cost) {
      next.agentA.energy = capEnergy(next.agentA.energy - cost, CONFIG.AGENT_A_ENERGY_START);
      next.agentA.position = { row: action.to.row, col: action.to.col };
    }
  } else if (action.type === "boost" && Array.isArray(action.path) && action.path.length > 0) {
    if (next.agentA.energy >= CONFIG.ENERGY_BOOST) {
      const destination = action.path[Math.min(1, action.path.length - 1)];
      next.agentA.energy = capEnergy(next.agentA.energy - CONFIG.ENERGY_BOOST, CONFIG.AGENT_A_ENERGY_START);
      next.agentA.position = { row: destination.row, col: destination.col };
    }
  } else if (action.type === "wait") {
    next.agentA.energy = capEnergy(next.agentA.energy + CONFIG.ENERGY_WAIT_GAIN, CONFIG.AGENT_A_ENERGY_START);
  } else if (action.type === "removeObstacle" && action.target) {
    if (
      next.agentA.energy >= CONFIG.ENERGY_REMOVE_OBSTACLE &&
      next.agentA.obstacleTokens >= CONFIG.TOKENS_ROADBLOCK_COST &&
      manhattan(next.agentA.position, action.target) === 1
    ) {
      const removed = removeObstacleAt(next, action.target.row, action.target.col);
      if (removed) {
        next.agentA.energy = capEnergy(next.agentA.energy - CONFIG.ENERGY_REMOVE_OBSTACLE, CONFIG.AGENT_A_ENERGY_START);
        next.agentA.obstacleTokens -= CONFIG.TOKENS_ROADBLOCK_COST;
      }
    }
  }

  rememberAgentAPosition(next);
  next.lastActionA = action;
  checkGameOver(next);
  next.phase = "B";
  return next;
}

function applyAgentBAction(state, action) {
  const next = state;
  if (!action) return next;

  if (action.type === "placeRoadblock" || action.type === "placeTrafficJam") {
    if (typeof addObstacle === "function" && action.target) {
      const obstacle = {
        type: action.type === "placeRoadblock" ? "roadblock" : "trafficjam",
        row: action.target.row,
        col: action.target.col,
        turnsLeft: action.type === "placeRoadblock" ? CONFIG.ROADBLOCK_DURATION : CONFIG.TRAFFICJAM_DURATION,
        placedAtTurn: next.currentTurn
      };
      const tokenCost = obstacle.type === "roadblock" ? CONFIG.TOKENS_ROADBLOCK_COST : CONFIG.TOKENS_TRAFFICJAM_COST;
      if (next.agentB.obstacleTokens >= tokenCost) {
        addObstacle(obstacle, next);
        next.agentB.obstacleTokens -= tokenCost;
      }
    }
  } else if (action.type === "reposition" && action.to) {
    if (next.agentB.energy >= 1) {
      next.agentB.energy = capEnergy(next.agentB.energy - 1, CONFIG.AGENT_B_ENERGY_START);
      next.agentB.position = { row: action.to.row, col: action.to.col };
    }
  } else if (action.type === "wait") {
    next.agentB.energy = capEnergy(next.agentB.energy + CONFIG.ENERGY_WAIT_GAIN, CONFIG.AGENT_B_ENERGY_START);
  }

  next.lastActionB = action;
  next.phase = "A";
  return next;
}

if (typeof window !== "undefined") {
  Object.assign(window, {
    initGameState,
    cloneState,
    normalizeGrid,
    removeObstacleAt,
    expireObstacles,
    checkGameOver,
    appendLog,
    finishRound,
    applyAgentAAction,
    applyAgentBAction,
    capEnergy,
    rememberAgentAPosition
  });
}

if (typeof module !== "undefined") {
  module.exports = {
    initGameState,
    cloneState,
    normalizeGrid,
    removeObstacleAt,
    expireObstacles,
    checkGameOver,
    appendLog,
    finishRound,
    applyAgentAAction,
    applyAgentBAction,
    capEnergy,
    rememberAgentAPosition
  };
}
