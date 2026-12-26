/* Wind, a clock, a worn-out piano somewhere, and the recorded cast. */
const Sound = (() => {
  let ac, master, music, noise, on = true, next = 0, step = 0, voice = null, voiceOn = true;
  const mid = n => 440 * 2 ** ((n - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);
  const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const tone = (f, t, d, v, type = 'sine', out = master, a = .005) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; env(g, t, a, v, d); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + .1); };
  const hiss = (t, d, v, f0, f1, q = .8) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; s.loopStart = Math.random(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, .01, v, d); s.connect(b).connect(g).connect(master); s.start(t); s.stop(t + d + .1); };
  /* an old upright: slightly out of tune, soft hammers */
  const piano = (n, t, v, d = 2.6) => { const f = mid(n) * (1 + rnd(-.0016, .0016)); tone(f, t, d, v, 'triangle', music); tone(f * 1.004, t, d * .8, v * .45, 'sine', music); tone(f * 2.01, t, d * .4, v * .22, 'sine', music); tone(f * 4.03, t, .16, v * .12, 'sine', music); };
  const CH = [[41, [60, 63, 65, 68]], [46, [58, 62, 65, 68]], [39, [58, 62, 65, 67]], [44, [60, 63, 67, 70]], [43, [58, 62, 65, 68]], [36, [58, 61, 64, 68]], [41, [56, 60, 63, 67]], [36, [58, 64, 66, 70]]];
  const play = () => { while (next < ac.currentTime + 1.4) { const b = step % 8, c = CH[(step / 8 | 0) % CH.length], len = 60 / 58 / 1, t = next + rnd(0, .025);
      if (b === 0) piano(c[0], t, .16, 3.4); if (b === 4) piano(c[0] + 7, t, .08, 2.4);
      if (b === 2 || (b === 6 && Math.random() < .5)) c[1].slice(0, 3).forEach((n, i) => piano(n, t + i * .02, .045));
      if (Math.random() < [.1, .5, 0, .55, .2, .5, 0, .35][b]) piano(c[1][Math.random() * 4 | 0] + 12, t + (Math.random() < .3 ? len * .5 : 0), rnd(.05, .085), 2.2);
      if (Math.random() < .5) hiss(next + rnd(0, len), .012, rnd(.02, .07), 3000, 2500, 2);
      step++; next += len; } };
  const start = () => { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = on ? .85 : 0; master.connect(ac.destination);
      music = ac.createGain(); music.gain.value = .75; const lp = ac.createBiquadFilter(), d = ac.createDelay(1), fb = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = 2300; d.delayTime.value = .19; fb.gain.value = .3; music.connect(lp).connect(master); lp.connect(d); d.connect(fb).connect(d); fb.connect(master);
      noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const a = noise.getChannelData(0); let l = 0; for (let i = 0; i < a.length; i++) { l = (l + .05 * (Math.random() * 2 - 1)) / 1.02; a[i] = l * 5; }
      [[260, .5, .05, .07], [620, 5, .03, .11]].forEach(([f, q, v, r]) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), m = ac.createGain(), o2 = ac.createOscillator(), m2 = ac.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; o.frequency.value = r; m.gain.value = v * .7; o2.frequency.value = r * .6; m2.gain.value = f * .35; o.connect(m).connect(g.gain); o2.connect(m2).connect(b.frequency); s.connect(b).connect(g).connect(master); s.start(); o.start(); o2.start(); });
      next = ac.currentTime + .5; setInterval(() => { if (!document.hidden && ac.state === 'running') { if (next < ac.currentTime) next = ac.currentTime + .1; play(); } }, 300);
    } catch (e) { ac = null; } };
  document.addEventListener('visibilitychange', () => { if (!/FourthFloorTV/.test(navigator.userAgent)) return; if (document.hidden) { hush(); ac && ac.suspend(); } else if (ac) ac.resume(); });
  const fx = { tap: t => hiss(t, .05, .12, 1500, 800), page: t => { hiss(t, .2, .3, 900, 3000); hiss(t + .1, .15, .16, 2600, 1200); }, find: t => [65, 72, 77].forEach((n, i) => tone(mid(n), t + i * .1, 1.6, .07)), tick: t => { tone(1900, t, .02, .05, 'square'); hiss(t, .03, .16, 3000, 2000); },
    clunk: t => { tone(82, t, .3, .35); hiss(t, .1, .4, 700, 200); }, bell: t => [1, 2.76, 5.4].forEach((m, i) => tone(1180 * m, t, 2 - i * .5, .12 / (i + 1))), wrong: t => { piano(48, t, .2, 1.5); piano(49, t + .02, .2, 1.5); },
    solve: t => { [41, 53, 60, 65, 68, 72, 77].forEach((n, i) => piano(n, t + i * .09, .14, 3.2)); }, lift: t => { tone(58, t, 2.6, .25, 'sawtooth'); tone(87, t, 2.6, .08, 'triangle'); hiss(t, 2.6, .25, 300, 500); [1180, 3250].forEach(f => tone(f, t + 2.7, 1.6, .09)); hiss(t + 3, .4, .5, 1800, 500); }, power: t => { tone(70, t, .8, .3); hiss(t, .4, .4, 2000, 150); } };
  const duck = v => { if (ac) music.gain.setTargetAtTime(v, ac.currentTime, .25); };
  const hush = () => { if (voice) { voice.onended = null; voice.pause(); voice = null; } duck(.75); };
  const say = (id, done) => { hush(); if (!voiceOn || !on) return; const a = voice = new Audio('audio/' + id + '.mp3'); duck(.2); a.onended = () => { if (voice === a) { voice = null; duck(.75); done && done(); } }; a.onerror = () => { if (voice === a) { voice = null; duck(.75); } }; const p = a.play(); p && p.catch(() => { if (voice === a) { voice = null; duck(.75); } }); };
  return { start, say, hush, fx: n => { if (ac && on) fx[n](ac.currentTime + .01); }, toggle: () => { on = !on; start(); if (!on) hush(); if (ac) master.gain.setTargetAtTime(on ? .85 : 0, ac.currentTime, .1); }, toggleVoice: () => { voiceOn = !voiceOn; if (!voiceOn) hush(); }, get on() { return on; }, get voice() { return voiceOn; } };
})();
