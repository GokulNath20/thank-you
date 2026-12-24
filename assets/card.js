(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement, LOW = 16, HIGH = 30;
  var sealedText = ($('sealed').textContent || '').trim();
  var dateEl = document.querySelector('.date'), date = dateEl ? dateEl.textContent : '';

  // The pages only need to carry the sealed text and the date; everything seen is built here.
  function build() {
    document.querySelectorAll('body > main, body > .dust, body > .confetti').forEach(function (e) { e.remove(); });
    var ticks = '';
    for (var i = 0; i <= 56; i++) {
      var big = i % 4 === 0;
      ticks += '<line x1="200" x2="200" y1="' + (big ? 2 : 9) + '" y2="24" stroke-width="' + (big ? 5 : 3) + '" stroke-linecap="round" transform="rotate(' + (-135 + i * 270 / 56) + ' 200 200)"/>';
    }
    var grip = '';
    for (var g = 0; g < 60; g++) grip += '<line x1="200" x2="200" y1="45" y2="56" transform="rotate(' + g * 6 + ' 200 200)"/>';
    document.body.insertAdjacentHTML('afterbegin',
      '<main id="note">' +
        '<header class="hero">' +
          // light falling through a window that is out of frame
          '<svg class="beam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g fill="#fff" fill-opacity=".2"><path d="M4 0H34L58 47H22z"/><path d="M38 0H68L98 47H62z"/><path d="M24 51H60L85 100H42z"/><path d="M64 51H100V100H89z"/></g></svg>' +
          '<div class="window"><div class="panes"><div class="pane" id="me"></div><div class="pane" id="portrait"></div></div>' +
          '<div class="sill"><span>Gokul</span><span data-field="call"></span></div></div>' +
          '<h1 id="thanks"><span>Thank you,</span><span data-field="call"></span></h1>' +
          '<p class="who"><b data-field="name"></b><br><span data-field="role"></span><span id="team"></span></p>' +
        '</header>' +
        '<article class="sheet">' +
          '<div class="draft" id="draft" hidden>Preview: message still to come</div>' +
          '<p class="dear">Dear <span data-field="call"></span>,</p>' +
          '<div id="parts"></div><div id="ps" class="part ps"></div>' +
          '<footer class="signoff"><p>With gratitude,</p><div id="signature"></div><p class="from">Gokul</p><p class="date"></p></footer>' +
        '</article>' +
        '<nav class="end"><button class="btn primary" id="save-pdf" type="button">Download as PDF</button><button class="btn" id="replay" type="button">Freeze it and open again</button></nav>' +
      '</main>' +
      '<canvas id="frost" aria-hidden="true"></canvas>' +
      '<section class="cold-stage" id="cold" aria-label="Your note is frozen">' +
        '<p class="cold-name"><small>A note for</small><b data-field="call"></b></p>' +
        '<div class="dial" id="dial" role="slider" tabindex="0" aria-label="Turn up the warmth to open your note" aria-valuemin="16" aria-valuemax="30">' +
          '<svg viewBox="0 0 400 400" aria-hidden="true"><defs>' +
            '<linearGradient id="gk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#a9c3cf"/></linearGradient>' +
            '<linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071925"/><stop offset="1" stop-color="#17415a"/></linearGradient>' +
          '</defs><g id="ticks">' + ticks + '</g>' +
          '<circle cx="200" cy="214" r="160" fill="#04121c" fill-opacity=".4"/>' +
          '<g class="nudge"><g class="knob" id="knob"><circle cx="200" cy="200" r="160" fill="url(#gk)"/><g stroke="#6f93a4" stroke-width="2.5" stroke-linecap="round">' + grip + '</g>' +
          '<circle cx="200" cy="66" r="9" fill="#ff7f3f" id="mark"/></g></g>' +
          '<circle cx="200" cy="200" r="118" fill="url(#gf)"/><circle cx="200" cy="200" r="117" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/></svg>' +
          '<div class="read"><div class="deg" id="deg"></div><div class="word" id="word"></div></div>' +
        '</div>' +
        '<p class="cold-hint">It’s cold in here.<br>Turn the dial, or just tap it.</p>' +
      '</section>');
  }

  function locked() {
    build();
    ['note', 'frost', 'cold'].forEach(function (i) { $(i).remove(); });
    document.body.insertAdjacentHTML('afterbegin', '<main class="locked-stage"><div class="locked-card"><h1>Still frozen</h1><p>This note is private. It opens only from the full link it was sent with, so please open the link exactly as you received it.</p></div></main>');
  }

  function b64ToBytes(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function picture(el, v) {
    if (!v) return;
    if (v.indexOf('data:image/') === 0) { var i = new Image(); i.alt = ''; i.src = v; el.appendChild(i); }
    else el.innerHTML = v; // drawn at build time from fixed shapes
  }

  function render(c) {
    root.style.setProperty('--accent', c.accent);
    // Values were escaped when the card was built.
    document.querySelectorAll('[data-field]').forEach(function (el) { el.innerHTML = c[el.getAttribute('data-field')] || ''; });
    document.title = 'A note for ' + document.querySelector('[data-field="call"]').textContent;
    if (c.team) $('team').innerHTML = (c.role ? ', ' : '') + c.team;
    $('parts').innerHTML = c.parts.map(function (p) { return '<section class="part">' + (p.h ? '<h2>' + p.h + '</h2>' : '') + p.html + '</section>'; }).join('');
    $('ps').innerHTML = c.ps || '';
    picture($('me'), c.me);
    picture($('portrait'), c.avatar || c.photo);
    $('draft').hidden = !c.draft;
    document.querySelector('.date').textContent = date;
    if (c.signature) { var s = new Image(); s.className = 'sig-img'; s.alt = 'Gokul’s signature'; s.src = c.signature; $('signature').appendChild(s); }
    else $('signature').innerHTML = '<div class="sig-missing">Your signature goes here</div>';
  }

  // Type size is set for the widest (warmest) lettering, so nothing overflows as it expands.
  function fit() {
    var was = root.style.getPropertyValue('--t');
    root.style.setProperty('--t', 1);
    [[document.querySelector('.cold-name'), 'b', Math.min(120, innerHeight * .15)], [$('thanks'), 'span', Math.min(118, innerHeight * .13)]].forEach(function (a) {
      var els = [].slice.call(a[0].querySelectorAll(a[1])), max = 0;
      els.forEach(function (e) { e.style.fontSize = '100px'; e.style.display = 'inline-block'; max = Math.max(max, e.getBoundingClientRect().width); });
      var size = Math.min(a[2], a[0].clientWidth / max * 98);
      els.forEach(function (e) { e.style.display = ''; e.style.fontSize = size + 'px'; });
    });
    root.style.setProperty('--t', was || 0);
  }

  /* ---------- frost ---------- */
  var FRAG = [
    'precision highp float; uniform vec2 R,C; uniform float M,S;',
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'vec2 h2(vec2 p){float n=h(p);return vec2(n,h(p+n+7.1));}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}',
    'float ridge(vec2 p){float a=.55,s=0.;for(int i=0;i<5;i++){float v=1.-abs(2.*n(p)-1.);s+=a*v*v;p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.52;}return s;}',
    // feathers of ice: fine barbs growing off the edges of large crystals
    'vec3 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=g+h2(i+g)-f;float d=dot(o,o);if(d<a){b=a;a=d;id=i+g;}else if(d<b)b=d;}return vec3(sqrt(b)-sqrt(a),id);}',
    'float ice(vec2 p){vec2 w=vec2(n(p*2.),n(p*2.+9.))*.55;vec3 v=vor(p*2.3+w);float an=h(v.yz)*6.283;vec2 d=vec2(cos(an),sin(an)),q=vec2(dot(p,d),dot(p,vec2(-d.y,d.x)));',
    ' float barb=ridge(vec2(q.x*4.+abs(fract(q.y*3.)-.5)*5.,q.y*15.));return clamp(barb*.75+.5*exp(-v.x*9.)+.35*n(p*5.),0.,1.5);}',
    'void main(){',
    ' vec2 px=gl_FragCoord.xy/S;px.y=R.y-px.y;float k=min(R.x,R.y);vec2 p=px/k;vec2 q=(px-C)/length(max(C,R-C));float d=length(q);',
    ' float t=ice(p*1.7);',
    // meltwater runs down, so the thaw reaches further below the dial, in streaks
    ' float run=pow(n(vec2(p.x*22.,1.)),3.)*smoothstep(0.,.35,q.y)*.5;',
    ' float e=M*1.75-.02-d*1.1+run*M-t*.3;',
    ' float a=1.-smoothstep(0.,.09,e);',
    ' vec3 c=mix(vec3(.03,.13,.20),vec3(.17,.40,.52),smoothstep(.1,.75,t));c=mix(c,vec3(.89,.96,.985),smoothstep(.62,1.25,t));',
    ' c*=1.08-.5*d;c+=vec3(1.,.5,.2)*exp(-d*3.6)*(.22+.5*M)*(.5+t*.6);',        // the lit room behind
    ' c+=vec3(1.,.55,.25)*smoothstep(-.35,.0,e)*.45*step(.001,M);',
    ' float rim=smoothstep(-.03,.03,e)*(1.-smoothstep(.03,.12,e));c=mix(c,vec3(1.),rim*.55);',
    // beads of water left on the clear glass, drying as it warms
    ' vec2 g=p*26.,gi=floor(g),gf=fract(g)-.5-(h2(gi)-.5)*.5;float r=h(gi+3.)*.3*(1.-smoothstep(.7,1.,M));float l=length(gf*vec2(1.,.85));',
    ' float bead=(1.-a)*step(.45,h(gi+8.))*(1.-smoothstep(r-.05,r,l))*step(.09,r);float hi=smoothstep(.5*r+.03,.0,length(gf+r*.4));',
    ' vec3 bc=mix(vec3(.55,.16,.03),vec3(1.),clamp(hi+smoothstep(.0,r,gf.y)*.35,0.,1.));',
    ' float A=max(a,bead*(.28+.6*hi));vec3 col=mix(bc,c,step(bead*.9,a));gl_FragColor=vec4(col*A,A);}'
  ].join('\n');
  var gl, U, scale = 1;
  function initFrost() {
    var cv = $('frost');
    try { gl = cv.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true }); } catch (e) { gl = null; }
    if (gl) {
      var pr = gl.createProgram();
      [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) {
        var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(pr, o);
      });
      gl.linkProgram(pr);
      if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
        gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        U = {}; ['R', 'C', 'M', 'S'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
      } else { console.warn(gl.getProgramInfoLog(pr)); gl = null; }
    }
    if (!gl) cv.className = 'plain';
    cv.addEventListener('webglcontextlost', function () { gl = null; cv.className = 'plain'; frost(); });
  }
  function frost() {
    var cv = $('frost'), m = (temp - LOW) / (HIGH - LOW);
    if (!gl) { cv.style.opacity = 1 - m; return; }
    scale = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = Math.round(innerWidth * scale), h = Math.round(innerHeight * scale);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    var r = $('dial').getBoundingClientRect();
    gl.uniform2f(U.R, innerWidth, innerHeight); gl.uniform2f(U.C, r.left + r.width / 2, r.top + r.height / 2);
    gl.uniform1f(U.M, m); gl.uniform1f(U.S, scale); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- thermostat ---------- */
  var temp = LOW, done = false, queued = false, auto = 0, lastDeg = LOW;
  function setTemp(v) {
    if (done) return;
    temp = Math.max(LOW, Math.min(HIGH, v));
    var deg = Math.round(temp);
    if (deg !== lastDeg && navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
    lastDeg = deg;
    if (!queued) { queued = true; requestAnimationFrame(paint); }
    if (temp > HIGH - .3) thaw();
  }
  function paint() {
    queued = false;
    var m = (temp - LOW) / (HIGH - LOW), deg = Math.round(temp);
    root.style.setProperty('--t', m.toFixed(3));
    $('knob').style.transform = 'rotate(' + (-135 + m * 270) + 'deg)';
    $('deg').innerHTML = deg + '<i>°</i>';
    var w = deg < 18 ? 'Freezing' : deg < 21 ? 'Still cold' : deg < 24 ? 'Thawing' : deg < 28 ? 'Getting warm' : 'Lovely';
    $('word').textContent = w;
    var d = $('dial'); d.setAttribute('aria-valuenow', deg); d.setAttribute('aria-valuetext', deg + ' degrees, ' + w);
    [].forEach.call($('ticks').children, function (t, i) { t.setAttribute('stroke', i / 56 <= m + .001 ? '#ffb052' : '#e4f4fa'); t.setAttribute('stroke-opacity', i / 56 <= m + .001 ? 1 : .55); });
    $('cold').querySelector('.cold-name').style.opacity = $('cold').querySelector('.cold-hint').style.opacity = Math.max(0, Math.min(1, 1.6 - m * 4));
    frost();
  }
  function thaw() {
    done = true; cancelAnimationFrame(auto); temp = HIGH; paint();
    $('note').inert = false;
    $('cold').classList.add('gone'); $('dial').blur();
    setTimeout(function () { if (!done) return; $('cold').hidden = true; $('frost').hidden = true; document.body.classList.remove('cold'); }, reduced ? 0 : 700);
  }
  function warmUp() {
    if (reduced) return setTemp(HIGH);
    var from = temp, t0 = performance.now(), len = 3400 * (HIGH - from) / (HIGH - LOW) + 300;
    cancelAnimationFrame(auto);
    (function step(now) {
      var k = Math.min(1, Math.max(0, (now - t0) / len));
      setTemp(from + (HIGH - from) * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2));
      if (!done) auto = requestAnimationFrame(step);
    })(t0);
  }
  function freeze() {
    done = false; temp = LOW; lastDeg = LOW;
    window.scrollTo(0, 0);
    $('cold').hidden = $('frost').hidden = false; $('cold').classList.remove('gone');
    document.body.classList.add('cold'); $('note').inert = true;
    fit(); paint();
  }
  function wireDial() {
    var d = $('dial'), prev = null, moved = 0;
    function ang(e) { var r = d.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; }
    d.addEventListener('pointerdown', function (e) { cancelAnimationFrame(auto); prev = ang(e); moved = 0; d.classList.add('touched'); try { d.setPointerCapture(e.pointerId); } catch (x) {} });
    d.addEventListener('pointermove', function (e) {
      if (prev === null) return;
      var a = ang(e), dx = a - prev; if (dx > 180) dx -= 360; if (dx < -180) dx += 360;
      prev = a; moved += Math.abs(dx); setTemp(temp + dx * (HIGH - LOW) / 270);
    });
    d.addEventListener('pointerup', function () { if (prev !== null && moved < 5) warmUp(); prev = null; });
    d.addEventListener('pointercancel', function () { prev = null; });
    d.addEventListener('keydown', function (e) {
      var s = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 3, PageDown: -3 }[e.key];
      if (s) setTemp(temp + s); else if (e.key === 'Enter' || e.key === ' ' || e.key === 'End') warmUp(); else return;
      d.classList.add('touched'); e.preventDefault();
    });
    d.addEventListener('click', function (e) { if (e.detail === 0 && !done) warmUp(); }); // screen readers
  }

  /* ---------- PDF ---------- */
  function loadScript(src) {
    return new Promise(function (ok, fail) { var s = document.createElement('script'); s.src = src; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
  }
  function a4() {
    var p = document.createElement('div'); p.className = 'a4';
    p.innerHTML = '<div class="a4-top"><div class="a4-photos"><div></div><div></div></div><div><h1>' + $('thanks').children[0].innerHTML + '<br>' + $('thanks').children[1].innerHTML + '</h1><p>' + document.querySelector('.who').innerHTML + '</p></div></div>' +
      '<div class="a4-body"><p><b>' + document.querySelector('.dear').innerHTML + '</b></p>' + $('parts').innerHTML + $('ps').innerHTML + '<div class="signoff">' + document.querySelector('.signoff').innerHTML + '</div></div>';
    p.querySelectorAll('[id]').forEach(function (e) { e.removeAttribute('id'); });
    p.querySelector('.a4-photos').style.background = getComputedStyle(document.querySelector('.panes')).backgroundColor;
    ['me', 'portrait'].forEach(function (id, i) {
      var box = p.querySelectorAll('.a4-photos div')[i], img = $(id).querySelector('img'), svg = $(id).querySelector('svg');
      if (svg) { var s = svg.cloneNode(true); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', 400); s.setAttribute('height', 400); box.style.backgroundImage = 'url("data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(s.outerHTML))) + '")'; }
      else if (img) box.style.backgroundImage = 'url("' + img.src + '")';
    });
    document.body.appendChild(p);
    for (var size = 17; size > 10; size -= .5) { p.querySelector('.a4-body').style.fontSize = size + 'px'; if (p.offsetHeight <= 1123) break; }
    return p;
  }
  async function savePdf() {
    var btn = $('save-pdf'), label = btn.textContent, page;
    btn.disabled = true; btn.textContent = 'Preparing your PDF…';
    try {
      if (!window.html2canvas) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      if (!window.jspdf) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      page = a4();
      var canvas = await window.html2canvas(page, { scale: 2.5, backgroundColor: '#ffffff', logging: false });
      var pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
      var w = Math.min(210, 297 * canvas.width / canvas.height);
      pdf.addImage(canvas.toDataURL('image/jpeg', .92), 'JPEG', (210 - w) / 2, 0, w, w * canvas.height / canvas.width);
      var who = $('thanks').children[1].textContent.replace(/[^\p{L}\p{N} .-]/gu, '').trim();
      pdf.save('A note for ' + (who || 'you') + ' from Gokul.pdf');
    } catch (e) { console.warn(e); window.print(); }
    finally { if (page) page.remove(); btn.disabled = false; btn.textContent = label; }
  }

  async function open() {
    if (window.__card) return window.__card; // design preview only
    var key = (location.hash || '').slice(1);
    var raw = b64ToBytes(sealedText), k = await crypto.subtle.importKey('raw', b64ToBytes(key), 'AES-GCM', false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, k, raw.slice(12))));
  }
  async function start() {
    var card;
    try { card = await open(); } catch (e) { return locked(); }
    build(); render(card); initFrost(); freeze(); wireDial();
    $('replay').addEventListener('click', freeze);
    $('save-pdf').addEventListener('click', savePdf);
    var width = innerWidth;
    window.addEventListener('resize', function () { if (!done) { fit(); paint(); } else if (innerWidth !== width) fit(); width = innerWidth; });
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('800 40px Anybody'), document.fonts.load('18px Literata')]).then(function () { fit(); if (!done) paint(); }, function () {});
  }
  start();
})();
