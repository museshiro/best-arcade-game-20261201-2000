// STARFORGE SALVAGE — main.js
// The game loop and screen state machine: title → play → pause → over.
// Wires input, audio, the wave director and the renderer together.
import { FIELD, STEP } from './config.js';
import { createWorld, resetWorld, stepWorld, EVENT_HIT, EVENT_OVER, EVENT_WAVE } from './entities.js';
import { createDirector, stepDirector } from './waves.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawFrame, makeStars, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'starforge-salvage-best';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Storage may be unavailable; the best score is a nicety, not a rule.
  }
}

export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const audio = createAudio();
  const stars = makeStars(20261201);
  const world = createWorld(1337);
  world.best = loadBest();
  const director = createDirector();
  let screen = SCREEN_TITLE;
  let lastEvents = 0;

  // Deterministic staged scenes for screenshots: ?shot=start|play|graze|end
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    const staged = stageShot(shot, world, director);
    screen = staged.screen;
    world.best = Math.max(world.best, staged.best);
    drawFrame(ctx, world, screen, stars, world.best);
    return { world, screen };
  }

  function launch() {
    audio.unlock();
    audio.click();
    resetWorld(world);
    world.best = loadBest();
    director.clock = 0.6;
    input.clearPointer();
    screen = SCREEN_PLAY;
    audio.startMusic();
  }

  function gameOver() {
    screen = SCREEN_OVER;
    audio.stopMusic();
    audio.explosion();
    if (world.score > loadBest()) saveBest(world.score);
  }

  let last = performance.now();
  let accumulator = 0;
  let seenCaught = 0;
  let seenGrazes = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.1) dt = 0.1;

    // Global keys, whatever the screen.
    if (input.takePressed('KeyM')) {
      const muted = audio.toggleMute();
      world.flash = { text: muted ? 'SOUND OFF' : 'SOUND ON', color: '#9db4d8' };
      world.flashUntil = world.time + 1;
    }
    if (screen === SCREEN_TITLE) {
      if (input.takePressed('Space') || input.takePressed('Enter') || input.takeClick()) launch();
      stepWorld(world, dt, 0, null); // ambient drift behind the title
      stepDirector(director, world, dt);
    } else if (screen === SCREEN_PLAY) {
      if (input.takePressed('KeyP') || input.takePressed('Escape')) {
        audio.click();
        audio.stopMusic();
        screen = SCREEN_PAUSE;
      } else {
        accumulator += dt;
        while (accumulator >= STEP) {
          accumulator -= STEP;
          stepDirector(director, world, STEP);
          lastEvents = stepWorld(world, STEP, input.steer(), input.mouseX());
          if (lastEvents & EVENT_WAVE) audio.waveFanfare(world.wave);
          if (lastEvents & EVENT_HIT) audio.explosion();
          if (lastEvents & EVENT_OVER) gameOver();
        }
        // Catch chime (and the graze ping on top) the frame a shard lands.
        if (world.shardsCaught > seenCaught) {
          audio.catch(world.grazes > seenGrazes);
          if (world.grazes > seenGrazes) audio.grazePing();
          seenCaught = world.shardsCaught;
          seenGrazes = world.grazes;
        }
      }
    } else if (screen === SCREEN_PAUSE) {
      if (input.takePressed('KeyP') || input.takePressed('Escape') || input.takePressed('Space')) {
        audio.click();
        screen = SCREEN_PLAY;
        audio.startMusic();
      } else if (input.takePressed('KeyR')) launch();
    } else if (screen === SCREEN_OVER) {
      if (input.takePressed('KeyR') || input.takePressed('Space') || input.takePressed('Enter') || input.takeClick()) launch();
    }
    drawFrame(ctx, world, screen, stars, Math.max(world.best, loadBest()));
  }

  requestAnimationFrame(frame);
  return { world, screen };
}

// Boot when the page loads.
window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  startGame(canvas);
});
