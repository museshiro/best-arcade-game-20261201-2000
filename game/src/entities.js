// STARFORGE SALVAGE — entities.js
// The falling things and the skiff: what they are, how they move, and
// what happens when the skiff meets one. Pure rules, no drawing here.
import { COLORS, COMBO_MAX, COMBO_STEP, FALL, FIELD, GRAZE_RADIUS, INVULN_SECONDS, LIVES_START, SCORE, SKIFF, WAVE } from './config.js';
import { makeRng, range } from './random.js';

export const KIND_SHARD = 'shard';
export const KIND_MINE = 'mine';
export const KIND_EMBER = 'ember';
export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_WAVE = 4;

export function createWorld(seed) {
  return {
    seed,
    rng: makeRng(seed),
    time: 0,
    score: 0,
    best: 0,
    lives: LIVES_START,
    wave: 1,
    waveClock: 0,
    combo: 0,
    comboBest: 0,
    shardsCaught: 0,
    shardsMissed: 0,
    grazes: 0,
    skiffX: FIELD.width / 2 - SKIFF.width / 2,
    skiffTargetX: null,
    invuln: 0,
    shake: 0,
    wind: 0, // crosswind push, px/s, set by the wave director
    windClock: 0,
    flash: null, // { text, color, until } — the cause of the last hit
    flashUntil: 0,
    popups: [], // floating "+30 GRAZE!" labels {x,y,text,color,until}
    items: [], // falling things {kind,x,y,vy,vx,radius,spin,phase,active}
    over: false,
    overReason: '',
    started: false,
  };
}

/** Put a fresh run back to wave 1, keeping the best score. */
export function resetWorld(world) {
  const best = world.best;
  const fresh = createWorld(world.seed + 1);
  fresh.best = best;
  Object.assign(world, fresh);
  world.started = true;
}

/** Spawn one falling thing of the given kind at x. */
export function spawnItem(world, kind, x, y = -30) {
  const speedScale = 1 + (world.wave - 1) * 0.09;
  const base =
    kind === KIND_SHARD ? range(world.rng, FALL.shardMin, FALL.shardMax)
    : kind === KIND_MINE ? range(world.rng, FALL.mineMin, FALL.mineMax)
    : range(world.rng, FALL.emberMin, FALL.emberMax);
  world.items.push({
    kind,
    x,
    y,
    vy: base * speedScale,
    vx: range(world.rng, -24, 24),
    radius: kind === KIND_SHARD ? 15 : kind === KIND_MINE ? 20 : 10,
    spin: range(world.rng, -2.4, 2.4),
    phase: range(world.rng, 0, Math.PI * 2),
    active: true,
  });
}

function nearestMineDistance(world, x, y) {
  let nearest = Infinity;
  for (const item of world.items) {
    if (!item.active || item.kind !== KIND_MINE) continue;
    const dx = item.x - x;
    const dy = item.y - y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < nearest) nearest = d;
  }
  return nearest;
}

function addPopup(world, x, y, text, color) {
  // Keep the label on screen even when the event happened at an edge.
  const clampedX = Math.max(110, Math.min(FIELD.width - 110, x));
  world.popups.push({ x: clampedX, y, text, color, until: world.time + 1.1 });
  if (world.popups.length > 12) world.popups.shift();
}

function catchShard(world, item) {
  item.active = false;
  world.shardsCaught += 1;
  const nearMine = nearestMineDistance(world, item.x, item.y);
  const grazed = nearMine <= GRAZE_RADIUS;
  if (grazed) {
    world.combo = Math.min(COMBO_MAX, world.combo + COMBO_STEP);
    world.grazes += 1;
    if (world.combo > world.comboBest) world.comboBest = world.combo;
  }
  const mult = grazed ? SCORE.grazeMultiplier : 1;
  const points = SCORE.shard * mult * Math.max(1, world.combo);
  world.score += points;
  addPopup(
    world,
    item.x,
    item.y - 18,
    grazed ? `+${points} GRAZE x${world.combo}` : `+${points}`,
    grazed ? COLORS.combo : COLORS.shardCore,
  );
  return { grazed, points };
}

function hitSkiff(world, item, causeText) {
  item.active = false;
  world.lives -= 1;
  world.combo = 0;
  world.invuln = INVULN_SECONDS;
  world.shake = 0.55;
  world.flash = { text: causeText, color: COLORS.danger };
  world.flashUntil = world.time + 2.2;
  world.overReason = causeText;
  if (world.lives <= 0) {
    world.over = true;
    if (world.score > world.best) world.best = world.score;
  }
  return EVENT_HIT;
}

function skiffHitbox(world) {
  return {
    left: world.skiffX + (SKIFF.width - SKIFF.scoopWidth) / 2,
    right: world.skiffX + (SKIFF.width + SKIFF.scoopWidth) / 2,
    top: SKIFF.y,
    bottom: SKIFF.y + SKIFF.scoopHeight,
  };
}

/**
 * Advance the world one fixed step. `steer` is -1/0/+1 from the keys;
 * `pointerX` steers toward the mouse when given. Returns event flags.
 */
export function stepWorld(world, dt, steer, pointerX) {
  if (world.over) return 0;
  let events = 0;
  world.time += dt;
  world.waveClock += dt;

  // Wave clock: a new wave every WAVE.secondsPerWave, with a fanfare flag.
  const waveLength = WAVE.secondsPerWave;
  if (world.waveClock >= waveLength) {
    world.waveClock -= waveLength;
    world.wave += 1;
    world.score += SCORE.waveClearBonus;
    addPopup(world, FIELD.width / 2, 260, `WAVE ${world.wave}  +${SCORE.waveClearBonus}`, COLORS.shardCyan);
    events |= EVENT_WAVE;
  }

  // Crosswind gusts come and go, pushing everything sideways.
  world.windClock -= dt;
  if (world.windClock <= 0) {
    world.windClock = range(world.rng, 3.5, 7);
    world.wind = range(world.rng, -70, 70);
  }

  // Move the skiff: keys answer in the same frame; the mouse steers
  // toward the pointer with a capped speed so it never teleports.
  if (steer !== 0) {
    world.skiffTargetX = null;
    world.skiffX += steer * SKIFF.speed * dt;
  } else if (pointerX !== null && pointerX !== undefined) {
    const centre = world.skiffX + SKIFF.width / 2;
    const delta = pointerX - centre;
    const maxStep = SKIFF.speed * dt;
    world.skiffX += Math.max(-maxStep, Math.min(maxStep, delta));
  }
  world.skiffX = Math.max(0, Math.min(FIELD.width - SKIFF.width, world.skiffX));

  if (world.invuln > 0) world.invuln -= dt;
  if (world.shake > 0) world.shake -= dt;

  const box = skiffHitbox(world);
  for (const item of world.items) {
    if (!item.active) continue;
    item.y += item.vy * dt;
    item.x += (item.vx + world.wind) * dt;
    item.phase += item.spin * dt;
    if (item.x < 8) { item.x = 8; item.vx = Math.abs(item.vx); }
    if (item.x > FIELD.width - 8) { item.x = FIELD.width - 8; item.vx = -Math.abs(item.vx); }

    // Reached the forge floor: a shard lost breaks the combo.
    if (item.y > FIELD.height + 30) {
      item.active = false;
      if (item.kind === KIND_SHARD) {
        world.shardsMissed += 1;
        if (world.combo > 0) addPopup(world, item.x, FIELD.height - 60, 'COMBO LOST', COLORS.danger);
        world.combo = 0;
      }
      continue;
    }

    const overlaps =
      item.x + item.radius > box.left && item.x - item.radius < box.right &&
      item.y + item.radius > box.top && item.y - item.radius < box.bottom;
    if (!overlaps || !world.started) continue;
    if (item.kind === KIND_SHARD) {
      catchShard(world, item);
    } else if (world.invuln <= 0) {
      events |= hitSkiff(world, item, item.kind === KIND_MINE ? 'HIT BY A VOID-MINE' : 'HIT BY EMBER-DEBRIS');
      if (world.over) events |= EVENT_OVER;
    }
  }
  world.items = world.items.filter((item) => item.active);
  world.popups = world.popups.filter((p) => p.until > world.time);
  return events;
}
