(() => {
  const GRID_COLS = 20;
  const GRID_ROWS = 20;
  const INITIAL_STEP_MS = 130;
  const MIN_STEP_MS = 70;
  const STEP_DROP_EVERY = 5;

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const startBtn = document.getElementById("start-btn");

  const state = {
    mode: "menu",
    score: 0,
    snake: [],
    direction: "right",
    nextDirection: "right",
    food: { x: 0, y: 0 },
    growth: 0,
    stepMs: INITIAL_STEP_MS,
    accumulatorMs: 0,
    lastFrameMs: performance.now(),
    scriptedFoodQueue: [],
  };

  const directionVectors = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  const opposite = {
    up: "down",
    down: "up",
    left: "right",
    right: "left",
  };

  function resizeCanvas() {
    const size = Math.max(320, Math.min(window.innerWidth * 0.92, window.innerHeight * 0.84, 760));
    const px = Math.floor(size);
    canvas.style.width = `${px}px`;
    canvas.style.height = `${px}px`;
  }

  function randomCell() {
    return {
      x: Math.floor(Math.random() * GRID_COLS),
      y: Math.floor(Math.random() * GRID_ROWS),
    };
  }

  function isSnakeCell(x, y) {
    return state.snake.some((segment) => segment.x === x && segment.y === y);
  }

  function spawnFood() {
    while (state.scriptedFoodQueue.length > 0) {
      const next = state.scriptedFoodQueue.shift();
      if (!isSnakeCell(next.x, next.y)) {
        state.food = next;
        return;
      }
    }

    for (let i = 0; i < 200; i += 1) {
      const cell = randomCell();
      if (!isSnakeCell(cell.x, cell.y)) {
        state.food = cell;
        return;
      }
    }
    state.food = { x: 0, y: 0 };
  }

  function setMode(nextMode) {
    state.mode = nextMode;
    if (nextMode === "menu") {
      startBtn.textContent = "Start Game";
      startBtn.style.display = "inline-block";
    } else if (nextMode === "gameover") {
      startBtn.textContent = "Play Again";
      startBtn.style.display = "inline-block";
    } else {
      startBtn.style.display = "none";
    }
  }

  function resetGame() {
    state.score = 0;
    state.direction = "right";
    state.nextDirection = "right";
    state.growth = 0;
    state.stepMs = INITIAL_STEP_MS;
    state.accumulatorMs = 0;

    const centerX = Math.floor(GRID_COLS / 2);
    const centerY = Math.floor(GRID_ROWS / 2);
    state.snake = [
      { x: centerX, y: centerY },
      { x: centerX - 1, y: centerY },
      { x: centerX - 2, y: centerY },
    ];
    state.scriptedFoodQueue = [{ x: Math.min(GRID_COLS - 1, centerX + 4), y: centerY }];

    spawnFood();
    setMode("playing");
  }

  function trySetDirection(nextDirection) {
    if (state.mode !== "playing") return;
    if (!directionVectors[nextDirection]) return;
    if (opposite[state.direction] === nextDirection) return;
    state.nextDirection = nextDirection;
  }

  function moveSnake() {
    state.direction = state.nextDirection;
    const vector = directionVectors[state.direction];
    const head = state.snake[0];
    const nextHead = { x: head.x + vector.x, y: head.y + vector.y };

    const hitWall =
      nextHead.x < 0 ||
      nextHead.x >= GRID_COLS ||
      nextHead.y < 0 ||
      nextHead.y >= GRID_ROWS;
    if (hitWall) {
      setMode("gameover");
      return;
    }

    const hitSelf = state.snake.some((segment) => segment.x === nextHead.x && segment.y === nextHead.y);
    if (hitSelf) {
      setMode("gameover");
      return;
    }

    state.snake.unshift(nextHead);

    if (nextHead.x === state.food.x && nextHead.y === state.food.y) {
      state.score += 1;
      state.growth += 1;
      const stepReduction = Math.floor(state.score / STEP_DROP_EVERY);
      state.stepMs = Math.max(MIN_STEP_MS, INITIAL_STEP_MS - stepReduction * 8);
      spawnFood();
    }

    if (state.growth > 0) {
      state.growth -= 1;
    } else {
      state.snake.pop();
    }
  }

  function update(dtSeconds) {
    if (state.mode !== "playing") return;
    state.accumulatorMs += dtSeconds * 1000;
    while (state.accumulatorMs >= state.stepMs && state.mode === "playing") {
      state.accumulatorMs -= state.stepMs;
      moveSnake();
    }
  }

  function drawBoard() {
    const width = canvas.width;
    const height = canvas.height;
    const cellW = width / GRID_COLS;
    const cellH = height / GRID_ROWS;

    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#d8f1a5");
    gradient.addColorStop(1, "#a9d477");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(45, 94, 33, 0.16)";
    ctx.lineWidth = 1;
    for (let x = 1; x < GRID_COLS; x += 1) {
      ctx.beginPath();
      ctx.moveTo(x * cellW, 0);
      ctx.lineTo(x * cellW, height);
      ctx.stroke();
    }
    for (let y = 1; y < GRID_ROWS; y += 1) {
      ctx.beginPath();
      ctx.moveTo(0, y * cellH);
      ctx.lineTo(width, y * cellH);
      ctx.stroke();
    }

    const foodRadius = Math.min(cellW, cellH) * 0.35;
    ctx.fillStyle = "#c92525";
    ctx.beginPath();
    ctx.arc(
      (state.food.x + 0.5) * cellW,
      (state.food.y + 0.5) * cellH,
      foodRadius,
      0,
      Math.PI * 2
    );
    ctx.fill();

    state.snake.forEach((segment, index) => {
      const pad = Math.min(cellW, cellH) * 0.08;
      ctx.fillStyle = index === 0 ? "#1e6d22" : "#2f8f36";
      ctx.fillRect(
        segment.x * cellW + pad,
        segment.y * cellH + pad,
        cellW - pad * 2,
        cellH - pad * 2
      );
    });

    ctx.fillStyle = "#16360f";
    ctx.font = "bold 30px Trebuchet MS";
    ctx.fillText(`Score: ${state.score}`, 20, 40);
  }

  function drawOverlay(title, subtitle) {
    const width = canvas.width;
    const height = canvas.height;
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#193712";
    ctx.textAlign = "center";
    ctx.font = "bold 56px Trebuchet MS";
    ctx.fillText(title, width / 2, height / 2 - 26);
    ctx.font = "bold 24px Trebuchet MS";
    ctx.fillText(subtitle, width / 2, height / 2 + 20);
    ctx.textAlign = "left";
  }

  function render() {
    drawBoard();

    if (state.mode === "menu") {
      drawOverlay("Snake", "Press Start or Enter");
    } else if (state.mode === "paused") {
      drawOverlay("Paused", "Press P or Space to continue");
    } else if (state.mode === "gameover") {
      drawOverlay("Game Over", "Press Enter or Play Again");
    }
  }

  function renderGameToText() {
    const payload = {
      mode: state.mode,
      coordinate_system: "origin at top-left; x increases right; y increases downward; units are grid cells",
      grid: { cols: GRID_COLS, rows: GRID_ROWS },
      score: state.score,
      step_ms: state.stepMs,
      snake: {
        direction: state.direction,
        next_direction: state.nextDirection,
        growth_pending: state.growth,
        segments: state.snake.map((segment) => ({ x: segment.x, y: segment.y })),
      },
      food: { x: state.food.x, y: state.food.y },
      controls: {
        arrows_or_wasd: "move",
        p_or_space: "pause/resume",
        f: "fullscreen toggle",
        enter: "start/restart",
      },
      fullscreen: Boolean(document.fullscreenElement),
    };
    return JSON.stringify(payload);
  }

  const isAutomatedRun = navigator.webdriver === true;

  function mainLoop(nowMs) {
    const dt = Math.min(0.05, (nowMs - state.lastFrameMs) / 1000);
    state.lastFrameMs = nowMs;
    if (!isAutomatedRun) {
      update(dt);
    }
    render();
    requestAnimationFrame(mainLoop);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();

    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }

    if (key === "arrowup" || key === "w") trySetDirection("up");
    if (key === "arrowdown" || key === "s") trySetDirection("down");
    if (key === "arrowleft" || key === "a") trySetDirection("left");
    if (key === "arrowright" || key === "d") trySetDirection("right");

    if (key === "p" || key === " ") {
      if (state.mode === "playing") {
        setMode("paused");
      } else if (state.mode === "paused") {
        setMode("playing");
      }
    }

    if (key === "f" || (isAutomatedRun && key === "b")) {
      toggleFullscreen();
    }

    if (key === "enter") {
      if (state.mode === "menu" || state.mode === "gameover") {
        resetGame();
      }
    }

    if (event.key === "Escape" && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  });

  startBtn.addEventListener("click", () => {
    resetGame();
  });

  window.addEventListener("resize", resizeCanvas);
  document.addEventListener("fullscreenchange", resizeCanvas);

  window.render_game_to_text = renderGameToText;
  window.advanceTime = (ms) => {
    const steps = Math.max(1, Math.round(ms / (1000 / 60)));
    const dt = ms / steps / 1000;
    for (let i = 0; i < steps; i += 1) {
      update(dt);
    }
    render();
  };

  resizeCanvas();
  setMode("menu");
  spawnFood();
  state.snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  render();
  requestAnimationFrame(mainLoop);
})();
