function triangle(x, a, b, c) {
  if (x <= a || x >= c) return 0;
  if (x === b) return 1;
  if (x < b) return (x - a) / (b - a);
  return (c - x) / (c - b);
}

function trapezoid(x, a, b, c, d) {
  if (x < a || x > d) return 0;
  if (x >= b && x <= c) return 1;
  if (x < b) return b === a ? 1 : (x - a) / (b - a);
  return d === c ? 1 : (d - x) / (d - c);
}

function fuzzifyDistance(distance) {
  return {
    near: trapezoid(distance, 0, 0, 3, 5),
    medium: triangle(distance, 3, 6, 9),
    far: trapezoid(distance, 7, 9, 12, 12)
  };
}

function fuzzifyTime(turns) {
  return {
    low: trapezoid(turns, 0, 0, 15, 25),
    medium: triangle(turns, 15, 30, 45),
    high: trapezoid(turns, 35, 45, 60, 60)
  };
}

function fuzzifyEnergy(energy) {
  return {
    low: trapezoid(energy, 0, 0, 5, 9),
    medium: triangle(energy, 5, 12, 16),
    high: trapezoid(energy, 12, 16, 20, 20)
  };
}

function applyRules(dist, time, energy, pressure) {
  return [
    { label: "VeryHigh", strength: Math.min(dist.near, time.low) },
    { label: "High", strength: Math.min(dist.near, time.medium) },
    { label: "Medium", strength: Math.min(dist.near, time.high) },
    { label: "High", strength: Math.min(dist.medium, time.low) },
    { label: "Low", strength: Math.min(dist.medium, energy.low) },
    { label: "VeryLow", strength: Math.min(dist.far, time.high) },
    { label: "Low", strength: pressure.high },
    { label: "VeryHigh", strength: Math.min(dist.near, pressure.low) }
  ];
}

function defuzzify(rules) {
  const centers = { VeryHigh: 0.9, High: 0.7, Medium: 0.5, Low: 0.3, VeryLow: 0.1 };
  let numerator = 0;
  let denominator = 0;
  for (const rule of rules) {
    numerator += centers[rule.label] * rule.strength;
    denominator += rule.strength;
  }
  return denominator === 0 ? 0.5 : numerator / denominator;
}

function getBestObstaclePlacement(state, type) {
  const route = astar(state.agentA.position, state.goal, state.grid)?.path ?? iddfs(state.agentA.position, state.goal, state.grid) ?? [];
  const candidates = [];
  for (const cell of route.slice(1)) {
    if (manhattan(state.agentB.position, cell) > CONFIG.AGENT_B_PLACEMENT_RANGE) continue;
    const tile = state.grid[cell.row][cell.col];
    if (tile === "wall" || tile === "roadblock" || tile === "trafficjam") continue;
    if (posEqual(cell, state.agentA.position) || posEqual(cell, state.goal) || posEqual(cell, state.start) || posEqual(cell, state.agentB.position)) continue;
    const value =
      (route.length - route.findIndex((routeCell) => posEqual(routeCell, cell))) +
      (type === "roadblock" ? 3 : 1) -
      manhattan(state.agentA.position, cell) * 0.35;
    candidates.push({ pos: cell, value });
  }

  if (candidates.length === 0) {
    for (const neighbor of getNeighbors(state.agentA.position, state.grid)) {
      if (manhattan(state.agentB.position, neighbor.pos) <= CONFIG.AGENT_B_PLACEMENT_RANGE) {
        candidates.push({ pos: neighbor.pos, value: 1 });
      }
    }
  }

  candidates.sort((a, b) => b.value - a.value);
  return candidates[0]?.pos ?? null;
}

function addObstacle(obstacle, state) {
  if (state.activeObstacles.length >= CONFIG.MAX_OBSTACLES) {
    state.activeObstacles.shift();
  }
  state.activeObstacles.push(obstacle);
  normalizeGrid(state);
}

function getLegalActionsB(state) {
  const actions = [];
  if (state.agentB.obstacleTokens >= CONFIG.TOKENS_ROADBLOCK_COST) {
    const target = getBestObstaclePlacement(state, "roadblock");
    if (target) actions.push({ type: "placeRoadblock", target });
  }
  if (state.agentB.obstacleTokens >= CONFIG.TOKENS_TRAFFICJAM_COST) {
    const target = getBestObstaclePlacement(state, "trafficjam");
    if (target) actions.push({ type: "placeTrafficJam", target });
  }
  if (state.agentB.energy >= 1) {
    const options = getNeighbors(state.agentB.position, state.baseGrid).sort(
      (left, right) =>
        manhattan(left.pos, state.agentA.position) - manhattan(right.pos, state.agentA.position)
    );
    if (options[0]) actions.push({ type: "reposition", to: options[0].pos });
  }
  actions.push({ type: "wait" });
  return actions;
}

function agentBDecide(state) {
  const distance = manhattan(state.agentA.position, state.goal);
  const dist = fuzzifyDistance(distance);
  const time = fuzzifyTime(state.turnsRemaining);
  const energy = fuzzifyEnergy(state.agentA.energy);
  const pressureValue = obstaclesOnPath(state, astar(state.agentA.position, state.goal, state.grid));
  const pressure = {
    low: pressureValue === 0 ? 1 : 0,
    high: pressureValue >= 1 ? 1 : 0
  };
  const rules = applyRules(dist, time, energy, pressure);
  const urgency = defuzzify(rules);
  const legal = getLegalActionsB(state);

  let action = legal.find((item) => item.type === "wait");
  if (urgency >= 0.8) {
    action = legal.find((item) => item.type === "placeRoadblock") ?? action;
  } else if (urgency >= 0.6) {
    action = legal.find((item) => item.type === "placeTrafficJam") ?? action;
  } else if (urgency >= 0.4) {
    action = legal.find((item) => item.type === "reposition") ?? action;
  }

  return {
    action,
    urgency,
    fuzzyValues: { dist, time, energy, pressure, rules },
    reasoning: `Urgency=${urgency.toFixed(2)} -> ${action.type}`
  };
}

if (typeof window !== "undefined") {
  Object.assign(window, {
    triangle,
    trapezoid,
    fuzzifyDistance,
    fuzzifyTime,
    fuzzifyEnergy,
    applyRules,
    defuzzify,
    getBestObstaclePlacement,
    addObstacle,
    getLegalActionsB,
    agentBDecide
  });
}

if (typeof module !== "undefined") {
  module.exports = {
    triangle,
    trapezoid,
    fuzzifyDistance,
    fuzzifyTime,
    fuzzifyEnergy,
    applyRules,
    defuzzify,
    getBestObstaclePlacement,
    addObstacle,
    getLegalActionsB,
    agentBDecide
  };
}
