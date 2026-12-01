// STARFORGE SALVAGE — shots.js
// The staged screenshot scenes behind ?shot=start|play|graze|end.
// Each plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a small autopilot, so every frame is what
// a short real game looks like — and the same seed always gives the same
// frame. The graze scene is staged by hand: a mine parked beside the
// shard the skiff is about to catch, so the combo moment is on screen.
import { FIELD, SKIFF, STEP } from './config.js';
import { EVENT_OVER, KIND_MINE, KIND_SHARD, resetWorld, spawnItem, stepWorld } from './entities.js';
import { stepDirector } from './waves.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.22;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
const MARGIN = 12;

/** Seconds until moving in `direction` runs the skiff into a mine or ember. */
function timeToHit(world, direction, horizon) {
  const x0 = world.skiffX;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - SKIFF.width, Math.max(0, x0 + direction * SKIFF.speed * t));
    const left = x + (SKIFF.width - SKIFF.scoopWidth) / 2;
    const right = x + (SKIFF.width + SKIFF.scoopWidth) / 2;
    for (const item of world.items) {
      if (!item.active || item.kind === KIND_SHARD) continue;
      const y = item.y + item.vy * t;
      if (y + item.radius > SKIFF.y && y - item.radius < SKIFF.y + SKIFF.scoopHeight &&
          item.x + item.radius > left - MARGIN && item.x - item.radius < right + MARGIN) return t;
    }
  }
  return Infinity;
}

/** Of the safe directions, the one toward the lowest shard; else the safest. */
function autopilot(world, horizon) {
  let shard = null;
  for (const item of world.items) {
    if (item.active && item.kind === KIND_SHARD && (shard === null || item.y > shard.y)) shard = item;
  }
  const target = shard === null ? FIELD.width / 2 : shard.x;
  const centre = world.skiffX + SKIFF.width / 2;
  const wanted = target > centre + 8 ? 1 : target < centre - 8 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(world, wanted, horizon);
  for (const dir of DIRECTIONS) {
    if (bestTime === Infinity) break;
    const time = timeToHit(world, dir, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = dir;
    }
  }
  return best;
}

function runForward(world, director, seconds, horizon) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepDirector(director, world, STEP);
    if (stepWorld(world, STEP, autopilot(world, horizon), null) & EVENT_OVER) break;
  }
}

/** Stage the graze moment: mine + shard falling together onto the scoop. */
function stageGraze(world, director) {
  resetWorld(world);
  // Build a little history first so the HUD shows score and combo.
  runForward(world, director, 9, HORIZON_PLAY);
  const grazesBefore = world.grazes;
  // Clear the field and centre the skiff, so the staged moment is framed
  // in the middle of the screen with no stale labels on it.
  world.items = [];
  world.popups = [];
  world.skiffX = FIELD.width / 2 - SKIFF.width / 2;
  const cx = world.skiffX + SKIFF.width / 2;
  const mine = { kind: KIND_MINE, x: cx + 88, y: SKIFF.y - 190, vy: 165, vx: 0, radius: 20, spin: 1.2, phase: 0.6, active: true };
  const shard = { kind: KIND_SHARD, x: cx, y: SKIFF.y - 150, vy: 165, vx: 0, radius: 15, spin: 1.8, phase: 0.4, active: true };
  world.items.push(mine, shard);
  spawnItem(world, KIND_SHARD, cx - 220, -60);
  spawnItem(world, KIND_SHARD, cx + 260, -120);
  // Step until the staged shard is caught (about a second of falling).
  for (let i = 0; i < 90; i += 1) {
    if (stepWorld(world, STEP, autopilot(world, HORIZON_PLAY), null) & EVENT_OVER) break;
    if (world.grazes > grazesBefore) break;
  }
  return { screen: SCREEN_PLAY, best: world.score };
}

/**
 * Set `world` to the named scene and return the screen to draw and the
 * best score to show. Unknown names fall back to the title scene.
 */
export function stageShot(name, world, director) {
  resetWorld(world);
  if (name === 'graze') return stageGraze(world, director);
  if (name !== 'play' && name !== 'end') {
    world.started = false; // ambient drift behind the title: nothing can hit yet
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepDirector(director, world, STEP);
      stepWorld(world, STEP, 0, null);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  runForward(world, director, limit, horizon);
  const over = world.lives === 0;
  if (over && world.score > world.best) world.best = world.score;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.best };
}
