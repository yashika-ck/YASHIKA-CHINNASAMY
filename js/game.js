/**
 * G0994 – Medical Supply
 * Main game controller, loop, rendering, and UI bindings.
 */
(() => {
  const cfg = window.GAME_CONFIG;

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const ui = {
    hud: document.getElementById("hud"),
    score: document.getElementById("hud-score"),
    supplies: document.getElementById("hud-supplies"),
    wave: document.getElementById("hud-wave"),
    lives: document.getElementById("hud-lives"),
    menuScreen: document.getElementById("screen-menu"),
    pauseScreen: document.getElementById("screen-pause"),
    gameoverScreen: document.getElementById("screen-gameover"),
    howToPlay: document.getElementById("how-to-play"),
    touchControls: document.getElementById("touch-controls"),
    finalScore: document.getElementById("final-score"),
    finalSupplies: document.getElementById("final-supplies"),
    finalWave: document.getElementById("final-wave"),
    btnStart: document.getElementById("btn-start"),
    btnHow: document.getElementById("btn-how"),
    btnPause: document.getElementById("btn-pause"),
    btnRestart: document.getElementById("btn-restart"),
    btnResume: document.getElementById("btn-resume"),
    btnMenu: document.getElementById("btn-menu"),
    btnPlayAgain: document.getElementById("btn-play-again"),
    btnGameoverMenu: document.getElementById("btn-gameover-menu"),
    btnLeft: document.getElementById("btn-left"),
    btnRight: document.getElementById("btn-right"),
  };

  const state = {
    mode: "menu", // menu | playing | paused | gameover
    score: 0,
    supplies: 0,
    wave: 1,
    lives: cfg.player.startingLives,
    elapsedSeconds: 0,
    spawnTimerMs: 0,
    items: [],
    floatingTexts: [],
    lastFrameTime: 0,
    keys: { left: false, right: false },
    player: {
      x: cfg.canvasWidth / 2 - cfg.player.width / 2,
      y: cfg.canvasHeight - cfg.player.height - cfg.player.bottomMargin,
      width: cfg.player.width,
      height: cfg.player.height,
    },
  };

  function resetGameState() {
    state.score = 0;
    state.supplies = 0;
    state.wave = 1;
    state.lives = cfg.player.startingLives;
    state.elapsedSeconds = 0;
    state.spawnTimerMs = 450;
    state.items = [];
    state.floatingTexts = [];
    state.keys.left = false;
    state.keys.right = false;
    state.player.x = cfg.canvasWidth / 2 - state.player.width / 2;
    state.player.y = cfg.canvasHeight - state.player.height - cfg.player.bottomMargin;
    updateHud();
  }

  function setMode(nextMode) {
    state.mode = nextMode;

    ui.menuScreen.hidden = nextMode !== "menu";
    ui.pauseScreen.hidden = nextMode !== "paused";
    ui.gameoverScreen.hidden = nextMode !== "gameover";

    const inRun = nextMode === "playing" || nextMode === "paused";
    ui.hud.hidden = !inRun && nextMode !== "gameover";
    ui.btnPause.hidden = !inRun;
    ui.btnRestart.hidden = !inRun;
    ui.touchControls.hidden = nextMode !== "playing";
    ui.btnPause.textContent = nextMode === "paused" ? "Resume" : "Pause";

    if (nextMode === "gameover") {
      ui.finalScore.textContent = String(state.score);
      ui.finalSupplies.textContent = String(state.supplies);
      ui.finalWave.textContent = String(state.wave);
    }
  }

  function startGame() {
    resetGameState();
    setMode("playing");
    state.lastFrameTime = performance.now();
  }

  function togglePause() {
    if (state.mode === "playing") {
      setMode("paused");
    } else if (state.mode === "paused") {
      setMode("playing");
      state.lastFrameTime = performance.now();
    }
  }

  function updateHud() {
    ui.score.textContent = String(state.score);
    ui.supplies.textContent = String(state.supplies);
    ui.wave.textContent = String(state.wave);
    const filled = "♥".repeat(Math.max(0, state.lives));
    const empty = "♡".repeat(Math.max(0, cfg.player.startingLives - state.lives));
    ui.lives.textContent = filled + empty;
  }

  function pickItemTemplate() {
    const totalWeight = cfg.items.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const item of cfg.items) {
      roll -= item.weight;
      if (roll <= 0) return item;
    }
    return cfg.items[0];
  }

  function spawnItem() {
    const template = pickItemTemplate();
    const margin = 24;
    const x = margin + Math.random() * (cfg.canvasWidth - template.size - margin * 2);
    const speedBonus = (state.wave - 1) * 18;

    state.items.push({
      ...template,
      x,
      y: -template.size,
      speed: template.baseSpeed + speedBonus + Math.random() * 24,
    });
  }

  function addFloatingText(text, x, y, color) {
    state.floatingTexts.push({
      text,
      x,
      y,
      color,
      alpha: 1,
    });
  }

  function isColliding(a, b) {
    return (
      a.x < b.x + b.size &&
      a.x + a.width > b.x &&
      a.y < b.y + b.size &&
      a.y + a.height > b.y
    );
  }

  function update(dtSeconds) {
    if (state.mode !== "playing") return;

    state.elapsedSeconds += dtSeconds;
    const computedWave = 1 + Math.floor(state.elapsedSeconds / cfg.spawn.waveDurationSeconds);
    if (computedWave !== state.wave) {
      state.wave = computedWave;
      addFloatingText(`Wave ${state.wave}`, cfg.canvasWidth / 2, 120, "#38bdf8");
      updateHud();
    }

    // Move player
    let dir = 0;
    if (state.keys.left) dir -= 1;
    if (state.keys.right) dir += 1;
    state.player.x += dir * cfg.player.speed * dtSeconds;
    state.player.x = Math.max(0, Math.min(cfg.canvasWidth - state.player.width, state.player.x));

    // Spawn falling supplies & hazards
    state.spawnTimerMs -= dtSeconds * 1000;
    if (state.spawnTimerMs <= 0) {
      spawnItem();
      const interval = Math.max(
        cfg.spawn.minIntervalMs,
        cfg.spawn.baseIntervalMs - (state.wave - 1) * cfg.spawn.intervalStepPerWaveMs
      );
      state.spawnTimerMs = interval;
    }

    // Update items
    const nextItems = [];
    for (const item of state.items) {
      item.y += item.speed * dtSeconds;

      if (isColliding(state.player, item)) {
        if (item.isHazard) {
          state.lives -= 1;
          addFloatingText("-1", item.x + item.size / 2, item.y, "#f59e0b");
          updateHud();
          if (state.lives <= 0) {
            setMode("gameover");
            return;
          }
        } else {
          state.score += item.points;
          state.supplies += 1;
          addFloatingText(`+${item.points}`, item.x + item.size / 2, item.y, item.color);
          updateHud();
        }
        continue;
      }

      if (item.y <= cfg.canvasHeight + item.size) {
        nextItems.push(item);
      }
    }
    state.items = nextItems;

    // Update floating feedback texts
    state.floatingTexts = state.floatingTexts
      .map((ft) => ({
        ...ft,
        y: ft.y - 42 * dtSeconds,
        alpha: ft.alpha - 1.15 * dtSeconds,
      }))
      .filter((ft) => ft.alpha > 0);
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, cfg.canvasHeight);
    grad.addColorStop(0, "#0b1a26");
    grad.addColorStop(1, "#112838");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cfg.canvasWidth, cfg.canvasHeight);

    // Subtle clinical grid
    ctx.strokeStyle = "rgba(148, 210, 224, 0.06)";
    ctx.lineWidth = 1;
    const gridSize = 45;
    for (let x = 0; x <= cfg.canvasWidth; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, cfg.canvasHeight);
      ctx.stroke();
    }
    for (let y = 0; y <= cfg.canvasHeight; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cfg.canvasWidth, y);
      ctx.stroke();
    }

    // Floor lane
    ctx.fillStyle = "rgba(20, 184, 166, 0.08)";
    ctx.fillRect(0, cfg.canvasHeight - 66, cfg.canvasWidth, 66);
    ctx.strokeStyle = "rgba(20, 184, 166, 0.35)";
    ctx.beginPath();
    ctx.moveTo(0, cfg.canvasHeight - 66);
    ctx.lineTo(cfg.canvasWidth, cfg.canvasHeight - 66);
    ctx.stroke();
  }

  function drawPlayer() {
    const p = state.player;
    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.beginPath();
    ctx.roundRect(p.x + 4, p.y + p.height - 2, p.width - 8, 8, 4);
    ctx.fill();

    // Medical transport tray/unit
    ctx.fillStyle = "#e2f5f3";
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.width, p.height, 8);
    ctx.fill();

    ctx.fillStyle = "#14b8a6";
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.width, 9, [8, 8, 0, 0]);
    ctx.fill();

    // Red/Teal medical cross badge
    const cx = p.x + p.width / 2;
    const cy = p.y + p.height / 2 + 4;
    ctx.fillStyle = "#0f766e";
    ctx.fillRect(cx - 2.5, cy - 7, 5, 14);
    ctx.fillRect(cx - 7, cy - 2.5, 14, 5);
  }

  function drawItems() {
    for (const item of state.items) {
      const radius = item.isHazard ? 4 : 7;
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.roundRect(item.x, item.y, item.size, item.size, radius);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = item.isHazard ? "#1f1300" : "#ffffff";
      ctx.font = "bold 16px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.label, item.x + item.size / 2, item.y + item.size / 2 + 1);
    }
  }

  function drawFloatingTexts() {
    for (const ft of state.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.fillStyle = ft.color;
      ctx.font = "bold 17px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function render() {
    drawBackground();
    drawItems();
    drawPlayer();
    drawFloatingTexts();
  }

  function loop(now) {
    const dtSeconds = Math.min(0.05, (now - state.lastFrameTime) / 1000 || 0);
    state.lastFrameTime = now;
    update(dtSeconds);
    render();
    requestAnimationFrame(loop);
  }

  // Event listeners
  ui.btnStart.addEventListener("click", startGame);
  ui.btnPlayAgain.addEventListener("click", startGame);
  ui.btnRestart.addEventListener("click", startGame);
  ui.btnPause.addEventListener("click", togglePause);
  ui.btnResume.addEventListener("click", togglePause);
  ui.btnMenu.addEventListener("click", () => {
    resetGameState();
    setMode("menu");
  });
  ui.btnGameoverMenu.addEventListener("click", () => {
    resetGameState();
    setMode("menu");
  });
  ui.btnHow.addEventListener("click", () => {
    ui.howToPlay.hidden = !ui.howToPlay.hidden;
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      state.keys.left = true;
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      state.keys.right = true;
    } else if (event.key === "p" || event.key === "P" || event.key === "Escape") {
      if (state.mode === "playing" || state.mode === "paused") {
        togglePause();
      }
    }
  });

  window.addEventListener("keyup", (event) => {
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      state.keys.left = false;
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      state.keys.right = false;
    }
  });

  // Pointer / touch buttons
  const bindHold = (button, keyName) => {
    const down = (e) => {
      e.preventDefault();
      state.keys[keyName] = true;
    };
    const up = () => {
      state.keys[keyName] = false;
    };
    button.addEventListener("pointerdown", down);
    button.addEventListener("pointerup", up);
    button.addEventListener("pointerleave", up);
    button.addEventListener("pointercancel", up);
  };
  bindHold(ui.btnLeft, "left");
  bindHold(ui.btnRight, "right");

  // Initial draw
  setMode("menu");
  state.lastFrameTime = performance.now();
  requestAnimationFrame(loop);
})();
