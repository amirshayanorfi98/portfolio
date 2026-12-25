/* Every sound here is made in the browser: noise, sines and one plucked-string model. No files. */
window.Sound = (function () {
  let ac, master, wet, dry, amb = {}, on = false, noiseB, t0 = 0;
  const now = () => ac.currentTime, rnd = (a, b) => a + Math.random() * (b - a);
  function noise(sec, col) { const n = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (col) { b = (b + .02 * w) / 1.02; d[i] = b * 3.2; } else d[i] = w; } const f = ac.sampleRate * .2 | 0; for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[d.length - f + i] * (1 - k); } return n; }
  function boot() {
    if (ac) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); master = ac.createGain(); master.gain.value = 0; const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 4; master.connect(cp).connect(ac.destination);
    const len = ac.sampleRate * 3.2, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < len; i++) { const k = i / len, a = .55 * Math.pow(1 - k, 2) + .04; l += (Math.random() * 2 - 1 - l) * a; d[i] = l * Math.pow(1 - k, 2.7); } }
    const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = .9; wet.connect(cv).connect(master); dry = ac.createGain(); dry.connect(master); noiseB = [noise(6, 0), noise(8, 1)];
  }
  const out = (n, w) => { n.connect(dry); if (w) { const g = ac.createGain(); g.gain.value = w; n.connect(g).connect(wet); } };
  function bed(o) {              // {noise:[colour, type, freq, q, gain, lfoRate, lfoDepth], tones:[[f, gain, type]], trem}
    const g = ac.createGain(); g.gain.value = 0; out(g, o.wet == null ? .35 : o.wet);
    (o.noise || []).forEach(([c, ty, f, q, a, r, d]) => { const s = ac.createBufferSource(); s.buffer = noiseB[c]; s.loop = true; s.playbackRate.value = rnd(.9, 1.1); const b = ac.createBiquadFilter(); b.type = ty; b.frequency.value = f; b.Q.value = q; const v = ac.createGain(); v.gain.value = a; const l = ac.createOscillator(), ld = ac.createGain(); l.frequency.value = r; ld.gain.value = d; l.connect(ld).connect(b.frequency); const l2 = ac.createOscillator(), l2d = ac.createGain(); l2.frequency.value = r * .63; l2d.gain.value = a * .45; l2.connect(l2d).connect(v.gain); s.connect(b).connect(v).connect(g); s.start(); l.start(); l2.start(); });
    (o.tones || []).forEach(([f, a, ty]) => { for (const k of [-1, 1]) { const s = ac.createOscillator(); s.type = ty || 'sine'; s.frequency.value = f; s.detune.value = k * rnd(2, 6); const v = ac.createGain(); v.gain.value = a * .5; const l = ac.createOscillator(), ld = ac.createGain(); l.frequency.value = rnd(.05, .16); ld.gain.value = a * .28; l.connect(ld).connect(v.gain); s.connect(v).connect(g); s.start(); l.start(); } });
    return { g, ev: o.ev, next: 0, w: 0 };
  }
  // one-shots
  const env = (g, a, d, v) => { const t = now(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function tone(f, v, d, w, ty, to) { const s = ac.createOscillator(), g = ac.createGain(); s.type = ty || 'sine'; s.frequency.value = f; if (to) s.frequency.exponentialRampToValueAtTime(to, now() + d * .5); env(g, .004, d, v); s.connect(g); out(g, w); s.start(); s.stop(now() + d + .1); }
  function hiss(f, q, v, a, d, w, ty, to, dl) { const s = ac.createBufferSource(); s.buffer = noiseB[0]; const b = ac.createBiquadFilter(); b.type = ty || 'bandpass'; b.frequency.value = f; b.Q.value = q; const t = now() + (dl || 0); if (to) b.frequency.exponentialRampToValueAtTime(to, t + a + d); const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); s.connect(b).connect(g); out(g, w); s.start(t, Math.random() * 4); s.stop(t + a + d + .1); }
  function pluck(f, v) { const sr = ac.sampleRate, n = Math.round(sr / f), L = sr * 2.6 | 0, b = ac.createBuffer(1, L, sr), d = b.getChannelData(0), r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = (Math.random() * 2 - 1) * (i < n * .5 ? 1 : .6); let p = 0, l = 0; for (let i = 0; i < L; i++) { const q = (p + 1) % n, y = r[p]; r[p] = (.5 * r[p] + .5 * r[q]) * .9965; l += (y - l) * .42; d[i] = l * Math.min(1, i / 60); p = q; } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); out(g, .5); s.start(); }
  const api = {
    get on() { return on; },
    toggle(v) { boot(); if (!ac) return false; on = v == null ? !on : v; if (on) ac.resume(); master.gain.cancelScheduledValues(now()); master.gain.setTargetAtTime(on ? .85 : 0, now(), on ? .5 : .12); return on; },
    duck(v) { if (ac && on) master.gain.setTargetAtTime(v ? 0 : .85, now(), .25); },
    world(i, w) {                 // weight of each world's bed, called every frame
      if (!ac || !on) return; const b = amb[i] || (amb[i] = BEDS[i] ? bed(BEDS[i]) : null); if (!b) return; if (Math.abs(w - b.w) > .01 || (w === 0 && b.w)) { b.g.gain.setTargetAtTime(w, now(), .25); b.w = w; }
      if (w > .35 && b.ev && now() > b.next) { if (b.next) b.ev(w); b.next = now() + rnd(...(BEDS[i].every || [2, 5])); }
    },
    knock(n) { if (!on) return; for (let k = 0; k < n; k++) setTimeout(() => { tone(96, .85, .16, .7, 'sine', 58); tone(212, .22, .07, .5, 'triangle'); hiss(900, .8, .28, .002, .05, .5); }, k * 330); },
    string(k, a) { if (on) pluck([82.41, 110, 146.83, 196, 246.94, 329.63][k] * 2, Math.min(.5, .16 + a * .34)); },
    drop() { if (!on) return; const f = rnd(620, 1100); tone(f, .16, .22, 1, 'sine', f * 1.9); },
    rub(v) { if (on) hiss(rnd(2400, 4200), 3, Math.min(.07, v), .02, .12, .2); }, scratch(v) { if (on) hiss(rnd(3200, 5200), 1.6, Math.min(.05, v), .01, .07, .15); },
    pass(v) { if (on) { hiss(240, .7, .16 * v, .5, .9, .8, 'bandpass', 900); tone(55, .22 * v, 1.4, .3, 'sine', 38); } },
    open() { if (!on) return; hiss(120, .6, .30, 1.2, 2.6, 1, 'lowpass', 1800); [146.83, 220, 293.66, 329.63, 440].forEach((f, i) => setTimeout(() => { const s = ac.createOscillator(), g = ac.createGain(); s.type = i % 2 ? 'sine' : 'triangle'; s.frequency.value = f; const t = now(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + 1.6); g.gain.exponentialRampToValueAtTime(.0001, t + 6); s.connect(g); out(g, .9); s.start(); s.stop(t + 6.2); }, i * 170)); }
  };
  const wind = [1, 'bandpass', 240, .6, .55, .07, 110], BEDS = {
    0: { noise: [wind], tones: [[36.7, .16], [55, .07], [110, .012]] },
    1: { noise: [[1, 'lowpass', 190, .5, .5, .1, 40]], tones: [[41.2, .15], [61.7, .05]], ev() { tone(48, .5, .22, .1, 'sine', 40); setTimeout(() => tone(46, .34, .2, .1, 'sine', 38), 230); }, every: [1.05, 1.15] },
    2: { noise: [[1, 'lowpass', 150, .4, .5, .06, 30]], tones: [[49, .15], [73.4, .07], [587.3, .006], [880, .003]] },
    3: { noise: [[1, 'bandpass', 420, .7, .42, .13, 160]], tones: [[73.4, .09], [110, .04], [293.7, .008]], ev() { api.drop(); }, every: [1.6, 4.5], wet: .6 },
    4: { noise: [[0, 'bandpass', 2600, 6, .010, .2, 700], [1, 'lowpass', 220, .5, .35, .08, 60]], tones: [[58.3, .10], [211, .014], [347, .009], [521, .006], [733, .003]], wet: .8 },
    5: { noise: [[1, 'lowpass', 160, .5, .25, .05, 30]], tones: [[82.4, .07], [123.5, .025]], ev() { pluck([164.8, 196, 246.9, 220][Math.random() * 4 | 0], .10); }, every: [2.6, 5] },
    6: { noise: [[1, 'bandpass', 330, .5, .5, .09, 140]], tones: [[65.4, .08], [98, .04]], ev() { const f = 1046.5; [1, 2.76, 5.4].forEach((m, i) => tone(f * m, [.035, .014, .006][i], 2.6 / (i + 1), 1)); }, every: [4, 8] },
    7: { noise: [[1, 'lowpass', 300, .5, .3, .06, 60]], tones: [[55, .09], [82.4, .04], [164.8, .008]], ev() { hiss(5200, 8, .03, .003, .05, .4); setTimeout(() => hiss(4300, 8, .024, .003, .06, .4), 170); }, every: [2.2, 5] },
    8: { noise: [[1, 'lowpass', 420, .4, .75, .5, 160]], tones: [[51.9, .10], [77.8, .04]], ev() { for (let i = 0; i < 5; i++) hiss(rnd(1200, 5200), 5, rnd(.02, .10), .001, rnd(.01, .04), .25, 'bandpass', 0, rnd(0, .8)); }, every: [.35, .9] },
    9: { noise: [[1, 'bandpass', 520, .5, .22, .07, 160]], tones: [[73.4, .08], [110, .05], [220, .010, 'triangle']], ev() { for (let i = 0; i < 3; i++) hiss(rnd(3000, 4800), 2, .022, .02, .11, .2, 'bandpass', 0, i * .16); }, every: [1.6, 3.4] },
    10: { noise: [[1, 'lowpass', 340, .4, .6, .4, 120]], tones: [[46.2, .13], [69.3, .05]], ev() { tone(rnd(1900, 2300), .05, .35, 1, 'triangle'); hiss(3200, 2, .13, .001, .05, .9); }, every: [1.5, 3.1] },
    11: { noise: [wind], tones: [[36.7, .14], [55, .05]] }, 12: { noise: [wind], tones: [[36.7, .15], [73.4, .05]] }
  };
  return api;
})();
