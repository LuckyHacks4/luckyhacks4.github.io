(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the three sides of Lucky ---------- */
  // scale: photo height as a share of the stage. x: where it sits (0 left, 1 right).
  const ROLES = {
    analyst: {
      img: 'images/cut/analyst.webp', scale: 1, x: 1,
      role: 'Technical Analyst 2 at Bird Construction',
      text: 'I keep offices and job sites across BC running, from Tier 2 support to the Starlink and Cradlepoint links that put remote sites online.',
      cta: ['See my experience', '#experience']
    },
    developer: {
      img: 'images/cut/developer.webp', scale: 1, x: .72,
      role: 'Full-stack developer',
      text: 'I build web apps in React and Node.js. ObjectHunt, my multiplayer photo scavenger hunt, has reached more than 100,000 monthly users.',
      cta: ['See my projects', '#projects']
    },
    creator: {
      img: 'images/cut/creator.webp', scale: .94, x: 1,
      role: 'Gaming creator, Lucky Hacks',
      text: 'I play, stream and edit gaming videos for YouTube and Instagram.',
      cta: ['Watch on YouTube', 'https://www.youtube.com/@LuckyHacks4']
    }
  };
  const hero = $('.hero'), stage = $('.stage'), still = $('.stage img'), h1 = $('.hero h1');
  let current = 'analyst', view = null, settle = 0;
  const wall = window.makeWall?.(hero, { calmZone: '.intro' });
  window.makeWall?.($('#contact'), { calmZone: '.contact > p, .mail, .contact ul' });
  const flexers = [];

  function pick(name) {
    if (name === current) return;
    current = name;
    const r = ROLES[name], from = $(`[data-pick=${name}]`).getBoundingClientRect(), hb = hero.getBoundingClientRect();
    hero.style.setProperty('--wx', from.left + from.width / 2 - hb.left + 'px');
    hero.style.setProperty('--wy', from.top - hb.top + 'px');
    hero.style.backgroundColor = getComputedStyle(hero).backgroundColor;
    document.body.dataset.role = name;
    $$('[data-pick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === name));
    $('.intro-role').textContent = r.role;
    $('.intro-text').textContent = r.text;
    const cta = $('[data-cta]');
    cta.textContent = r.cta[0]; cta.href = r.cta[1];
    if (r.cta[1][0] === '#') { cta.removeAttribute('target'); cta.removeAttribute('rel'); }
    else { cta.target = '_blank'; cta.rel = 'noopener'; }
    still.src = r.img;
    hero.classList.remove('switching'); void hero.offsetWidth; hero.classList.add('switching');
    clearTimeout(settle); settle = setTimeout(() => { hero.classList.remove('switching'); hero.style.backgroundColor = ''; }, calm ? 0 : 780);
    flexers.forEach(f => f.slam && f.slam());
    if (wall) wall.to(name, from.left + from.width / 2 - hb.left, from.top - hb.top);
    if (view) view.show(name);
  }
  $$('[data-pick]').forEach(b => b.addEventListener('click', () => pick(b.dataset.pick)));
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || scrollY > innerHeight * .6) return;
    const name = { 1: 'analyst', 2: 'developer', 3: 'creator' }[e.key];
    if (name) pick(name);
  });

  /* ---------- photo made of flying tiles (WebGL) ---------- */
  // Every tile is a real piece of the photo. Landed tiles are drawn as one crisp
  // image; tiles in flight are drawn as points carrying their own piece.
  const COMMON = `
    precision highp float;
    uniform vec2 uCells, uSize, uPtr; uniform float uP, uT, uPush, uR, uEdges;
    float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float landed(vec2 c){
      float d = (1.-c.y/uCells.y)*.6 + hash(c)*.4;
      return clamp((uP*1.55-d)/.55,0.,1.);
    }
    // tiles beside a cropped photo edge never settle, so the crop reads as breakup
    float loose(vec2 c){
      float e = min(c.x, uCells.x-1.-c.x)/uCells.x;
      float k = 1.-smoothstep(0.,.17,e);
      return uEdges*step(hash(c+7.3), k*k*1.25);
    }
    vec2 shove(vec2 c){
      vec2 p=(c+.5)/uCells*uSize, v=p-uPtr; float d=length(v);
      float f=max(0.,1.-d/uR); f*=f*uPush*(.5+hash(c+3.1));
      return v/max(d,1.)*f*uR*.55;
    }`;
  const QUAD_V = `attribute vec2 a; uniform vec2 uRes,uPos,uSize; varying vec2 v;
    void main(){ v=a; vec2 p=(uPos+a*uSize)/uRes*2.-1.; gl_Position=vec4(p.x,-p.y,0.,1.); }`;
  const QUAD_F = COMMON + `varying vec2 v; uniform sampler2D uTex;
    void main(){ vec2 c=floor(v*uCells);
      if(landed(c)<1. || loose(c)>.5 || length(shove(c))>.6) discard;
      gl_FragColor=texture2D(uTex,v); }`;
  const PT_V = COMMON + `attribute vec2 a; uniform vec2 uRes,uPos; uniform float uDir; varying vec2 vC; varying float vA;
    void main(){
      vec2 c=a; float l=landed(c), lo=loose(c); vec2 s=shove(c); vC=c;
      float h=hash(c+1.7), h2=hash(c+5.9);
      float cell=uSize.x/uCells.x, k=1.-l; k=k*k*(3.-2.*k);
      vec2 off=vec2((h-.5)*.5+uDir*.35, -(.1+h2*.55)*uDir)*uSize.y*k;
      float size=1.-k*.75; vA=smoothstep(0.,.25,l);
      if(lo>.5 && l>=1.){
        float t=fract(uT*(.05+h*.06)+h2); float side=c.x<uCells.x*.5?-1.:1.;
        off+=vec2(side*(.01+t*.11), -t*.14)*uSize.y; size*=1.-t;
      }
      bool hide = l<=0. || (l>=1. && lo<.5 && length(s)<=.6);
      vec2 p=(uPos+(c+.5)/uCells*uSize+off+s)/uRes*2.-1.;
      gl_Position = hide ? vec4(3.,3.,0.,1.) : vec4(p.x,-p.y,0.,1.);
      gl_PointSize = cell*size+1.;
    }`;
  const PT_F = COMMON + `varying vec2 vC; varying float vA; uniform sampler2D uTex;
    void main(){ vec4 t=texture2D(uTex,(vC+gl_PointCoord)/uCells); if(t.a<.05) discard; gl_FragColor=t*vA; }`;

  function makeView() {
    const cv = $('.shards');
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    const build = (v, f) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
      }
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    };
    const quad = build(QUAD_V, QUAD_F), pts = build(PT_V, PT_F);
    const buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b; };
    const quadBuf = buf([0, 0, 1, 0, 0, 1, 1, 1]);
    gl.enableVertexAttribArray(0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const actors = {}, live = [];     // live: photos arriving or leaving
    const ptr = { x: -9999, y: -9999, push: 0, boom: 9, px: 0, py: 0, tx: 0, ty: 0 };
    let dpr = 1, W = 0, H = 0, st = null, raf = 0, last = 0, clock = 0, visible = true;

    const load = name => actors[name] || (actors[name] = new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => { try {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        const cx = 56, cy = Math.round(cx * im.height / im.width), d = [];
        for (let y = 0; y < cy; y++) for (let x = 0; x < cx; x++) d.push(x, y);
        ok({ name, tex, cx, cy, n: d.length / 2, buf: buf(d), ratio: im.width / im.height });
      } catch (err) { no(err); } };
      im.onerror = no; im.src = ROLES[name].img;
    }));

    function measure() {
      const h = hero.getBoundingClientRect(), s = stage.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = Math.round(h.width * dpr); H = Math.round(h.height * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      st = { x: (s.left - h.left) * dpr, y: (s.top - h.top) * dpr, w: s.width * dpr, h: s.height * dpr, narrow: innerWidth <= 820 };
    }
    function place(a) {
      const r = ROLES[a.name];
      let h = st.h * r.scale, w = h * a.ratio;
      if (w > st.w) { w = st.w; h = w / a.ratio; }
      return { x: st.x + (st.w - w) * (st.narrow ? .5 : r.x), y: st.y + st.h - h, w, h };
    }
    function draw(l) {
      const a = l.a, b = place(a);
      b.x += ptr.px * 14 * dpr; b.y += (ptr.py * 6 + 7) * dpr;
      // blast: snaps out, then heals. gone: the photo breaks up as you scroll away
      const blast = ptr.boom < .14 ? ptr.boom / .14 : Math.max(0, 1 - (ptr.boom - .14) / 1.5) ** 2;
      const gone = Math.min(1, Math.max(0, (scrollY / hero.offsetHeight - .1) / .6));
      for (const pr of [quad, pts]) {
        gl.useProgram(pr.p); const u = pr.u;
        gl.bindBuffer(gl.ARRAY_BUFFER, pr === quad ? quadBuf : a.buf);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindTexture(gl.TEXTURE_2D, a.tex);
        gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uPos, b.x, b.y); gl.uniform2f(u.uSize, b.w, b.h);
        gl.uniform2f(u.uCells, a.cx, a.cy); gl.uniform1f(u.uP, l.p * (1 - gone));
        gl.uniform2f(u.uPtr, ptr.x * dpr - b.x, ptr.y * dpr - b.y);
        gl.uniform1f(u.uPush, Math.max(ptr.push, blast * 2.2)); gl.uniform1f(u.uR, b.h * (.2 + blast));
        gl.uniform1f(u.uEdges, a.name === 'developer' ? 0 : 1);
        if (u.uT) gl.uniform1f(u.uT, clock);
        if (u.uDir) gl.uniform1f(u.uDir, l.leaving || gone ? 1 : -1);
        if (pr === quad) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); else gl.drawArrays(gl.POINTS, 0, a.n);
      }
    }
    function step(dt) {
      clock += dt;
      ptr.push = Math.max(0, ptr.push - dt * 1.3); ptr.boom += dt;
      const k = Math.min(1, dt * 5); ptr.px += (ptr.tx - ptr.px) * k; ptr.py += (ptr.ty - ptr.py) * k;
      h1.style.transform = `translate(${(-ptr.px * 16).toFixed(1)}px,${(-ptr.py * 8).toFixed(1)}px)`;
      for (let i = live.length - 1; i >= 0; i--) {
        const l = live[i];
        l.p = l.leaving ? l.p - dt / .75 : Math.min(1, l.p + dt / 1.5);
        if (l.p <= 0 && l.leaving) live.splice(i, 1);
      }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      live.forEach(draw);
    }
    function frame(t) {
      raf = 0;
      step(Math.min(.05, (t - last) / 1000 || 0)); last = t;
      if (visible) raf = requestAnimationFrame(frame);
    }
    const wake = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    measure();
    new ResizeObserver(measure).observe(hero);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(hero);
    hero.addEventListener('pointermove', e => {
      const h = hero.getBoundingClientRect();
      ptr.x = e.clientX - h.left; ptr.y = e.clientY - h.top;
      ptr.push = Math.min(1, ptr.push + .12);
      if (e.pointerType === 'mouse') { ptr.tx = ptr.x / h.width * 2 - 1; ptr.ty = ptr.y / h.height * 2 - 1; }
    });
    const boom = (x, y) => { ptr.x = x; ptr.y = y; ptr.boom = 0; };
    hero.addEventListener('click', e => {
      const h = hero.getBoundingClientRect(), s = stage.getBoundingClientRect();
      if (e.target.closest('[data-boom]')) return boom(s.left - h.left + s.width * .55, s.top - h.top + s.height * .5);
      if (e.target.closest('a,button')) return;
      if (e.clientX > s.left && e.clientX < s.right && e.clientY > s.top && e.clientY < s.bottom) boom(e.clientX - h.left, e.clientY - h.top);
    });
    cv.addEventListener('webglcontextlost', () => { hero.classList.remove('gl'); visible = false; });

    let want = '';
    return {
      show(name) {
        want = name;
        load(name).then(a => {
          if (want !== name) return;
          live.forEach(l => { l.leaving = true; });
          live.push({ a, p: 0, leaving: false });
          hero.classList.add('gl'); wake();
        }).catch(() => hero.classList.remove('gl'));
      },
      warm: () => Object.keys(ROLES).forEach(n => load(n).catch(() => {}))
    };
  }
  if (!calm) {
    try { view = makeView(); } catch (err) { console.warn('Tile animation is off:', err.message); }
    if (view) { view.show(current); addEventListener('load', () => setTimeout(view.warm, 600)); }
  }

  /* ---------- letters that stretch towards the pointer ---------- */
  if (!calm) $$('[data-flex]').forEach(el => {
    const zone = el.closest('section'), base = parseFloat(getComputedStyle(el).fontStretch) || 112;
    const ls = [...el.textContent].map(ch => { const i = document.createElement('i'); i.textContent = ch; i.setAttribute('aria-hidden', 'true'); return { i, now: base }; });
    el.replaceChildren(...ls.map(l => l.i));
    let x = null, y = 0, raf = 0;
    const run = () => {
      raf = 0; let busy = false;
      const xs = ls.map(l => { const b = l.i.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.height]; });
      ls.forEach((l, n) => {
        const [cx, cy, h] = xs[n];
        const near = x === null ? 0 : Math.max(0, 1 - Math.hypot(x - cx, (y - cy) * 1.3) / (h * 1.5));
        const goal = x === null || Math.abs(y - cy) > h * 1.2 ? base : base - 22 + near * 60;
        l.now += (goal - l.now) * .16;
        if (Math.abs(goal - l.now) > .3) busy = true; else l.now = goal;
        l.i.style.fontStretch = l.now.toFixed(1) + '%';
      });
      if (busy) raf = requestAnimationFrame(run);
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(run); };
    zone.addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; go(); });
    for (const t of ['pointerleave', 'pointercancel', 'pointerup']) zone.addEventListener(t, e => { if (t !== 'pointerup' || e.pointerType !== 'mouse') { x = null; go(); } });
    const slam = () => { ls.forEach(l => { l.now = 50; }); go(); };
    if (zone === hero) flexers.push({ slam });
    else new IntersectionObserver(([e]) => { if (e.isIntersecting) slam(); }, { threshold: .4 }).observe(el);
  });

  /* ---------- section titles widen as they scroll in ---------- */
  if (!calm) {
    const heads = $$('#experience h2, #certifications h2');
    const widen = () => heads.forEach(h => {
      const k = Math.min(1, Math.max(0, (innerHeight - h.getBoundingClientRect().top) / (innerHeight * .55)));
      h.style.fontStretch = 50 + 75 * k + '%';
    });
    addEventListener('scroll', widen, { passive: true }); widen();
  }

  /* ---------- certification cards ---------- */
  if (!calm) $$('.slots li').forEach(c => {
    c.addEventListener('pointermove', e => {
      const b = c.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height));
      const set = (k, v) => c.style.setProperty(k, v);
      set('--mx', x * 100 + '%'); set('--my', y * 100 + '%'); set('--ry', (x - .5) * 26 + 'deg'); set('--rx', (.5 - y) * 22 + 'deg');
      c.classList.add('held');
    });
    for (const t of ['pointerleave', 'pointercancel']) c.addEventListener(t, () => { c.classList.remove('held'); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- header ---------- */
  const top = $('.top'), nav = $('#nav'), menu = $('.menu-btn');
  const paint = () => top.classList.toggle('solid', scrollY > 50);
  addEventListener('scroll', paint, { passive: true }); paint();
  const setMenu = open => { nav.classList.toggle('open', open); top.classList.toggle('menu-open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

  /* ---------- the hunt ---------- */
  // x, y and r are percentages of the photo's width and height.
  const ITEMS = [
    { find: 'the wolf', x: 86, y: 66, r: 11 },
    { find: 'the headphones', x: 75.3, y: 49, r: 5.5 },
    { find: 'the mouse', x: 60.6, y: 69, r: 5 },
    { find: 'the action figure', x: 63, y: 37, r: 5.5 },
    { find: 'the phone', x: 16, y: 47.5, r: 7 }
  ];
  const game = $('.hunt-game'), photo = $('.hunt-photo'), goal = $('.hunt-goal'), time = $('.hunt-time'), skip = $('[data-skip]'), startBtn = $('[data-start]');
  let at = -1, t0 = 0, helped = 0, tick = 0;
  const secs = () => ((performance.now() - t0) / 1000).toFixed(1);
  const ask = () => { goal.textContent = `Find ${ITEMS[at].find} (${at + 1} of ${ITEMS.length})`; };
  startBtn.addEventListener('click', e => {
    e.stopPropagation();
    $$('.mark', photo).forEach(m => m.remove());
    at = 0; helped = 0; t0 = performance.now(); game.classList.add('playing'); skip.hidden = false; ask();
    skip.focus({ preventScroll: true });
    clearInterval(tick); tick = setInterval(() => { time.textContent = secs() + 's'; }, 100);
  });
  function found() {
    const it = ITEMS[at], m = document.createElement('i');
    m.className = 'mark'; m.style.cssText = `left:${it.x}%;top:${it.y}%;width:${it.r * 2}%`;
    photo.append(m);
    if (++at < ITEMS.length) return ask();
    clearInterval(tick); const s = secs(); time.textContent = s + 's';
    goal.textContent = helped ? `All done in ${s} seconds, with ${helped} shown to you.` : `You found all five in ${s} seconds.`;
    at = -1; skip.hidden = true;
    setTimeout(() => { game.classList.remove('playing'); startBtn.textContent = 'Play again'; }, 1200);
  }
  photo.addEventListener('click', e => {
    if (at < 0) return;
    const b = photo.getBoundingClientRect(), it = ITEMS[at];
    const dx = e.clientX - b.left - it.x / 100 * b.width, dy = e.clientY - b.top - it.y / 100 * b.height;
    if (Math.hypot(dx, dy) <= Math.max(22, it.r / 100 * b.width)) return found();
    const x = document.createElement('i');
    x.className = 'miss'; x.style.cssText = `left:${e.clientX - b.left}px;top:${e.clientY - b.top}px`;
    photo.append(x); setTimeout(() => x.remove(), 600);
  });
  skip.addEventListener('click', () => { if (at >= 0) { helped++; found(); } });
})();
