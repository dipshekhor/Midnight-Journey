const GameRuntime = {
  state: null,
  timerId: null,
  interval: CONFIG.TURN_INTERVAL_MS,
  running: false
};

function formatActionSummary(prefix, payload) {
  return `[T${payload.turn}-${prefix}] ${payload.text}`;
}

function runTurn() {
  const state = GameRuntime.state;
  if (!state || state.gameOver) {
    stopGame();
    return;
  }

  state.phase = "A";
  const decisionA = agentADecide(state);
  state.prunedBranches = decisionA.prunedBranches;
  state.aStarCost = decisionA.aStarCost;
  applyAgentAAction(state, decisionA.action);
  const summaryA = formatActionSummary("A", {
    turn: state.currentTurn + 1,
    text: `${decisionA.reasoning}. Energy=${state.agentA.energy}`
  });

  if (state.gameOver) {
    appendLog(state, summaryA);
    renderAll(state);
    stopGame();
    return;
  }

  state.phase = "B";
  const decisionB = agentBDecide(state);
  state.fuzzyValues = { ...decisionB.fuzzyValues, urgency: decisionB.urgency };
  applyAgentBAction(state, decisionB.action);
  const summaryB = formatActionSummary("B", {
    turn: state.currentTurn + 1,
    text: `${decisionB.reasoning}. Tokens=${state.agentB.obstacleTokens}`
  });

  finishRound(state, `${summaryA} | ${summaryB}`);
  renderAll(state);

  if (state.gameOver) {
    stopGame();
  }
}

function startGame() {
  if (!GameRuntime.state) {
    GameRuntime.state = initGameState();
  }
  renderAll(GameRuntime.state);
  if (GameRuntime.running) return;
  GameRuntime.running = true;
  GameRuntime.timerId = window.setInterval(runTurn, GameRuntime.interval);
}

function stopGame() {
  if (GameRuntime.timerId) {
    window.clearInterval(GameRuntime.timerId);
    GameRuntime.timerId = null;
  }
  GameRuntime.running = false;
}

function restartGame() {
  stopGame();
  GameRuntime.state = initGameState();
  renderAll(GameRuntime.state);
}

function setSpeed(value) {
  const numeric = Number(value);
  GameRuntime.interval = Math.max(150, 1300 - numeric * 110);
  if (GameRuntime.running) {
    stopGame();
    startGame();
  }
}

function bootGame() {
  cacheUiElements();
  GameRuntime.state = initGameState();
  renderAll(GameRuntime.state);
  UI.elements.start.addEventListener("click", startGame);
  UI.elements.restart.addEventListener("click", restartGame);
  UI.elements.speed.addEventListener("input", (event) => setSpeed(event.target.value));
}

if (typeof window !== "undefined") {
  Object.assign(window, {
    GameRuntime,
    runTurn,
    startGame,
    stopGame,
    restartGame,
    setSpeed,
    bootGame
  });
}
