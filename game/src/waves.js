// STARFORGE SALVAGE — waves.js
// The wave director: decides what falls, when, and in which pattern.
// Patterns — streams, arcs, crosswind gusts — escalate with the wave.
import { FIELD, WAVE } from './config.js';
import { KIND_EMBER, KIND_MINE, KIND_SHARD, spawnItem } from './entities.js';
import { pick, range } from './random.js';

const PATTERNS = ['stream', 'arc', 'scatter', 'minefield'];

export function createDirector() {
  return { clock: 0.6, gustAnnounced: false };
}

function spawnInterval(wave) {
  return Math.max(WAVE.spawnFloor, WAVE.spawnStart - (wave - 1) * WAVE.spawnStep);
}

function mineChance(wave) {
  return Math.min(WAVE.mineChanceMax, WAVE.mineChanceStart + (wave - 1) * WAVE.mineChanceStep);
}

function emberChance(wave) {
  return Math.min(WAVE.emberChanceMax, WAVE.emberChanceStart + (wave - 1) * WAVE.emberChanceStep);
}

/** Drop one shard pattern across the field. */
function dropPattern(world, pattern) {
  const rng = world.rng;
  if (pattern === 'stream') {
    // A vertical stream of shards: easy pickings, with a mine on its edge.
    const x = range(rng, 90, FIELD.width - 90);
    for (let i = 0; i < 4; i += 1) spawnItem(world, KIND_SHARD, x + range(rng, -14, 14), -30 - i * 52);
    if (rng() < 0.55) spawnItem(world, KIND_MINE, Math.max(60, Math.min(FIELD.width - 60, x + (rng() < 0.5 ? -95 : 95))), -40);
  } else if (pattern === 'arc') {
    // An arc of shards, widest at the ends — chase the middle for a graze.
    const cx = range(rng, 320, FIELD.width - 320);
    for (let i = -3; i <= 3; i += 1) {
      spawnItem(world, KIND_SHARD, cx + i * 62, -30 - (3 - Math.abs(i)) * 40);
    }
    if (rng() < 0.5) spawnItem(world, KIND_MINE, cx, -30);
  } else if (pattern === 'minefield') {
    // A row of mines with one shard gap: the risk-reward moment.
    const gap = Math.floor(range(rng, 1, 6));
    for (let i = 0; i < 7; i += 1) {
      const x = 110 + i * 170;
      if (i === gap) spawnItem(world, KIND_SHARD, x, -30);
      else spawnItem(world, KIND_MINE, x + range(rng, -20, 20), -30 - range(rng, 0, 60));
    }
  } else {
    // Scatter: single drops, the bread and butter of wave 1.
    const roll = rng();
    if (roll < mineChance(world.wave)) spawnItem(world, KIND_MINE, range(rng, 50, FIELD.width - 50));
    else if (roll < mineChance(world.wave) + emberChance(world.wave)) spawnItem(world, KIND_EMBER, range(rng, 50, FIELD.width - 50));
    else spawnItem(world, KIND_SHARD, range(rng, 50, FIELD.width - 50));
  }
}

/** Advance the director; call once per frame with the frame time. */
export function stepDirector(director, world, dt) {
  director.clock -= dt;
  if (director.clock > 0) return;
  director.clock = spawnInterval(world.wave) * range(world.rng, 0.8, 1.25);
  // Early waves stay gentle; patterns unlock as the forge heats up.
  const unlocked = world.wave >= 3 ? PATTERNS : world.wave === 2 ? ['stream', 'arc', 'scatter'] : ['scatter', 'stream'];
  dropPattern(world, pick(world.rng, unlocked));
}
