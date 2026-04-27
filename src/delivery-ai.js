function reconstructPath(node) {
  const path = [];
  let current = node;
  while (current) {
    path.unshift(current.pos);
    current = current.parent;
  }
  return path;
}

function astar(start, goal, grid) {
  const open = new PriorityQueue();
  open.push({ pos: start, g: 0, f: manhattan(start, goal), parent: null });
  const visited = new Map([[serializePos(start), 0]]);

  while (!open.isEmpty()) {
    const current = open.pop();
    if (posEqual(current.pos, goal)) {
      return { path: reconstructPath(current), cost: current.g };
    }

    for (const neighbor of getNeighbors(current.pos, grid)) {
      const g = current.g + moveCost(neighbor.type);
      const f = g + manhattan(neighbor.pos, goal);
      const key = serializePos(neighbor.pos);
      if (!visited.has(key) || g < visited.get(key)) {
        visited.set(key, g);
        open.push({ pos: neighbor.pos, g, f, parent: current });
      }
    }
  }

  return null;
}

function dls(pos, goal, limit, grid, visited) {
  if (posEqual(pos, goal)) return [pos];
  if (limit === 0) return null;

  for (const neighbor of getNeighbors(pos, grid)) {
    const key = serializePos(neighbor.pos);
    if (visited.has(key)) continue;
    const nextVisited = new Set(visited);
    nextVisited.add(key);
    const result = dls(neighbor.pos, goal, limit - 1, grid, nextVisited);
    if (result) return [pos].concat(result);
  }

  return null;
}

function iddfs(start, goal, grid) {
  for (let depth = 1; depth <= 50; depth += 1) {
    const result = dls(start, goal, depth, grid, new Set([serializePos(start)]));
    if (result) return result;
  }
  return null;
}

function obstaclesOnPath(state, pathResult) {
  const path = pathResult ? pathResult.path : null;
  if (!path) return 0;
  let count = 0;
  for (const pos of path) {
    const type = state.grid[pos.row][pos.col];
    if (type === "roadblock" || type === "trafficjam") count += 1;
  }
  return count;
}

function recentPositionPenalty(state) {
  const recent = state.agentA.recentPositions ?? [];
  if (recent.length < 2) return 0;

  const current = state.agentA.position;
  let penalty = 0;
  for (let index = 0; index < recent.length - 1; index += 1) {
    if (posEqual(recent[index], current)) {
      penalty += 1.25;
    }
  }

  const previous = recent[recent.length - 2];
  const twoBack = recent[recent.length - 3];
  if (previous && twoBack && posEqual(twoBack, current) && !posEqual(previous, current)) {
    penalty += 3;
  }

  return penalty;
}

function evaluate(state) {
  const distA = astar(state.agentA.position, state.goal, state.grid)?.cost ?? 999;
  const distB = astar(state.agentB.position, state.goal, state.grid)?.cost ?? 999;
  let score = 0;
  score += (distB - distA) * 3;
  score += state.agentA.energy * 0.5;
  score -= obstaclesOnPath(state, astar(state.agentA.position, state.goal, state.grid)) * 2.5;
  score -= recentPositionPenalty(state);
  score += state.turnsRemaining * 0.2;
  score -= state.agentA.obstacleTokens === 0 ? 2 : 0;
  if (posEqual(state.agentA.position, state.goal)) score += 1000;
  if (state.turnsRemaining <= 0) score -= 1000;
  return score;
}

function getLegalActionsA(state) {
  const actions = [];
  const route = astar(state.agentA.position, state.goal, state.grid);
  const path = route?.path ?? iddfs(state.agentA.position, state.goal, state.grid) ?? [state.agentA.position];

  if (state.agentA.energy > 0) {
    for (const neighbor of getNeighbors(state.agentA.position, state.grid)) {
      const cost = moveCost(neighbor.type);
      if (state.agentA.energy >= cost) {
        actions.push({
          type: "move",
          to: neighbor.pos,
          scoreHint: neighbor.type === "fast" ? 0.5 : cost
        });
      }
    }
  }

  if (state.agentA.energy >= CONFIG.ENERGY_BOOST && path.length >= 3) {
    actions.push({
      type: "boost",
      path: [path[1], path[2]]
    });
  }

  if (
    state.agentA.energy >= CONFIG.ENERGY_REMOVE_OBSTACLE &&
    state.agentA.obstacleTokens >= CONFIG.TOKENS_ROADBLOCK_COST
  ) {
    const targets = [
      { row: state.agentA.position.row - 1, col: state.agentA.position.col },
      { row: state.agentA.position.row + 1, col: state.agentA.position.col },
      { row: state.agentA.position.row, col: state.agentA.position.col - 1 },
      { row: state.agentA.position.row, col: state.agentA.position.col + 1 }
    ];
    for (const target of targets) {
      if (!withinBounds(target)) continue;
      const type = state.grid[target.row][target.col];
      if (type === "roadblock" || type === "trafficjam") {
        actions.push({ type: "removeObstacle", target });
      }
    }
  }

  actions.push({ type: "wait" });
  return actions;
}

function simulate(state, action, agent) {
  const next = cloneState(state);
  if (agent === "A") {
    applyAgentAAction(next, action);
  } else {
    applyAgentBAction(next, action);
  }
  return next;
}

function minimax(state, depth, alpha, beta, isMaximizing, tracker) {
  if (depth === 0 || state.gameOver) return evaluate(state);

  if (isMaximizing) {
    let maxScore = -Infinity;
    for (const action of getLegalActionsA(state)) {
      const score = minimax(simulate(state, action, "A"), depth - 1, alpha, beta, false, tracker);
      maxScore = Math.max(maxScore, score);
      alpha = Math.max(alpha, score);
      if (beta <= alpha) {
        tracker.count += 1;
        break;
      }
    }
    return maxScore;
  }

  let minScore = Infinity;
  const actionsB = typeof getLegalActionsB === "function" ? getLegalActionsB(state) : [{ type: "wait" }];
  for (const action of actionsB) {
    const score = minimax(simulate(state, action, "B"), depth - 1, alpha, beta, true, tracker);
    minScore = Math.min(minScore, score);
    beta = Math.min(beta, score);
    if (beta <= alpha) {
      tracker.count += 1;
      break;
    }
  }
  return minScore;
}

function describeActionA(action) {
  if (!action) return "No action";
  if (action.type === "move") return `Move -> (${action.to.row}, ${action.to.col})`;
  if (action.type === "boost") return `Boost -> (${action.path[1].row}, ${action.path[1].col})`;
  if (action.type === "removeObstacle") return `Remove obstacle -> (${action.target.row}, ${action.target.col})`;
  return "Wait";
}

function actionTieBreakScore(action, state, routePath) {
  if (!action) return -Infinity;
  if (action.type === "move" && action.to) {
    const routeIndex = routePath.findIndex((cell) => posEqual(cell, action.to));
    const routeBonus = routeIndex === -1 ? 0 : Math.max(0, 5 - routeIndex);
    return 30 + routeBonus - moveCost(state.grid[action.to.row][action.to.col]);
  }
  if (action.type === "boost" && Array.isArray(action.path) && action.path[1]) {
    return 40;
  }
  if (action.type === "removeObstacle") {
    return 20;
  }
  return 0;
}

function agentADecide(state) {
  const route = astar(state.agentA.position, state.goal, state.grid);
  const fallbackPath = route?.path ?? iddfs(state.agentA.position, state.goal, state.grid);
  const legalActions = getLegalActionsA(state);
  const tracker = { count: 0 };
  let bestAction = legalActions[0];
  let bestScore = -Infinity;
  const routePath = fallbackPath ?? [];

  for (const action of legalActions) {
    const projected = simulate(state, action, "A");
    const score = minimax(projected, CONFIG.MINIMAX_DEPTH - 1, -Infinity, Infinity, false, tracker);
    const isBetter =
      score > bestScore ||
      (score === bestScore &&
        actionTieBreakScore(action, state, routePath) > actionTieBreakScore(bestAction, state, routePath));
    if (isBetter) {
      bestScore = score;
      bestAction = action;
    }
  }

  return {
    action: bestAction,
    reasoning: `${describeActionA(bestAction)} | score=${bestScore.toFixed(2)} | route=${route ? "A*" : "IDDFS"}`,
    path: fallbackPath ?? [state.agentA.position],
    aStarCost: route?.cost ?? (fallbackPath ? fallbackPath.length - 1 : 999),
    prunedBranches: tracker.count
  };
}

if (typeof window !== "undefined") {
  Object.assign(window, {
    reconstructPath,
    astar,
    dls,
    iddfs,
    obstaclesOnPath,
    recentPositionPenalty,
    evaluate,
    getLegalActionsA,
    simulate,
    minimax,
    actionTieBreakScore,
    agentADecide
  });
}

if (typeof module !== "undefined") {
  module.exports = {
    reconstructPath,
    astar,
    dls,
    iddfs,
    obstaclesOnPath,
    recentPositionPenalty,
    evaluate,
    getLegalActionsA,
    simulate,
    minimax,
    actionTieBreakScore,
    agentADecide
  };
}
