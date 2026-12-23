/**
 * G0994 – Medical Supply
 * Core game configuration and entity definitions.
 */
window.GAME_CONFIG = {
  canvasWidth: 900,
  canvasHeight: 540,
  player: {
    width: 78,
    height: 30,
    speed: 420,
    bottomMargin: 28,
    startingLives: 3,
  },
  spawn: {
    baseIntervalMs: 1150,
    minIntervalMs: 420,
    intervalStepPerWaveMs: 70,
    waveDurationSeconds: 18,
  },
  items: [
    {
      type: "medkit",
      label: "+",
      color: "#22c55e",
      points: 10,
      size: 28,
      baseSpeed: 155,
      weight: 42,
      isHazard: false,
    },
    {
      type: "vaccine",
      label: "V",
      color: "#38bdf8",
      points: 25,
      size: 26,
      baseSpeed: 195,
      weight: 22,
      isHazard: false,
    },
    {
      type: "blood",
      label: "B",
      color: "#f43f5e",
      points: 15,
      size: 27,
      baseSpeed: 175,
      weight: 18,
      isHazard: false,
    },
    {
      type: "hazard",
      label: "!",
      color: "#f59e0b",
      points: 0,
      size: 30,
      baseSpeed: 185,
      weight: 18,
      isHazard: true,
    },
  ],
};
