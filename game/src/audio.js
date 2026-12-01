// STARFORGE SALVAGE — audio.js
// All sound is synthesized with WebAudio oscillators: no audio files,
// no network, nothing to load. Created lazily on the first user gesture
// so browsers allow it; M toggles mute.
export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // A quiet two-note bass pulse that keeps the forge humming while playing.
  const BASS_LINE = [55, 55, 65.41, 49];

  function ensure() {
    if (context) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    return context;
  }

  function tone(freq, seconds, type, volume, when = 0, slideTo = null) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** Bright two-note chime when a shard lands in the scoop. */
    catch(grazed) {
      tone(grazed ? 1244 : 880, 0.12, 'sine', 0.22);
      tone(grazed ? 1866 : 1318, 0.18, 'sine', 0.18, 0.06);
    },
    /** High ping layered on a graze catch. */
    grazePing() {
      tone(2093, 0.22, 'triangle', 0.16, 0, 1568);
    },
    /** Low thud + noise burst when the skiff is hit. */
    explosion() {
      tone(160, 0.5, 'sawtooth', 0.3, 0, 38);
      tone(90, 0.4, 'square', 0.18, 0.02, 30);
    },
    /** Rising fanfare when a new wave starts. */
    waveFanfare(wave) {
      const base = 392 + Math.min(wave, 8) * 12;
      tone(base, 0.14, 'triangle', 0.2);
      tone(base * 1.25, 0.14, 'triangle', 0.2, 0.12);
      tone(base * 1.5, 0.26, 'triangle', 0.22, 0.24);
    },
    /** Short click for menu / pause actions. */
    click() {
      tone(660, 0.07, 'square', 0.1);
    },
    startMusic() {
      if (musicTimer !== null || !ensure()) return;
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const freq = BASS_LINE[musicStep % BASS_LINE.length];
        musicStep += 1;
        tone(freq, 0.5, 'triangle', 0.07);
      }, 480);
    },
    stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
