(function () {
  var $ = function (id) { return document.getElementById(id); };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function show(stage) {
    ['envelope-stage', 'letter-stage', 'locked-stage'].forEach(function (id) { $(id).hidden = id !== stage; });
  }
  function locked() { show('locked-stage'); }

  function b64ToBytes(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function dust() {
    if (reduced) return;
    var box = document.querySelector('.dust');
    for (var i = 0; i < 18; i++) {
      var d = document.createElement('i');
      d.style.left = (Math.random() * 100) + '%';
      d.style.animationDuration = (9 + Math.random() * 10) + 's';
      d.style.animationDelay = (Math.random() * 10) + 's';
      var s = 3 + Math.random() * 5;
      d.style.width = d.style.height = s + 'px';
      box.appendChild(d);
    }
  }

  function render(c) {
    document.documentElement.style.setProperty('--accent', c.accent);
    // Values were escaped when the card was built.
    document.querySelectorAll('[data-field]').forEach(function (el) {
      el.innerHTML = c[el.getAttribute('data-field')] || '';
    });
    document.title = 'A note for ' + document.querySelector('[data-field="call"]').textContent;
    $('parts').innerHTML = c.parts.map(function (p) {
      return '<section class="part">' + (p.h ? '<h2>' + p.h + '</h2>' : '') + p.html + '</section>';
    }).join('');
    $('ps').innerHTML = c.ps || '';
    if (c.avatar) {
      $('portrait').innerHTML = c.avatar; // drawn at build time from fixed shapes
      $('portrait').hidden = false;
    } else if (c.photo) {
      var ph = new Image();
      ph.alt = '';
      ph.src = c.photo;
      $('portrait').appendChild(ph);
      $('portrait').hidden = false;
    }
    $('draft-banner').hidden = !c.draft;
    var sig = $('signature');
    if (c.signature) {
      var img = new Image();
      img.className = 'sig-img';
      img.alt = 'Signature';
      img.src = c.signature;
      sig.appendChild(img);
    } else {
      sig.innerHTML = '<div class="sig-placeholder"><span class="ph-tag">Placeholder</span>Your signature goes here</div>';
    }
  }

  function confetti() {
    if (reduced) return;
    var box = $('confetti'), colors = ['#ff7a59', '#ffc93c', '#3fb6a8', '#5b8def', '#ff8fb1', '#9b7bff'];
    box.innerHTML = '';
    for (var i = 0; i < 60; i++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() * 100) + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * .6) + 's';
      s.style.animationDuration = (2.2 + Math.random() * 1.6) + 's';
      s.style.transform = 'rotate(' + (Math.random() * 360) + 'deg)';
      if (i % 3 === 0) s.style.borderRadius = '50%';
      box.appendChild(s);
    }
    setTimeout(function () { box.innerHTML = ''; }, 4500);
  }

  function openEnvelope() {
    var env = $('envelope');
    if (env.classList.contains('open')) return;
    env.classList.add('open');
    var stage = $('envelope-stage');
    setTimeout(function () { stage.classList.add('leaving'); }, reduced ? 0 : 1300);
    setTimeout(function () {
      stage.classList.remove('leaving');
      show('letter-stage');
      window.scrollTo(0, 0);
      confetti();
    }, reduced ? 0 : 1900);
  }

  function replay() {
    var env = $('envelope');
    env.classList.remove('open');
    show('envelope-stage');
    window.scrollTo(0, 0);
  }

  async function start() {
    dust();
    var key = (location.hash || '').slice(1);
    var sealed = ($('sealed').textContent || '').trim();
    if (!key || !sealed || !(window.crypto && crypto.subtle)) return locked();
    try {
      var raw = b64ToBytes(sealed);
      var k = await crypto.subtle.importKey('raw', b64ToBytes(key), 'AES-GCM', false, ['decrypt']);
      var plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, k, raw.slice(12));
      var card = JSON.parse(new TextDecoder().decode(plain));
      render(card);
      show('envelope-stage');
      $('envelope').addEventListener('click', openEnvelope);
      $('replay').addEventListener('click', replay);
    } catch (e) {
      locked();
    }
  }
  start();
})();
