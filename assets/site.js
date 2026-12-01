/* ============================================================
   AMIRSHAYAN ORFI — The Screening Room (no dependencies)
   ambient light · the reel · film index peek · screening player
   ============================================================ */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saver = !!(navigator.connection && navigator.connection.saveData);
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var autoplayOK = !reduce && !saver;

  /* ---------- ambient light: the room is lit by the film on the screen ---------- */
  var amb = $('#ambient'), actx = amb && amb.getContext('2d', { willReadFrequently: false });
  var lightSource = null, lightTimer = 0;
  function paintLight() {
    if (!actx || !lightSource) return;
    var s = lightSource;
    try {
      if (s.tagName === 'VIDEO') { if (s.readyState >= 2) actx.drawImage(s, 0, 0, amb.width, amb.height); }
      else if (s.complete && s.naturalWidth) actx.drawImage(s, 0, 0, amb.width, amb.height);
    } catch (e) { /* a frame not ready yet */ }
  }
  function lightFrom(el) {
    lightSource = el; clearInterval(lightTimer);
    if (!amb) return;
    if (!el) { amb.classList.remove('on'); return; }
    paintLight(); amb.classList.add('on');
    if (el.tagName === 'VIDEO' && !reduce) lightTimer = setInterval(paintLight, 120);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) clearInterval(lightTimer);
    else if (lightSource) lightFrom(lightSource);
  });

  function play(v) {
    if (!v) return;
    if (!v.getAttribute('src') && v.dataset.src) v.setAttribute('src', v.dataset.src);
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  function watchPlaying(v) {
    /* reveal the video over its poster only once real frames are running */
    var scr = v.closest('.screen');
    v.addEventListener('timeupdate', function () { if (scr && v.currentTime > .25) scr.classList.add('is-playing'); });
  }

  /* ---------- hero ---------- */
  var heroV = $('.hero video');
  if (heroV) {
    watchPlaying(heroV);
    if (autoplayOK) play(heroV);
    lightFrom(autoplayOK ? heroV : $('.hero img'));
  }

  /* ---------- the reel: one scene in the light at a time ---------- */
  var scenes = $$('.scene'), counter = $('.counter b'), counterBox = $('.counter');
  scenes.forEach(function (s) { var v = $('video', s); if (v) watchPlaying(v); });
  var current = null, heroIn = true;
  function enter(s) {
    if (s === current) return;
    if (current) { var ov = $('video', current); if (ov && !ov.paused) ov.pause(); }
    current = s;
    if (!s) { lightFrom(heroIn && heroV && autoplayOK ? heroV : null); if (counterBox) counterBox.style.opacity = 0; return; }
    var v = $('video', s);
    if (autoplayOK && v) { play(v); lightFrom(v); } else lightFrom($('img', s));
    if (counter) counter.textContent = s.dataset.n;
    if (counterBox) counterBox.style.opacity = 1;
    var next = s.nextElementSibling;
    while (next && !next.classList.contains('scene')) next = next.nextElementSibling;
    if (next && autoplayOK) { var nv = $('video', next); if (nv && !nv.getAttribute('src')) { nv.preload = 'metadata'; nv.setAttribute('src', nv.dataset.src); } }
  }
  if (scenes.length && 'IntersectionObserver' in window) {
    if (counterBox) counterBox.style.opacity = 0;
    var vis = new Map();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { vis.set(e.target, e.intersectionRatio); });
      var best = null, r = 0;
      vis.forEach(function (ratio, el) { if (ratio > r) { r = ratio; best = el; } });
      enter(r >= 0.55 ? best : (r >= 0.2 ? current : null));
    }, { threshold: [0, .25, .55, .75, 1] });
    scenes.forEach(function (s) { io.observe(s); });
    if (heroV) new IntersectionObserver(function (es) {
      heroIn = es[0].isIntersecting;
      if (heroIn) { if (autoplayOK) play(heroV); if (!current) lightFrom(autoplayOK ? heroV : $('.hero img')); }
      else { if (!heroV.paused) heroV.pause(); if (!current) lightFrom(null); }
    }, { threshold: .4 }).observe($('.hero'));
  }

  /* ---------- index of films: a small arch follows the pointer ---------- */
  var peek = $('.peek'), peekImg = peek && $('img', peek), px = 0, py = 0, raf = 0;
  if (peek && fine) {
    $$('.index a').forEach(function (a) {
      a.addEventListener('pointerenter', function () { peekImg.src = a.dataset.poster; peek.classList.add('on'); });
      a.addEventListener('pointerleave', function () { peek.classList.remove('on'); });
    });
    addEventListener('pointermove', function (e) {
      px = e.clientX + 120; py = e.clientY;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; peek.style.left = px + 'px'; peek.style.top = py + 'px'; });
    }, { passive: true });
  }

  /* ---------- screening page: the player ---------- */
  var player = $('.player');
  if (player) {
    var v = $('video', player), big = $('.big', player), tgl = $('.tgl', player), mute = $('.mute', player);
    var fs = $('.fs', player), seek = $('.seek', player), cur = $('.cur', player), dur = $('.dur', player);
    var ICON = {
      play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5l9 5.5-9 5.5z"/></svg>',
      pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/></svg>',
      on: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3.5v11L5 10H2z"/><path d="M11 5.2a4 4 0 0 1 0 5.6M12.8 3.5a6.5 6.5 0 0 1 0 9" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',
      off: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3.5v11L5 10H2z"/><path d="M11 6l4 4M15 6l-4 4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>'
    };
    var fmt = function (s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    if (!fine) player.classList.add('touch');
    lightFrom($('img', player) || v);
    function start() { player.classList.add('started'); v.muted = false; play(v); }
    function toggle() { if (v.paused) play(v); else v.pause(); }
    big.addEventListener('click', start);
    v.addEventListener('click', function () { if (player.classList.contains('started')) toggle(); else start(); });
    tgl.addEventListener('click', toggle);
    v.addEventListener('play', function () {
      player.classList.add('started'); player.classList.remove('paused');
      tgl.innerHTML = ICON.pause; tgl.setAttribute('aria-label', 'Pause'); lightFrom(v);
    });
    v.addEventListener('pause', function () { player.classList.add('paused'); tgl.innerHTML = ICON.play; tgl.setAttribute('aria-label', 'Play'); });
    v.addEventListener('loadedmetadata', function () { dur.textContent = fmt(v.duration); });
    v.addEventListener('timeupdate', function () {
      if (!v.duration || seek.dragging) return;
      var p = v.currentTime / v.duration;
      seek.value = Math.round(p * 1000); seek.style.setProperty('--p', (p * 100).toFixed(2) + '%');
      cur.textContent = fmt(v.currentTime);
      seek.setAttribute('aria-valuetext', fmt(v.currentTime) + ' of ' + fmt(v.duration));
    });
    v.addEventListener('ended', function () { player.classList.add('paused'); });
    seek.addEventListener('input', function () {
      seek.dragging = true; var p = seek.value / 1000; seek.style.setProperty('--p', (p * 100) + '%');
      if (v.duration) { v.currentTime = p * v.duration; cur.textContent = fmt(v.currentTime); }
    });
    seek.addEventListener('change', function () { seek.dragging = false; });
    mute.addEventListener('click', function () {
      v.muted = !v.muted; mute.innerHTML = v.muted ? ICON.off : ICON.on; mute.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Mute');
    });
    fs.addEventListener('click', function () {
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      if (player.requestFullscreen) player.requestFullscreen().catch(function () {});
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    });
    addEventListener('keydown', function (e) {
      if (e.target.closest && e.target.closest('input, textarea, dialog[open]')) return;
      if (e.key === ' ' && e.target.tagName === 'BUTTON') return;
      var k = e.key.toLowerCase();
      if (k === ' ' || k === 'k') { e.preventDefault(); if (player.classList.contains('started')) toggle(); else start(); }
      else if (k === 'arrowright') { v.currentTime = Math.min(v.duration || 0, v.currentTime + 5); }
      else if (k === 'arrowleft') { v.currentTime = Math.max(0, v.currentTime - 5); }
      else if (k === 'm') { mute.click(); }
      else if (k === 'f') { fs.click(); }
    });
  }

  /* ---------- contact address: kept by the owner in /contact.json ---------- */
  var mailLi = $('[data-contact]');
  if (mailLi && window.fetch) {
    fetch('/contact.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
      var m = c && typeof c.email === 'string' ? c.email.trim() : '';
      if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { $('a', mailLi).href = 'mailto:' + m; mailLi.hidden = false; }
    }).catch(function () {});
  }

  /* ---------- frames: lightbox ---------- */
  var lb = $('dialog.lightbox');
  if (lb) {
    var frames = $$('.frames button'), lbImg = $('img', lb), lbK = $('.lb-k', lb), at = 0;
    var show = function (i) {
      at = (i + frames.length) % frames.length; var img = $('img', frames[at]);
      lbImg.src = img.getAttribute('src'); lbImg.alt = img.alt; lbK.textContent = 'Frame ' + (at + 1) + ' of ' + frames.length;
    };
    frames.forEach(function (b, i) { b.addEventListener('click', function () { show(i); lb.showModal(); }); });
    $('.lb-close', lb).addEventListener('click', function () { lb.close(); });
    $('.lb-prev', lb).addEventListener('click', function () { show(at - 1); });
    $('.lb-next', lb).addEventListener('click', function () { show(at + 1); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') show(at + 1); else if (e.key === 'ArrowLeft') show(at - 1);
    });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb-inner')) lb.close(); });
  }
})();
