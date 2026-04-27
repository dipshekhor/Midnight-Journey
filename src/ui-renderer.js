const UI = {
  cells: [],
  elements: {}
};

function cacheUiElements() {
  UI.elements = {
    grid: document.getElementById("grid"),
    turnInfo: document.getElementById("turn-info"),
    panelA: document.getElementById("panel-a-body"),
    panelB: document.getElementById("panel-b-body"),
    log: document.getElementById("decision-log"),
    overlay: document.getElementById("overlay"),
    overlayTitle: document.getElementById("overlay-title"),
    overlayText: document.getElementById("overlay-text"),
    speed: document.getElementById("speed-slider"),
    start: document.getElementById("start-button"),
    restart: document.getElementById("restart-button")
  };
}

function ensureGrid(state) {
  if (UI.cells.length > 0) return;
  UI.elements.grid.style.setProperty("--grid-size", state.grid.length);
  for (let row = 0; row < state.grid.length; row += 1) {
    for (let col = 0; col < state.grid[row].length; col += 1) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.row = String(row);
      cell.dataset.col = String(col);
      UI.elements.grid.appendChild(cell);
      UI.cells.push(cell);
    }
  }
}

function renderGrid(state) {
  ensureGrid(state);
  for (const cell of UI.cells) {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const type = state.grid[row][col];
    cell.className = `cell cell-${type}`;
    cell.textContent = "";

    if (state.agentA.position.row === row && state.agentA.position.col === col) {
      const dot = document.createElement("span");
      dot.className = "agent agent-a";
      dot.textContent = "A";
      cell.appendChild(dot);
    } else if (state.agentB.position.row === row && state.agentB.position.col === col) {
      const dot = document.createElement("span");
      dot.className = "agent agent-b";
      dot.textContent = "B";
      cell.appendChild(dot);
    }
  }
}

function bar(label, value, max, className) {
  const percent = Math.max(0, Math.min(100, (value / max) * 100));
  return `
    <div class="metric">
      <div class="metric-head"><span>${label}</span><span>${value} / ${max}</span></div>
      <div class="meter"><div class="meter-fill ${className}" style="width:${percent}%"></div></div>
    </div>
  `;
}

function renderPanels(state) {
  UI.elements.turnInfo.textContent = `Turn: ${state.currentTurn} / ${CONFIG.TOTAL_TURNS} | Phase: Agent ${state.phase}`;
  UI.elements.panelA.innerHTML = `
    ${bar("Energy", state.agentA.energy, CONFIG.AGENT_A_ENERGY_START, "energy")}
    ${bar("Tokens", state.agentA.obstacleTokens, CONFIG.AGENT_A_TOKENS_START, "tokens")}
    <div class="info-row"><span>Action</span><strong>${state.lastActionA?.type ?? "Pending"}</strong></div>
    <div class="info-row"><span>Minimax</span><strong>depth=${CONFIG.MINIMAX_DEPTH} cuts=${state.prunedBranches}</strong></div>
    <div class="info-row"><span>A*</span><strong>cost=${state.aStarCost}</strong></div>
  `;
  const fuzzy = state.fuzzyValues;
  UI.elements.panelB.innerHTML = `
    ${bar("Energy", state.agentB.energy, CONFIG.AGENT_B_ENERGY_START, "energy")}
    ${bar("Tokens", state.agentB.obstacleTokens, CONFIG.AGENT_B_TOKENS_START, "tokens")}
    <div class="info-row"><span>Action</span><strong>${state.lastActionB?.type ?? "Pending"}</strong></div>
    <div class="info-row"><span>Urgency</span><strong>${(fuzzy.urgency ?? 0).toFixed(2)}</strong></div>
    <div class="info-grid">
      <span>Near ${Number(fuzzy.dist?.near ?? 0).toFixed(2)}</span>
      <span>Time ${Number(fuzzy.time?.medium ?? fuzzy.time?.low ?? 0).toFixed(2)}</span>
      <span>Energy ${Number(fuzzy.energy?.low ?? 0).toFixed(2)}</span>
      <span>Pressure ${Number(fuzzy.pressure?.high ?? 0).toFixed(2)}</span>
    </div>
  `;
}

function renderLog(state) {
  UI.elements.log.innerHTML = "";
  for (const entry of state.logEntries) {
    const item = document.createElement("div");
    item.className = "log-entry";
    item.textContent = entry;
    UI.elements.log.appendChild(item);
  }
}

function renderOverlay(state) {
  if (!state.gameOver) {
    UI.elements.overlay.hidden = true;
    return;
  }
  UI.elements.overlay.hidden = false;
  UI.elements.overlayTitle.textContent = state.winner === "A" ? "Agent A Delivered The Package" : "Agent B Ran Out The Clock";
  UI.elements.overlayText.textContent = "Press restart to generate a new map and run again.";
}

function renderAll(state) {
  renderGrid(state);
  renderPanels(state);
  renderLog(state);
  renderOverlay(state);
}

if (typeof window !== "undefined") {
  Object.assign(window, {
    UI,
    cacheUiElements,
    renderGrid,
    renderPanels,
    renderLog,
    renderOverlay,
    renderAll
  });
}
