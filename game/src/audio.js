// Sound without sound files: every whistle, kick, cheer and horn is synthesised
// live with the Web Audio API, so the game loads nothing over the network.

let ctx = null;
let master = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    // A rejected resume (headless browser, no audio device) is not a game
    // error; swallow it so it never surfaces as an unhandled rejection.
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

export function unlockAudio() {
  try {
    ensureCtx();
  } catch {
    // Audio is garnish; a browser that refuses it still plays the game.
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone({ freq, freqEnd, dur, type = 'sine', vol = 0.2, when = 0 }) {
  if (muted) return;
  try {
    const c = ensureCtx();
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    /* ignore */
  }
}

function noiseBurst({ dur, vol = 0.2, when = 0, low = 400, high = 4000 }) {
  if (muted) return;
  try {
    const c = ensureCtx();
    const t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = (low + high) / 2;
    bp.Q.value = 0.7;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(t0);
  } catch {
    /* ignore */
  }
}

// A soft boot to the ball.
export function playKick(power = 0.5) {
  tone({ freq: 160, freqEnd: 60, dur: 0.09, type: 'sine', vol: 0.25 + power * 0.3 });
  noiseBurst({ dur: 0.05, vol: 0.1 + power * 0.15, low: 200, high: 1200 });
}

// A short referee whistle: two peeps for a goal, one long blast for full time.
export function playWhistle(blasts = 1) {
  for (let i = 0; i < blasts; i++) {
    const when = i * 0.32;
    tone({ freq: 2350, dur: 0.24, type: 'square', vol: 0.07, when });
    tone({ freq: 2480, dur: 0.24, type: 'square', vol: 0.05, when });
  }
}

export function playFullTimeWhistle() {
  playWhistle(1);
  tone({ freq: 2350, dur: 0.7, type: 'square', vol: 0.07, when: 0.45 });
  tone({ freq: 2480, dur: 0.7, type: 'square', vol: 0.05, when: 0.45 });
}

// The crowd roars: filtered noise swelling, then fading.
export function playCheer(big = false) {
  noiseBurst({ dur: big ? 2.4 : 1.4, vol: big ? 0.5 : 0.3, low: 500, high: 3500 });
  noiseBurst({ dur: big ? 2.0 : 1.0, vol: big ? 0.3 : 0.18, when: 0.15, low: 800, high: 5000 });
}

// A low stadium horn for a goal.
export function playGoalHorn() {
  tone({ freq: 174, dur: 0.9, type: 'sawtooth', vol: 0.16 });
  tone({ freq: 220, dur: 0.9, type: 'sawtooth', vol: 0.14 });
  tone({ freq: 261, dur: 0.9, type: 'sawtooth', vol: 0.12 });
}

export function playClick() {
  tone({ freq: 880, freqEnd: 660, dur: 0.06, type: 'triangle', vol: 0.12 });
}

export function playPass() {
  tone({ freq: 520, freqEnd: 780, dur: 0.08, type: 'triangle', vol: 0.12 });
}
