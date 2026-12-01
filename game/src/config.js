// STARFORGE SALVAGE — config.js
// One place for every number that tunes the game: field size, skiff,
// falling things, waves, scoring. Nothing else reads magic numbers.
export const FIELD = { width: 1280, height: 720 };

export const SKIFF = {
  width: 118,
  height: 34,
  y: 636,
  speed: 620, // px per second, keyboard and mouse
  scoopWidth: 92, // the cargo scoop that catches shards
  scoopHeight: 30,
};

export const LIVES_START = 3;
export const INVULN_SECONDS = 1.6; // flashing grace after a hit
export const GRAZE_RADIUS = 110; // a shard caught this close to a mine pays 3x
export const COMBO_STEP = 1; // each graze adds +1 to the combo multiplier
export const COMBO_MAX = 8;

export const SCORE = {
  shard: 10,
  grazeMultiplier: 3,
  waveClearBonus: 50,
};

export const FALL = {
  shardMin: 150,
  shardMax: 260,
  mineMin: 110,
  mineMax: 180,
  emberMin: 300,
  emberMax: 430,
};

export const WAVE = {
  secondsPerWave: 22, // a wave lasts this long, then the forge heats up
  spawnStart: 0.85, // seconds between spawns at wave 1
  spawnFloor: 0.28,
  spawnStep: 0.055, // spawn interval shrinks this much per wave
  speedStep: 0.09, // fall speed grows 9% per wave
  mineChanceStart: 0.16,
  mineChanceStep: 0.025,
  mineChanceMax: 0.42,
  emberChanceStart: 0.1,
  emberChanceStep: 0.02,
  emberChanceMax: 0.34,
};

export const COLORS = {
  spaceTop: '#070b24',
  spaceBottom: '#160a33',
  nebulaViolet: '#7b2ff7',
  nebulaTeal: '#0ea5a5',
  shard: '#ffd166',
  shardCore: '#fff3c4',
  shardCyan: '#4dd8ff',
  mine: '#ff3b5c',
  mineCore: '#ff8fa3',
  ember: '#ff8c2f',
  skiff: '#37f5d3',
  skiffDark: '#0e7a6b',
  hull: '#e8f6ff',
  text: '#f2f7ff',
  dim: '#9db4d8',
  combo: '#ffcf3f',
  danger: '#ff4d6d',
};

export const STEP = 1 / 60;
