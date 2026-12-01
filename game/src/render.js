// STARFORGE SALVAGE — render.js
// Everything the eye sees, drawn on one canvas: the deep-space forge,
// the skiff and the falling things, the HUD, and the title / pause /
// game-over screens. All art is procedural — no image files at all.
import { COLORS, FIELD, SKIFF } from './config.js';
import { KIND_EMBER, KIND_MINE, KIND_SHARD } from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

/** A field of background stars, seeded once so it never flickers. */
export function makeStars(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < 150; i += 1) {
    stars.push({ x: next() * FIELD.width, y: next() * FIELD.height * 0.85, r: 0.6 + next() * 1.7, tw: next() * Math.PI * 2 });
  }
  return stars;
}

function drawBackground(ctx, stars, time, wind) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, COLORS.spaceTop);
  g.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Two slow nebula glows, drifting with the crosswind.
  ctx.save();
  ctx.globalAlpha = 0.5;
  const nx = 300 + Math.sin(time * 0.07) * 40 + wind * 0.4;
  let neb = ctx.createRadialGradient(nx, 180, 10, nx, 180, 320);
  neb.addColorStop(0, 'rgba(123,47,247,0.34)');
  neb.addColorStop(1, 'rgba(123,47,247,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  neb = ctx.createRadialGradient(1020, 420, 10, 1020, 420, 300);
  neb.addColorStop(0, 'rgba(14,165,165,0.26)');
  neb.addColorStop(1, 'rgba(14,165,165,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();

  for (const s of stars) {
    ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(time * 1.4 + s.tw));
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The forge glow at the floor: everything falls toward the fire.
  const forge = ctx.createLinearGradient(0, FIELD.height - 90, 0, FIELD.height);
  forge.addColorStop(0, 'rgba(255,140,47,0)');
  forge.addColorStop(1, 'rgba(255,140,47,0.4)');
  ctx.fillStyle = forge;
  ctx.fillRect(0, FIELD.height - 90, FIELD.width, 90);
  ctx.fillStyle = '#2a1608';
  ctx.fillRect(0, FIELD.height - 8, FIELD.width, 8);
  ctx.fillStyle = '#ff8c2f';
  ctx.fillRect(0, FIELD.height - 8, FIELD.width, 2);
}

function drawShard(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.phase * 0.4);
  ctx.shadowColor = COLORS.shard;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.shard;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(12, 0);
  ctx.lineTo(0, 17);
  ctx.lineTo(-12, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shardCore;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 9);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, item, time) {
  const pulse = 1 + 0.1 * Math.sin(time * 6 + item.phase);
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = COLORS.mine;
  ctx.shadowBlur = 22;
  // Spikes first, so the bright core sits on top of them.
  ctx.strokeStyle = COLORS.mine;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + item.phase * 0.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.stroke();
  }
  ctx.fillStyle = '#3d0a18';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.mineCore;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-2.5, -2.5, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEmber(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.shadowColor = COLORS.ember;
  ctx.shadowBlur = 14;
  ctx.fillStyle = COLORS.ember;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.quadraticCurveTo(10, 0, 0, 13);
  ctx.quadraticCurveTo(-10, 0, 0, -13);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe1b0';
  ctx.beginPath();
  ctx.arc(0, 1, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSkiff(ctx, world, time) {
  const blink = world.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(world.skiffX + SKIFF.width / 2, SKIFF.y + SKIFF.height / 2);
  if (blink) ctx.globalAlpha = 0.35;
  // Engine flame, flickering under the hull.
  const flame = 16 + Math.sin(time * 31) * 5 + Math.random() * 3;
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.moveTo(-14, SKIFF.height / 2 - 2);
  ctx.lineTo(0, SKIFF.height / 2 + flame);
  ctx.lineTo(14, SKIFF.height / 2 - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(-7, SKIFF.height / 2 - 2);
  ctx.lineTo(0, SKIFF.height / 2 + flame * 0.55);
  ctx.lineTo(7, SKIFF.height / 2 - 2);
  ctx.closePath();
  ctx.fill();
  // Hull: a wide salvage skiff with an open cargo scoop on top.
  ctx.shadowColor = COLORS.skiff;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.skiffDark;
  ctx.beginPath();
  ctx.moveTo(-SKIFF.width / 2, 6);
  ctx.lineTo(-34, -SKIFF.height / 2 + 6);
  ctx.lineTo(34, -SKIFF.height / 2 + 6);
  ctx.lineTo(SKIFF.width / 2, 6);
  ctx.lineTo(40, SKIFF.height / 2 - 4);
  ctx.lineTo(-40, SKIFF.height / 2 - 4);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.skiff;
  ctx.fillRect(-34, -SKIFF.height / 2 + 6, 68, 5);
  // Cockpit dome and scoop rim.
  ctx.fillStyle = COLORS.hull;
  ctx.beginPath();
  ctx.arc(0, -SKIFF.height / 2 + 8, 10, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = COLORS.shard;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-46, -SKIFF.height / 2 + 2);
  ctx.lineTo(46, -SKIFF.height / 2 + 2);
  ctx.stroke();
  ctx.restore();
}

function drawLivesIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = COLORS.skiff;
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.lineTo(-9, -8);
  ctx.lineTo(9, -8);
  ctx.lineTo(16, 4);
  ctx.lineTo(11, 9);
  ctx.lineTo(-11, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  // Top bar: lives left, score centre, wave right — always visible.
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4,8,24,0.55)';
  ctx.fillRect(0, 0, FIELD.width, 86);

  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('LIVES', 24, 24);
  for (let i = 0; i < 3; i += 1) {
    if (i < world.lives) drawLivesIcon(ctx, 52 + i * 40, 56, 1);
    else {
      ctx.save();
      ctx.globalAlpha = 0.25;
      drawLivesIcon(ctx, 52 + i * 40, 56, 1);
      ctx.restore();
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD.width / 2, 22);
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 56);

  // Combo meter under the score.
  if (world.combo > 0) {
    const w = 180;
    const frac = world.combo / 8;
    ctx.fillStyle = 'rgba(255,207,63,0.25)';
    ctx.fillRect(FIELD.width / 2 - w / 2, 82, w, 7);
    ctx.fillStyle = COLORS.combo;
    ctx.fillRect(FIELD.width / 2 - w / 2, 82, w * frac, 7);
    ctx.fillStyle = COLORS.combo;
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(`COMBO x${Math.max(1, world.combo)}`, FIELD.width / 2, 104);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('WAVE', FIELD.width - 24, 24);
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillText(String(world.wave), FIELD.width - 24, 56);
  ctx.restore();

  // Wind indicator, small, bottom-left.
  if (Math.abs(world.wind) > 12) {
    ctx.save();
    ctx.fillStyle = COLORS.dim;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(world.wind > 0 ? 'WIND →' : '← WIND', 24, FIELD.height - 24);
    ctx.restore();
  }
}

function drawPopups(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 22px system-ui, sans-serif';
  for (const p of world.popups) {
    const age = 1 - (p.until - world.time) / 1.1;
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y - age * 34);
  }
  ctx.restore();
}

function drawFlash(ctx, world) {
  if (!world.flash || world.time > world.flashUntil) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = world.flash.color;
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.shadowColor = world.flash.color;
  ctx.shadowBlur = 24;
  ctx.fillText(world.flash.text, FIELD.width / 2, 200);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`LIVES LEFT: ${world.lives}`, FIELD.width / 2, 240);
  ctx.restore();
}

function centred(ctx, text, y, font, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(text, FIELD.width / 2, y);
  ctx.restore();
}

function drawTitle(ctx, world, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,24,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  centred(ctx, 'STARFORGE', 178, '800 92px system-ui, sans-serif', COLORS.shard);
  centred(ctx, 'SALVAGE', 268, '800 92px system-ui, sans-serif', COLORS.skiff);
  centred(ctx, 'Catch falling starlight. Graze the void. Salvage the forge.', 330, '600 24px system-ui, sans-serif', COLORS.text);
  centred(ctx, 'Pilot the salvage skiff. Catch star-shards in your scoop.', 400, '500 21px system-ui, sans-serif', COLORS.dim);
  centred(ctx, 'Dodge void-mines and ember-debris — one hit costs a life.', 432, '500 21px system-ui, sans-serif', COLORS.dim);
  centred(ctx, 'Catch a shard close to a mine: GRAZE pays 3x and builds your COMBO.', 464, '700 21px system-ui, sans-serif', COLORS.combo);
  centred(ctx, '← →  or  A / D  to steer  •  mouse steers too  •  P pause  •  M mute', 530, '600 20px system-ui, sans-serif', COLORS.text);
  centred(ctx, 'PRESS SPACE OR CLICK TO LAUNCH', 592, '800 26px system-ui, sans-serif', COLORS.shard);
  if (best > 0) centred(ctx, `BEST SCORE  ${best}`, 648, '700 20px system-ui, sans-serif', COLORS.shardCyan);
  ctx.restore();
}

function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,24,0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  centred(ctx, 'PAUSED', 320, '800 72px system-ui, sans-serif', COLORS.text);
  centred(ctx, 'P to resume  •  R to restart', 400, '600 22px system-ui, sans-serif', COLORS.dim);
  ctx.restore();
}

function drawOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,4,16,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  centred(ctx, 'GAME OVER', 190, '800 84px system-ui, sans-serif', COLORS.danger);
  centred(ctx, world.overReason || 'THE FORGE CLAIMS ANOTHER SKIFF', 262, '700 24px system-ui, sans-serif', COLORS.text);
  centred(ctx, 'FINAL SCORE', 340, '700 18px system-ui, sans-serif', COLORS.dim);
  centred(ctx, String(world.score), 396, '800 72px system-ui, sans-serif', COLORS.shard);
  const isBest = world.score > 0 && world.score >= world.best;
  centred(ctx, isBest ? '★ NEW BEST ★' : `BEST  ${world.best}`, 458, '800 24px system-ui, sans-serif', COLORS.combo);
  centred(ctx, `WAVE REACHED  ${world.wave}      SHARDS SALVAGED  ${world.shardsCaught}      GRAZES  ${world.grazes}`, 516, '600 22px system-ui, sans-serif', COLORS.text);
  centred(ctx, 'PRESS R OR CLICK TO SALVAGE AGAIN', 592, '800 26px system-ui, sans-serif', COLORS.shard);
  ctx.restore();
}

/** Draw one frame: background, items, skiff, HUD, overlays. */
export function drawFrame(ctx, world, screen, stars, best) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake * 22, (Math.random() - 0.5) * world.shake * 22);
  }
  drawBackground(ctx, stars, world.time, world.wind);
  for (const item of world.items) {
    if (!item.active) continue;
    if (item.kind === KIND_SHARD) drawShard(ctx, item);
    else if (item.kind === KIND_MINE) drawMine(ctx, item, world.time);
    else if (item.kind === KIND_EMBER) drawEmber(ctx, item);
  }
  if (screen !== SCREEN_TITLE) drawSkiff(ctx, world, world.time);
  drawPopups(ctx, world);
  drawHud(ctx, world);
  // The hit flash belongs to live play; the game-over screen states the
  // cause itself, so the two never stack on top of each other.
  if (screen === SCREEN_PLAY) drawFlash(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  else if (screen === SCREEN_PAUSE) drawPause(ctx);
  else if (screen === SCREEN_OVER) drawOver(ctx, world);
  ctx.restore();
}
