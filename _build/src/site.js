(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], root = document.documentElement;
  const W = window.WORLDS, F = window.FILMS, { sm, mix, clamp } = window.Dive, BASE = document.body.dataset.base || '';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]flat\b/.test(location.search), hover = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const cv = $('#gl'), secs = $$('.w'), wall = $('#films'), last = $('#contact'), squares = $$('.hatches a'); let dive = null;
  if (!calm) try { dive = window.Dive(cv, W, BASE + 'a/'); } catch (e) { console.warn('dive', e); }
  if (dive) root.classList.replace('flat', 'live'); else [['night', 'hero'], ['the-scribe', 'scribe_ink']].forEach(([id, n]) => { const p = $('#' + id + ' .plate'); if (p) { $('source', p).srcset = BASE + 'a/' + n + '_t.webp'; $('img', p).src = BASE + 'a/' + n + '_w.webp'; } });

  // ---------- films open over the page ----------
  const dlg = $('#player'), vid = $('video', dlg); let back = null, order = $$('.door').map(d => d.dataset.film);
  function play(slug) {
    const f = F[slug]; if (!f) return false; back = back || document.activeElement; $('.p-title', dlg).textContent = f.title; const fa = $('.p-fa', dlg); fa.textContent = f.fa || ''; fa.hidden = !f.fa; $('.p-log', dlg).textContent = f.logline; $('.p-credit', dlg).textContent = f.credit; vid.poster = BASE + f.poster; vid.src = BASE + f.src; dlg.dataset.film = slug;
    if (!dlg.open) { dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); } window.Sound.duck(true); const p = vid.play(); if (p && p.catch) p.catch(() => {}); return true;
  }
  const step = d => { const i = order.indexOf(dlg.dataset.film); play(order[(i + d + order.length) % order.length]); };
  function shut() { vid.pause(); vid.removeAttribute('src'); vid.load(); window.Sound.duck(false); $$('.door.open').forEach(d => d.classList.remove('open')); if (back && back.focus) back.focus({ preventScroll: true }); back = null; }
  dlg.addEventListener('close', shut); $('.p-close', dlg).onclick = () => dlg.close(); $('.p-next', dlg).onclick = () => step(1); $('.p-prev', dlg).onclick = () => step(-1); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-film]'); if (!a || a === dlg || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; if (!F[a.dataset.film]) return; e.preventDefault();
    if (a.classList.contains('door')) { a.classList.add('open'); window.Sound.knock(1); back = a; setTimeout(() => play(a.dataset.film), calm ? 0 : 520); } else play(a.dataset.film);
  });

  // ---------- the wall of doors ----------
  const wake = d => { const v = $('video', d); if (!v || calm) return; if (!v.src) v.src = BASE + v.dataset.src; const p = v.play(); if (p && p.catch) p.catch(() => {}); d.classList.add('on'); }, doze = d => { const v = $('video', d); if (v && v.src) v.pause(); d.classList.remove('on'); };
  $$('.door').forEach(d => { d.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') wake(d); }); d.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') doze(d); }); d.addEventListener('focus', () => { if (d.matches(':focus-visible')) wake(d); }); d.addEventListener('blur', () => doze(d)); });
  if (!hover && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? (e.target.classList.add('ajar'), wake(e.target)) : (e.target.classList.remove('ajar'), doze(e.target))), { rootMargin: '-34% 0px -40% 0px' }); $$('.door').forEach(d => io.observe(d)); }

  // the address is kept by the owner in /contact.json; until it exists the line stays hidden
  const mail = $('[data-mail]'); if (mail && window.fetch && /amirshayanorfi\.com$/.test(location.hostname)) fetch('/contact.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(c => { if (c && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email || '')) { $('a', mail).href = 'mailto:' + c.email; mail.hidden = false; } }).catch(() => {});

  // ---------- sound ----------
  const snd = $('.sound'); function label() { const v = window.Sound.on; snd.setAttribute('aria-pressed', v); $('.st', snd).textContent = v ? 'on' : 'off'; }
  snd.onclick = () => { window.Sound.toggle(); label(); }; if (!dive) snd.hidden = true;
  if (!dive) { $$('[data-go]').forEach(b => b.onclick = () => { const t = document.getElementById(b.dataset.go); if (t) t.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }); const d = $('.shut .btn'); if (d) d.onclick = () => last.classList.add('is-open'); return; }

  // ---------- the take ----------
  let H = 1, S = [], cW = 0, q = 1, y = scrollY, cur = scrollY, prev = scrollY, sp = 0, ptr = [0, 0], tgt = [0, 0], look = [0, 0], moved = false, t0 = performance.now(), last_ = t0, intro = 0, started = 0, fly = null, tone = '', act = -1, hot = false, peek = 0, wallTop = 0, aboutTop = 0, doorTop = 0, ready = 0, frames = 0, passed = -1, wasOpen = false, calmAt = 0, still = 0;
  // how sharp the picture is drawn: standing still, and in flight. Set by measuring this machine, then kept in step with it
  let rest = 1, flight = .8, now_ = 1, hiR = 1, hiF = 1, aR = 12, aF = 12, good = 0;
  function measure() { H = cv.clientHeight || innerHeight; cW = innerWidth; S = secs.map(s => ({ el: s, copy: $('.copy', s), top: s.offsetTop, hold: +s.dataset.hold, go: +s.dataset.go || 0, tone: s.dataset.tone || 'dark' })); wallTop = wall.offsetTop; aboutTop = $('#about').offsetTop; doorTop = last.offsetTop; }
  function fit() { const w = innerWidth, cap = Math.min(devicePixelRatio || 1, w < 820 ? 2 : 1.6), px = w * H * cap * cap, max = w < 820 ? 1.7e6 : 2.9e6; const d = (px > max ? cap * Math.sqrt(max / px) : cap) * q; if (dive.size(w, H, d)) { S.forEach(s => s.on = null); fill(true); } }
  addEventListener('resize', () => { const wide = innerWidth !== cW; const y0 = scrollY, st = at(y0); measure(); if (wide || Math.abs(cv.height / cv.width - H / innerWidth) > .02) { fit(); if (wide && st) { const z = S[st.i]; scrollTo(0, z.top + (st.hold * z.hold + st.t * z.go) * H); } } });
  function at(p) { if (!S.length) return null; for (let i = S.length - 1; i >= 0; i--) if (p >= S[i].top - 1 || i === 0) { const s = S[i], u = (p - s.top) / H; return { i, hold: clamp(u / s.hold, 0, 1), t: clamp((u - s.hold) / s.go, 0, 1) }; } }
  // pictures arrive in the order they are met
  let filling = false; async function fill(again) { if (filling && !again) return; filling = true; const st = at(scrollY) || { i: 0 }, seq = [...new Set([st.i, Math.min(st.i + 1, W.length - 1), 0, 1])]; for (let i = 0; i < W.length; i++) if (!seq.includes(i)) seq.push(i); for (const i of seq) if (W[i]) { await dive.load(i); if (i === st.i + 1 || i === W.length - 1) begin(); } filling = false; }
  function tune() {
    if (tune.done || !dive.have(0) || !dive.have(1)) return; tune.done = true; dive.set({ time: 3, look: [0, 0], ptr: [5, 5], speed: 0, z: .4, intro: 1, peek: 0, door: 0, rs: 1 });
    try { let a = dive.probe({ i: 0, hold: .3, t: 0 }, 1, 2); if (a > 20) { dive.lite(true); q = a > 45 ? .7 : .84; fit(); a = dive.probe({ i: 0, hold: .3, t: 0 }, 1, 2); }
      dive.set({ speed: .5 }); const b = dive.probe({ i: 0, hold: 1, t: .5 }, .6, 2); rest = hiR = clamp(Math.sqrt(13 / a), .55, 1); flight = hiF = clamp(.6 * Math.sqrt(10 / b), .36, 1); now_ = rest; tune.a = a; tune.b = b; } catch (e) { }
  }
  function begin() { if (started) return; if (!navigator.webdriver) tune(); started = performance.now(); root.classList.add('lit'); }

  function flyTo(p, ms, then, out) { const a = scrollY, b = Math.max(0, Math.round(p)); fly = { a, b, t: performance.now(), ms: ms || clamp(1300 + Math.abs(b - a) / H * 620, 1500, 6200), then, out }; }
  // two turns of the wheel are enough: when the hand rests in the middle of a flight, the flight finishes on its own
  let held = false, dirn = 1, lastY = scrollY, lastMove = 0; addEventListener('scroll', () => { const n = scrollY; if (!fly && n !== lastY) { dirn = n > lastY ? 1 : -1; lastMove = performance.now(); } lastY = n; }, { passive: true });
  addEventListener('touchstart', () => held = true, { passive: true }); ['touchend', 'touchcancel', 'mouseup'].forEach(n => addEventListener(n, () => { held = false; lastMove = performance.now(); }, { passive: true })); addEventListener('mousedown', e => { if (e.clientX >= root.clientWidth) held = true; }, { passive: true });
  function carry(now) {
    if (fly || held || !lastMove || now - lastMove < 130 || dlg.open || y >= wallTop) return; const z = at(y); if (!z) return; const s = S[z.i], n = S[z.i + 1], tail = !n && z.t >= .985; if (!tail && (z.t <= .03 || z.t >= .985) || y > wallTop - 6) return; const fwd = dirn > 0 ? z.t > .07 : !tail && z.t > .93;
    const p = fwd ? (n ? n.top + n.hold * H * .12 : wallTop) : s.top + s.hold * H * .82, left = Math.abs(p - y) / (s.go * H); lastMove = 0; flyTo(p, clamp(420 + left * 1150, 480, 1500), null, true);
  }
  const toWorld = (i, ms) => { const s = S[i]; if (!s) return; dive.load(i).then(() => flyTo(s.top + s.hold * H * .16, ms)); };
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(n => addEventListener(n, e => { if (n === 'keydown' && !/^(Arrow|Page|Home|End| )/.test(e.key)) return; if (n === 'mousedown' && e.clientX < root.clientWidth) return; fly = null; }, { passive: true }));
  $$('[data-go]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); if (b.dataset.knock) { if (!window.Sound.on) { window.Sound.toggle(true); label(); } window.Sound.knock(+b.dataset.knock); } const id = b.dataset.go, i = secs.findIndex(s => s.id === id); setTimeout(() => toWorld(i, 3000), b.dataset.knock ? 760 : 0); }));
  squares.forEach((a, k) => a.addEventListener('click', e => { e.preventDefault(); const i = secs.findIndex(s => '#' + s.id === a.getAttribute('href')); if (i >= 0) toWorld(i); else flyTo(wallTop, 2200); }));
  $$('.top a[href^="#"]').forEach(a => a.addEventListener('click', e => { const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); const p = a.getAttribute('href') === '#night' ? 0 : t.offsetTop; if (Math.abs(p - scrollY) > H * 2.4) { root.classList.add('cut'); setTimeout(() => { scrollTo(0, p); cur = prev = p; setTimeout(() => root.classList.remove('cut'), 120); }, 320); } else flyTo(p, 1500); history.replaceState(null, '', a.getAttribute('href')); }));
  secs.forEach((s, i) => s.addEventListener('focusin', () => { const p = S[i], c = scrollY; if (c < p.top - H * .1 || c > p.top + p.hold * H) scrollTo(0, p.top + p.hold * H * .3); }));

  addEventListener('keydown', e => { if (e.altKey || e.metaKey || e.ctrlKey || dlg.open || !/^Arrow(Left|Right)$/.test(e.key) || scrollY > wallTop) return; const st = at(cur), n = e.key === 'ArrowRight' ? st.i + 1 : st.hold < .1 ? st.i - 1 : st.i; e.preventDefault(); if (n >= S.length) flyTo(wallTop, 2400); else if (n >= 0) toWorld(n); });
  // pointer: a torch, a finger in the water, a hand on the strings
  function point(x, py) { tgt = [x / innerWidth * 2 - 1, 1 - py / H * 2]; if (!moved) ptr = tgt.slice(); moved = true; }
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') point(e.clientX, e.clientY); }, { passive: true }); addEventListener('touchstart', e => { const t = e.touches[0]; point(t.clientX, t.clientY); ptr = tgt.slice(); lp = null; }, { passive: true }); addEventListener('touchmove', e => { const t = e.touches[0]; point(t.clientX, t.clientY); }, { passive: true });
  let lp = null, dripAt = 0;
  function play_(st, dt) {
    const L = dive.local(st.i); if (!L || !moved) { lp = null; return; } const w = W[st.i], m = L.m, g = L.g, v = lp && lp.i === st.i ? Math.hypot(m[0] - lp.m[0], m[1] - lp.m[1]) : 0;
    if (lp && lp.i === st.i && st.t < .25) {
      if (w.fx === 4 && v > .002) { dripAt += v; if (dripAt > .075) { dripAt = 0; dive.ripple(m[0], m[1], clamp(.25 + v * 14, .25, .9)); if (Math.random() < .25) window.Sound.drop(); } }
      if (w.fx === 5) { if (v > .001) { dive.rub(L.uv); if (v > .012) window.Sound.rub(v * .8); } }
      if (w.fx === 6 && v > .0005) { const a = lp.uv, b = L.uv; g.str.forEach((s, k) => { const xa = mix(s[0], s[1], a[1]), xb = mix(s[0], s[1], b[1]); if ((a[0] - xa) * (b[0] - xb) < 0) { const p = clamp(v * 9 / Math.max(dt * 60, .5), .2, 1); dive.pluck(k, p); window.Sound.string(k, p); } }); }
    } else if (w.fx === 5) dive.unrub();
    lp = { i: st.i, m: m.slice(), uv: L.uv };
    // the opening answers when you point at it
    hot = false; const next = S[st.i + 1] || st.i === S.length - 1; if (hover && next && st.t < .02 && started) { const c = g.hole || (W[st.i + 1] && (window.Dive && (dive.isTall() ? W[st.i + 1].t : W[st.i + 1].w).at)), h = c && [(c[0] - .5) * g.a, .5 - c[1]], r = g.hole ? Math.max(g.r, .05) * 1.05 : st.i === 0 ? .055 : .12; if (h && Math.hypot(m[0] - h[0], m[1] - h[1]) < r) hot = true; }
  }
  document.addEventListener('click', e => { if (!hot || e.target.closest('a,button,dialog,.copy,header')) return; const st = at(cur); if (S[st.i + 1]) toWorld(st.i + 1, 2700); else flyTo(wallTop, 2600); });
  addEventListener('pointerdown', e => { const st = at(cur), L = st && dive.local(st.i); if (L && W[st.i].fx === 4 && st.t < .3 && !e.target.closest('a,button')) { dive.ripple(L.m[0], L.m[1], 1.6); window.Sound.drop(); } });

  function copy(dt, now) {
    S.forEach((s, i) => { const u = (cur - s.top) / H, a = (i ? sm(-.30, -.03, u) : 1) * (1 - sm(s.hold - .05, s.hold + .17, u)); if (Math.abs((s.on || 0) - a) < .002 && s.on != null) return; s.on = a; const st = s.copy.style, o = sm(s.hold - .05, s.hold + .3, u); st.opacity = a.toFixed(3); st.visibility = a < .01 ? 'hidden' : 'visible'; st.pointerEvents = a > .5 ? 'auto' : 'none'; st.transform = `translate3d(0,${((1 - sm(-.30, .02, u)) * 18 * (i ? 1 : 0) - o * 26).toFixed(1)}px,0) scale(${(1 + o * .10).toFixed(4)})`; });
  }
  function loop(now) {
    requestAnimationFrame(loop); if (document.hidden || dive.lost) { last_ = now; return; } const gap = now - last_; if (gap < 6.6 || (still > 90 && gap < 29)) return;   // no more than about 120 a second, 30 when nothing moves
    const real = Math.min(.3, gap / 1000); let dt = Math.min(.08, real); last_ = now;
    if (fly) { const k = clamp((now - fly.t) / fly.ms, 0, 1), e = fly.out ? 1 - Math.pow(1 - k, 2.6) : k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; scrollTo(0, mix(fly.a, fly.b, e)); if (k === 1) { const f = fly.then; fly = null; f && f(); } }
    y = scrollY; carry(now); const d = y - cur; if (Math.abs(d) > H * 3.2) cur = y - Math.sign(d) * H * .5; cur += (y - cur) * (1 - Math.exp(-real * (fly ? 26 : 10))); if (Math.abs(y - cur) < .3) cur = y;
    if (started && !started.done) intro = clamp((now - started) / 2600, 0, 1);
    const inDive = cur < wallTop, atDoor = y > doorTop - H * 1.02; root.classList.toggle('past', !inDive && !atDoor); root.classList.toggle('taking', y < wallTop - H * .45); let st = at(cur);
    const e = 1 - Math.exp(-dt * 5); if (!moved || !hover) { const s = now / 1000; tgt = [tgt[0] * .985 + Math.sin(s * .31) * .006, tgt[1] * .985 + Math.cos(s * .23) * .006]; } ptr[0] += (tgt[0] - ptr[0]) * (1 - Math.exp(-dt * 16)); ptr[1] += (tgt[1] - ptr[1]) * (1 - Math.exp(-dt * 16)); look[0] += (tgt[0] - look[0]) * e * .55; look[1] += (tgt[1] - look[1]) * e * .55;
    if (inDive || atDoor) {
      const v = Math.abs(cur - prev) / H / Math.max(real, .001) * (st.t > 0 ? .62 / S[st.i].go : 1); still = v < .002 && !fly && Math.abs(tgt[0] - look[0]) + Math.abs(tgt[1] - look[1]) < .05 && intro >= 1 ? still + 1 : 0;
      const mv = clamp(v * 2.4, 0, 1); now_ += (mix(rest, flight, mv) - now_) * (mv > .5 ? .5 : .16); dive.set({ rs: Math.round(now_ * 48) / 48 }); sp += (clamp((v - .12) * .42, 0, 1) - sp) * (1 - Math.exp(-dt * 9)); dive.decay(dt); if (!(frames % 5) && W[st.i].fx !== 5) dive.heal(.03); else if (!(frames % 14)) dive.heal(.018);
      peek += ((hot ? 1 : 0) - peek) * (1 - Math.exp(-dt * 6)); let ok = dive.have(st.i), door = 0, go = inDive || !atDoor;
      if (atDoor && !(cur < wallTop)) { door = sm(0, 1, (cur - doorTop - H * .10) / (H * .80)); if (dive.have(12)) { dive.set({ time: now / 1000, look, ptr, speed: 0, z: now / 24000, intro: 1, peek: 0, door }); dive.draw({ i: 12, hold: .35 + door * .65, t: 0, has: dive.have }, dt); } last.style.setProperty('--e', door.toFixed(3)); last.classList.toggle('is-open', door > .5); if (door > .12 && !wasOpen) { wasOpen = true; window.Sound.open(); } if (door < .02) wasOpen = false; }
      else if (ok) { if (st.t > 0 && !dive.have(st.i + 1)) { st = { i: st.i, hold: 1, t: 0 }; dive.load(st.i + 1); } const u = sm(0, .12, st.t) * (1 - sm(.92, 1, st.t)); dive.set({ time: now / 1000, look, ptr, speed: sp * mix(.12, 1, u), z: (st.i + st.hold * .10 + st.t * .90) * 2.1, intro, peek, door: 0 }); dive.draw({ i: st.i, hold: st.hold, t: st.t, has: dive.have }, dt); play_(st, dt); }
      if (hover) document.body.style.cursor = hot ? 'pointer' : '';
      // beds cross-fade with the camera
      for (let i = 0; i < 13; i++) { let w = 0; if (atDoor && !inDive) w = i === 12 ? 1 : 0; else if (inDive) { if (i === st.i) w = 1 - sm(.30, .75, st.t); else if (i === st.i + 1) w = sm(.35, .85, st.t); } window.Sound.world(i, w * .42); }
      if (inDive) { const p = st.i + (st.t > .45 ? 1 : 0); if (passed >= 0 && p !== passed && Math.abs(p - passed) === 1 && sp > .02) window.Sound.pass(clamp(.4 + sp, .4, 1)); passed = p; if (W[st.i].fx === 10 && v > .15 && Math.random() < .3) window.Sound.scratch(v * .05); }
      // keep it fluid: a little less sharp when a frame comes late, sharper again when there is room
      if (frames > 30 && ok && gap < 250 && still < 60 && !navigator.webdriver) {
        if (mv > .5) { aF += (gap - aF) * .12; if (aF > 20.5 && flight > .34) { hiF = flight * .97; flight = Math.max(.34, flight * .88); aF = 15; } } else { aR += (gap - aR) * .07; if (aR > 21 && rest > .5) { hiR = rest * .97; rest = Math.max(.5, rest * .9); aR = 15; good = 0; } }
        if (aF < 17.2 && aR < 17.2) { if (++good > 260) { good = 0; if (rest < hiR) rest = Math.min(hiR, rest * 1.05); if (flight < hiF) flight = Math.min(hiF, flight * 1.05); } } else good = 0;
      }
      frames++;
    } else for (let i = 0; i < 13; i++) window.Sound.world(i, i === 11 ? .22 : 0);
    prev = cur; copy(dt, now);
    const k = inDive ? Math.min(S.length, st.i + (st.t > .5 ? 1 : 0)) : S.length, tn = y > wallTop - 40 ? (y > aboutTop - 40 && y < doorTop - 40 ? 'light' : 'dark') : k < S.length ? S[k].tone : 'dark'; if (tn !== tone) { tone = tn; root.dataset.tone = tn; } if (k !== act) { act = k; const id = k < S.length ? '#' + secs[k].id : '#films'; squares.forEach(a => a.getAttribute('href') === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  }
  const knockEnd = $('.shut .btn'); if (knockEnd) knockEnd.addEventListener('click', () => { window.Sound.knock(2); setTimeout(() => flyTo(document.documentElement.scrollHeight, 3400), 600); });
  // a link from another page can land on a section: go straight there, without the ride
  function land() { const id = location.hash.slice(1); if (!id) return; const i = secs.findIndex(s => s.id === id), t = i < 0 && document.getElementById(id); if (i < 0 && !t) return; const p = i >= 0 ? S[i].top + S[i].hold * H * .16 : t.offsetTop; scrollTo(0, p); cur = prev = scrollY; lastMove = 0; }
  let hands = (performance.getEntriesByType('navigation')[0] || {}).type === 'back_forward'; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(n => addEventListener(n, () => { hands = true; }, { once: true, passive: true }));
  measure(); fit(); fill(); if (!hands) land(); addEventListener('load', () => { measure(); if (!hands) land(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure); requestAnimationFrame(loop);
  window.__site = { dive, at, S: () => S, tune, set: p => { scrollTo(0, p); cur = prev = p; }, state: () => ({ cur, H, wallTop, doorTop, q, rest, flight, now_, ready: W.map((_, i) => dive.have(i)) }), jump: (i, h, t) => { const s = S[i]; const p = s.top + (h * s.hold + t * s.go) * H; scrollTo(0, p); cur = prev = p; intro = 1; if (!started) begin(); started = performance.now() - 9999; } };
})();
