(function () {
  var $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search);
  var reduced = q.get('rm') === '1' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var root = document.documentElement;
  var card = null, endTimer = 0, failSafe = 0;
  var LENGTH = 5450; // ms, the whole opening

  function show(stage) {
    ['letter-stage', 'locked-stage'].forEach(function (id) { $(id).hidden = id !== stage; });
  }

  function b64ToBytes(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Accent shades, worked out here because the PDF renderer can't read color-mix().
  function hex(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, p) { var x = hex(a), y = hex(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v * p + y[i] * (1 - p)); }).join(',') + ')'; }
  function shades(accent) {
    var s = root.style, c = hex(accent);
    s.setProperty('--accent', accent);
    s.setProperty('--accent-deep', mix(accent, '#000000', .85));
    s.setProperty('--accent-deeper', mix(accent, '#000000', .72));
    s.setProperty('--accent-light', mix(accent, '#ffffff', .72));
    s.setProperty('--accent-tint', mix(accent, '#ffffff', .14));
    s.setProperty('--accent-warm', mix(accent, '#ff7a59', .45));
    s.setProperty('--accent-glow', 'rgba(' + c.join(',') + ',.55)');
  }
  var accents = { leadership: '#b0894f', pm: '#7a8fc4', dss: '#4f9a8a', pd: '#3f7fbf' };

  function img(src, alt) { var i = new Image(); i.alt = alt || ''; i.src = src; i.decoding = 'async'; return i; }

  function render(c) {
    card = c;
    shades(accents[c.teamKey] || accents.leadership);
    document.querySelectorAll('[data-field]').forEach(function (el) { el.textContent = c[el.getAttribute('data-field')] || ''; });
    document.title = 'A note for ' + c.call;
    if (!c.role) $('role').hidden = true;
    else $('role').textContent = c.role.indexOf(c.team) >= 0 ? c.role : c.role + ' \u00b7 ' + c.team;
    // When the message already opens with their name, it needs no extra "Dear X,"
    var opener = (c.msg || '').slice(0, 40).split(/[,.!]/)[0];
    $('dear').hidden = opener.indexOf(c.call) >= 0;
    var box = $('msg');
    (c.msg || '').trim().split(/\n\s*\n/).forEach(function (p) {
      if (!p.trim()) return;
      var el = document.createElement('p');
      p.trim().split('\n').forEach(function (line, i) { if (i) el.appendChild(document.createElement('br')); el.appendChild(document.createTextNode(line)); });
      box.appendChild(el);
    });
    if (!c.msg) { var ph = document.createElement('p'); ph.textContent = 'Message still to come.'; box.appendChild(ph); }
    if (c.me) $('me').appendChild(img(c.me, 'Gokul'));
    if (c.photo) $('portrait').appendChild(img(c.photo, c.call));
    if (c.signature) { var s = img(c.signature, 'Gokul\u2019s signature'); s.className = 'sig-img'; $('signature').appendChild(s); }
    $('draft-banner').hidden = !c.draft;
  }

  function dust() {
    if (reduced) return;
    var box = document.querySelector('.dust');
    for (var i = 0; i < 16; i++) {
      var d = document.createElement('i');
      d.style.left = (Math.random() * 100) + '%';
      d.style.animationDuration = (9 + Math.random() * 10) + 's';
      d.style.animationDelay = (Math.random() * 10) + 's';
      var s = 3 + Math.random() * 5;
      d.style.width = d.style.height = s + 'px';
      box.appendChild(d);
    }
  }

  function confetti() {
    if (reduced) return;
    var box = $('confetti'), colors = ['#ff7a59', '#ffc93c', '#3fb6a8', '#5b8def', '#ff8fb1', '#9b7bff'];
    box.innerHTML = '';
    var n = window.innerWidth < 500 ? 34 : 54;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() * 100) + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * .5) + 's';
      s.style.animationDuration = (2.2 + Math.random() * 1.5) + 's';
      if (i % 3 === 0) s.style.borderRadius = '50%';
      box.appendChild(s);
    }
    setTimeout(function () { box.innerHTML = ''; }, 4400);
  }

  // Ends the opening wherever it is and leaves the finished card on screen.
  function finish() {
    clearTimeout(endTimer); clearTimeout(failSafe);
    root.classList.remove('play');
    $('intro').hidden = true;
    $('replay-fab').hidden = reduced;
  }

  function play() {
    if (reduced) { finish(); return; }
    finish();
    window.scrollTo(0, 0);
    void root.offsetWidth; // restart the CSS animations from zero
    $('intro').hidden = false;
    root.classList.add('play');
    endTimer = setTimeout(finish, LENGTH);
    var t = parseFloat(q.get('t'));
    if (isNaN(t)) setTimeout(function () { if (root.classList.contains('play')) confetti(); }, 4600);
    failSafe = setTimeout(finish, LENGTH + 1500); // never leave the message hidden
    // Test hook: ?t=1.4 freezes the opening at 1.4 s for a screenshot.
    if (!isNaN(t) && document.getAnimations) {
      clearTimeout(endTimer); clearTimeout(failSafe);
      requestAnimationFrame(function () {
        document.getAnimations().forEach(function (a) { a.pause(); a.currentTime = t * 1000; });
      });
    }
  }

  function skip(e) { if (root.classList.contains('play')) { e.preventDefault(); finish(); } }

  function loadScript(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = src; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }

  async function savePdf() {
    var btn = $('save-pdf'), label = btn.textContent, host = null;
    finish();
    btn.disabled = true; btn.textContent = 'Preparing your PDF\u2026';
    try {
      if (!window.html2canvas) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      if (!window.jspdf) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      host = document.createElement('div'); host.className = 'pdf-host';
      host.appendChild(document.querySelector('.letter').cloneNode(true));
      document.body.appendChild(host);
      await Promise.all(Array.prototype.map.call(host.querySelectorAll('img'), function (i) { return i.decode ? i.decode().catch(function () {}) : null; }));
      var canvas = await window.html2canvas(host.firstChild, { scale: 2, backgroundColor: '#fffdf8', useCORS: true });
      var pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
      var pw = 210, ph = 297, m = 10, w = pw - m * 2, h = canvas.height * w / canvas.width;
      var data = canvas.toDataURL('image/jpeg', 0.92);
      if (h <= ph - m * 2) pdf.addImage(data, 'JPEG', m, m, w, h);
      else { var fh = ph - m * 2, fw = canvas.width * fh / canvas.height; pdf.addImage(data, 'JPEG', (pw - fw) / 2, m, fw, fh); }
      if (q.get('pdftest') === '1') {
        document.title = 'PDF ok ' + canvas.width + 'x' + canvas.height + ' pages ' + pdf.getNumberOfPages();
        canvas.style.cssText = 'position:fixed;inset:0;z-index:99;width:100%;height:auto;background:#fff;outline:4px solid red';
        document.body.appendChild(canvas);
      } else {
        var who = (card && card.call || '').replace(/[^\w .-]/g, '').trim();
        pdf.save('A note for ' + (who || 'you') + ' from Gokul.pdf');
      }
    } catch (e) {
      window.print();
    } finally {
      if (host) host.remove();
      btn.disabled = false; btn.textContent = label;
    }
  }

  async function start() {
    var key = (location.hash || '').slice(1);
    var sealed = ($('sealed').textContent || '').trim();
    if (!key || !sealed || !(window.crypto && crypto.subtle)) return show('locked-stage');
    try {
      var raw = b64ToBytes(sealed);
      var k = await crypto.subtle.importKey('raw', b64ToBytes(key), 'AES-GCM', false, ['decrypt']);
      var plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, k, raw.slice(12));
      render(JSON.parse(new TextDecoder().decode(plain)));
    } catch (e) {
      return show('locked-stage');
    }
    show('letter-stage');
    dust();
    try {
      $('intro').addEventListener('pointerdown', skip);
      document.addEventListener('keydown', function (e) { if (root.classList.contains('play')) { e.preventDefault(); finish(); } });
      $('replay').addEventListener('click', play);
      $('replay-fab').addEventListener('click', play);
      $('save-pdf').addEventListener('click', savePdf);
      if (q.get('pdftest') === '1') { finish(); setTimeout(savePdf, 600); return; }
      play();
    } catch (e) {
      finish();
    }
  }
  start();
})();
