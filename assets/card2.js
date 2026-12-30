(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search);
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduced = q.has('rm') || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (q.has('rm')) document.documentElement.classList.add('rm');

  var themes = {
    leadership: { ink: '#17130e', ink2: '#241d14', accent: '#e0b169', warm: '#ff8f6b' },
    pm: { ink: '#10142a', ink2: '#1a2040', accent: '#97a8ff', warm: '#ff9ab0' },
    dss: { ink: '#0b1d1c', ink2: '#12302d', accent: '#5fd3bb', warm: '#ffb36b' },
    pd: { ink: '#0b1424', ink2: '#132340', accent: '#5fa9ff', warm: '#ff9a76' }
  };

  var LINK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';
  var ARROW_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function img(src, alt) { var i = new Image(); i.alt = alt || ''; i.src = src; i.decoding = 'async'; return i; }
  function b64ToBytes(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Split the message into screens a person can read at a glance.
  function chunks(text) {
    var out = [];
    text.trim().split(/\n\s*\n/).forEach(function (para) {
      para = para.replace(/\s+/g, ' ').trim();
      if (!para) return;
      if (para.length <= 250) { out.push(para); return; }
      var sentences = para.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g) || [para];
      var cur = '';
      sentences.forEach(function (s) {
        s = s.trim();
        if (cur && (cur + ' ' + s).length > 220) { out.push(cur); cur = s; }
        else cur = cur ? cur + ' ' + s : s;
      });
      if (cur) out.push(cur);
    });
    // fold a very short tail into the screen before it
    for (var i = out.length - 1; i > 0; i--) {
      if (out[i].length < 70 && (out[i - 1] + ' ' + out[i]).length <= 290) {
        out[i - 1] = out[i - 1] + ' ' + out[i]; out.splice(i, 1);
      }
    }
    return out;
  }
  function sizeFor(n) { return n < 110 ? 'xl' : n < 170 ? 'lg' : n < 235 ? 'md' : 'sm'; }

  var card, slides = [], idx = 0, scenes = [];
  function roleLine() { return card.role.indexOf(card.team) >= 0 ? card.role : card.role + ' · ' + card.team; }

  function buildSlides() {
    var box = $('slides');
    box.innerHTML = '';
    slides = []; scenes = [];

    // 1. cover
    var s = el('section', 'slide cover');
    var cd = el('div', 'cover-duo rise'); cd.style.setProperty('--d', 0);
    [card.me, card.photo].forEach(function (src) { var b = el('span'); if (src) b.appendChild(img(src, '')); cd.appendChild(b); });
    s.appendChild(cd);
    s.appendChild(Object.assign(el('p', 'eyebrow rise', 'A note from Gokul'), { style: '--d:0' }));
    var h = el('h1', 'cover-title rise'); h.style.setProperty('--d', 120);
    h.appendChild(el('em', null, 'For'));
    h.appendChild(document.createTextNode(card.call));
    s.appendChild(h);
    var sub = el('p', 'cover-sub rise', 'Before I leave DBS, there are a few things I wanted to tell you properly.');
    sub.style.setProperty('--d', 320); s.appendChild(sub);
    var cta = el('div', 'cover-cta rise'); cta.style.setProperty('--d', 560);
    var pulse = el('span', 'pulse'); pulse.innerHTML = ARROW_SVG;
    cta.appendChild(pulse); cta.appendChild(el('span', null, 'Tap to open'));
    s.appendChild(cta);
    slides.push(s); scenes.push('0');

    // 2. the two of us
    s = el('section', 'slide pair');
    var wrap = el('div', 'pair-wrap');
    var me = el('div', 'face me'); if (card.me) me.appendChild(img(card.me, 'Gokul'));
    var link = el('div', 'link'); var ls = el('span'); ls.innerHTML = LINK_SVG; link.appendChild(ls);
    var you = el('div', 'face you'); if (card.photo) you.appendChild(img(card.photo, card.call));
    wrap.appendChild(me); wrap.appendChild(link); wrap.appendChild(you);
    s.appendChild(wrap);
    var names = el('p', 'pair-names rise'); names.style.setProperty('--d', 900);
    names.appendChild(document.createTextNode('Gokul'));
    names.appendChild(el('span', 'amp', '&'));
    names.appendChild(document.createTextNode(card.call));
    s.appendChild(names);
    var role = el('p', 'pair-role rise', roleLine()); role.style.setProperty('--d', 1100);
    s.appendChild(role);
    slides.push(s); scenes.push('1');

    // 3. the message
    var parts = card.msg ? chunks(card.msg) : ['Your message to ' + card.call + ' goes here.'];
    parts.forEach(function (t, n) {
      var c = el('section', 'slide say');
      if (n === 0) c.appendChild(el('div', 'qmark', '“'));
      var p = el('p', 'words ' + sizeFor(t.length));
      t.split(' ').forEach(function (w, i) {
        var span = el('span', 'w', w);
        span.style.setProperty('--i', Math.min(i, 60));
        p.appendChild(span);
        p.appendChild(document.createTextNode(' '));
      });
      c.appendChild(p);
      if (parts.length > 1) c.appendChild(el('p', 'count', (n + 1) + ' of ' + parts.length));
      slides.push(c); scenes.push(String(2 + (n % 2)));
    });

    // 4. the end
    s = el('section', 'slide end');
    var sp = el('div', 'sparks');
    for (var k = 0; k < 14; k++) {
      var d = el('i'), a = (k / 14) * Math.PI * 2, r = 90 + (k % 3) * 34;
      d.style.setProperty('--k', k);
      d.style.setProperty('--x', Math.round(Math.cos(a) * r) + 'px');
      d.style.setProperty('--y', Math.round(Math.sin(a) * r) + 'px');
      sp.appendChild(d);
    }
    s.appendChild(sp);
    var t = el('h2', 'end-title rise'); t.style.setProperty('--d', 0);
    t.appendChild(document.createTextNode('Thank you,'));
    t.appendChild(el('em', null, card.call + '.'));
    s.appendChild(t);
    var sig = el('div', 'end-sig rise'); sig.style.setProperty('--d', 350);
    if (card.signature) sig.appendChild(img(card.signature, 'Gokul\u2019s signature'));
    s.appendChild(sig);
    var meta = el('p', 'end-meta rise', 'Gokul · 29 December 2026'); meta.style.setProperty('--d', 500);
    s.appendChild(meta);
    var acts = el('div', 'end-actions rise'); acts.style.setProperty('--d', 700);
    var b1 = el('button', 'btn solid', 'Read it as a letter'); b1.type = 'button'; b1.addEventListener('click', function (e) { e.stopPropagation(); openLetter(); });
    var b2 = el('button', 'btn', 'Download as PDF'); b2.type = 'button'; b2.addEventListener('click', function (e) { e.stopPropagation(); savePdf(b2); });
    var b3 = el('button', 'btn', 'Watch again'); b3.type = 'button'; b3.addEventListener('click', function (e) { e.stopPropagation(); go(0); });
    acts.appendChild(b1); acts.appendChild(b2); acts.appendChild(b3);
    s.appendChild(acts);
    slides.push(s); scenes.push('end');

    slides.forEach(function (x) { box.appendChild(x); });
    var bars = $('bars'); bars.innerHTML = '';
    slides.forEach(function () { bars.appendChild(el('i')); });
  }

  function go(n) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    idx = n;
    slides.forEach(function (s, i) { s.classList.toggle('on', i === n); s.setAttribute('aria-hidden', i === n ? 'false' : 'true'); });
    Array.prototype.forEach.call($('bars').children, function (b, i) {
      b.className = i < n ? 'done' : i === n ? 'now' : '';
    });
    $('story').setAttribute('data-scene', scenes[n]);
    var hint = $('tap-hint');
    hint.textContent = fine ? 'Click or press \u2192 to continue' : 'Tap to continue';
    hint.classList.toggle('show', n >= 1 && n <= 2);
    hint.hidden = n === slides.length - 1;
  }

  function onTap(e) {
    if (e.target.closest('button, a')) return;
    var r = $('story').getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width;
    if (x < 0.3 && idx > 0) go(idx - 1); else if (idx < slides.length - 1) go(idx + 1);
  }

  function renderPaper() {
    document.querySelectorAll('[data-field]').forEach(function (e) { e.textContent = card[e.getAttribute('data-field')] || ''; });
    var pr = document.querySelector('.paper-role'); if (pr) pr.textContent = roleLine();
    // When the message already opens with their name, the letter needs no extra "Dear X,"
    var opener = (card.msg || '').slice(0, 40).split(/[,.!]/)[0];
    document.querySelector('.paper-dear').hidden = opener.indexOf(card.call) >= 0;
    var pt = $('paper-text'); pt.innerHTML = '';
    (card.msg || '').trim().split(/\n\s*\n/).forEach(function (p) { if (p.trim()) pt.appendChild(el('p', null, p.trim())); });
    $('paper-me').innerHTML = ''; $('paper-you').innerHTML = '';
    if (card.me) $('paper-me').appendChild(img(card.me, 'Gokul'));
    if (card.photo) $('paper-you').appendChild(img(card.photo, card.call));
    $('paper-sig').innerHTML = '';
    if (card.signature) $('paper-sig').appendChild(img(card.signature, 'Gokul\u2019s signature'));
  }

  function openLetter() { $('sheet').hidden = false; $('sheet').scrollTop = 0; $('back-story').focus({ preventScroll: true }); }
  function closeLetter() { $('sheet').hidden = true; }

  function loadScript(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = src; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }

  async function savePdf(btn) {
    btn = btn || $('save-pdf');
    var label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Preparing your PDF…';
    var stage = $('pdf-stage');
    try {
      if (!window.html2canvas) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      if (!window.jspdf) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      stage.innerHTML = '';
      stage.appendChild($('paper').cloneNode(true));
      var page = stage.firstChild; page.removeAttribute('id');
      var canvas = await window.html2canvas(page, { scale: 2, backgroundColor: '#fbf6ec', useCORS: true });
      var pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
      var pw = 210, ph = 297, w = pw, h = canvas.height * w / canvas.width;
      var data = canvas.toDataURL('image/jpeg', 0.92);
      pdf.setFillColor(251, 246, 236); pdf.rect(0, 0, pw, ph, 'F');
      if (h <= ph) pdf.addImage(data, 'JPEG', 0, (ph - h) / 2 > 18 ? 18 : (ph - h) / 2, w, h);
      else { var fw = canvas.width * ph / canvas.height; pdf.addImage(data, 'JPEG', (pw - fw) / 2, 0, fw, ph); }
      var who = (card.call || 'you').replace(/[^\w .-]/g, '').trim() || 'you';
      if (q.has('pdftest')) {
        var shot = img(data, 'PDF page preview');
        shot.style.cssText = 'position:fixed;inset:10px;z-index:99;max-width:calc(100% - 20px);max-height:calc(100% - 20px);margin:auto;background:#fff;box-shadow:0 0 0 4px #f0f;object-fit:contain';
        shot.id = 'pdf-test-shot';
        document.body.appendChild(shot);
        document.title = 'PDF ok ' + canvas.width + 'x' + canvas.height + ' pages ' + pdf.getNumberOfPages();
      } else {
        pdf.save('A note for ' + who + ' from Gokul.pdf');
      }
    } catch (e) {
      if (q.has('pdftest')) { document.title = 'PDF error ' + (e && e.message); return; }
      $('sheet').hidden = false;
      window.print();
    } finally {
      stage.innerHTML = '';
      btn.disabled = false; btn.textContent = label;
    }
  }

  function hex(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, w) {
    var x = hex(a), y = hex(b);
    return '#' + x.map(function (v, i) { return ('0' + Math.round(v * w + y[i] * (1 - w)).toString(16)).slice(-2); }).join('');
  }
  function theme(t) {
    var th = themes[t] || themes.pd, r = document.documentElement.style;
    r.setProperty('--ink', th.ink); r.setProperty('--ink-2', th.ink2);
    r.setProperty('--accent', th.accent); r.setProperty('--warm', th.warm);
    r.setProperty('--accent-lite', mix(th.accent, '#ffffff', .55));
    r.setProperty('--accent-ink', mix(th.accent, '#24211c', .7));
    var c = hex(th.accent); r.setProperty('--accent-tint', 'rgba(' + c.join(',') + ',.14)');
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = th.ink;
  }

  function locked() { $('story').hidden = true; $('locked').hidden = false; }

  async function start() {
    var key = (location.hash || '').slice(1);
    var sealed = ($('sealed').textContent || '').trim();
    if (!key || !sealed || !(window.crypto && crypto.subtle)) return locked();
    try {
      var raw = b64ToBytes(sealed);
      var k = await crypto.subtle.importKey('raw', b64ToBytes(key), 'AES-GCM', false, ['decrypt']);
      var plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, k, raw.slice(12));
      card = JSON.parse(new TextDecoder().decode(plain));
    } catch (e) { return locked(); }

    theme(card.teamKey);
    document.title = 'A note for ' + card.call;
    if (card.me) $('mini-me').appendChild(img(card.me, ''));
    $('draft-flag').hidden = !card.draft;
    buildSlides();
    renderPaper();
    $('story').hidden = false;

    $('story').addEventListener('click', onTap);
    $('next').addEventListener('click', function (e) { e.stopPropagation(); go(idx + 1); });
    $('prev').addEventListener('click', function (e) { e.stopPropagation(); go(idx - 1); });
    $('open-letter').addEventListener('click', function (e) { e.stopPropagation(); openLetter(); });
    $('back-story').addEventListener('click', closeLetter);
    $('save-pdf').addEventListener('click', function () { savePdf($('save-pdf')); });
    document.addEventListener('keydown', function (e) {
      if (!$('sheet').hidden) { if (e.key === 'Escape') closeLetter(); return; }
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); go(idx + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
    });
    var tx = null;
    $('story').addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    $('story').addEventListener('touchend', function (e) {
      if (tx == null) return;
      var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 50) { e.preventDefault(); go(idx + (dx < 0 ? 1 : -1)); }
    });

    var startAt = parseInt(q.get('go'), 10);
    // first frame paints, then the cover animates in
    requestAnimationFrame(function () { requestAnimationFrame(function () { go(isNaN(startAt) ? 0 : startAt); }); });
    if (q.has('letter')) openLetter();
    if (q.has('pdftest')) setTimeout(function () { savePdf($('save-pdf')); }, 1500);
  }
  start();
})();
