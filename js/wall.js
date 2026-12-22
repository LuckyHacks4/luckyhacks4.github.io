/* A living wall of 3D blocks behind the hero and the contact section.
   Each role moves differently: analyst is network traffic, developer is falling code,
   creator is a music equaliser. One draw call, runs on the graphics chip. */
window.makeWall = (section, { role = 'analyst', calmZone = null } = {}) => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  cv.className = 'wall'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'low-power' });
  const inst = gl && gl.getExtension('ANGLE_instanced_arrays');
  if (!inst) return null;

  const MODES = { analyst: 0, developer: 1, creator: 2 };
  const SEAM = [[.02, .07, .42], [.02, .42, .31], [.74, .49, 0]];
  const VS = `
    precision highp float;
    attribute vec3 a; attribute vec3 n; attribute vec2 c;
    uniform vec2 uRes, uGrid, uPtr, uOrigin, uShock, uTilt; uniform float uS, uT, uPush, uFront, uAge; uniform float uFrom, uTo; uniform vec4 uCalm;
    varying vec3 vCol;
    float hash(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
    float hash2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float trail(float head, float pos, float len, float wrap){ float d=mod(head-pos,wrap); return exp(-d/len)*step(d,len*5.); }
    // x: height, y: glow
    vec2 dance(float m, vec2 g, float t){
      float w=.5+.25*sin(g.x*.42+t*.8+sin(g.y*.31+t*.35)*1.6)+.25*sin(g.y*.55-t*.62+g.x*.17);
      if(m<.5){
        float r=hash(g.y+3.), k=hash(g.x+71.), glow=0.;
        if(r>.45) glow+=trail(t*(5.+r*7.)+r*90., r>.72?g.x:uGrid.x-g.x, 2.2, uGrid.x+16.);
        if(k>.66) glow+=trail(t*(4.+k*5.)+k*70., k>.83?g.y:uGrid.y-g.y, 1.8, uGrid.y+18.);
        return vec2(w*.75+glow*.55, min(glow,1.));
      }
      if(m<1.5){
        float r=hash(g.x*1.7+11.), s=trail(t*(4.5+r*7.)+r*80., g.y, 3.4, uGrid.y+9.);
        s*=.55+.45*step(.35,hash2(g+floor(t*5.)));
        return vec2(w*.38+s*.95, s);
      }
      float r=hash(g.x+5.), beat=pow(.5+.5*sin(t*6.6),3.);
      float lvl=(.16+.34*abs(sin(t*(1.2+r*1.7)+r*6.283))+.24*beat*(1.-abs(g.x/uGrid.x-.5))+.12*sin(g.x*.5+t))*uGrid.y;
      float up=uGrid.y-g.y, on=1.-smoothstep(lvl-.6,lvl+.6,up), tip=exp(-abs(up-lvl)*.8);
      return vec2(w*.22+on*.6+tip*.35, max(tip,on*.25));
    }
    void shade(float m, out vec3 lo, out vec3 hi, out vec3 gl){
      if(m<.5){ lo=vec3(.04,.14,.72); hi=vec3(.25,.42,1.); gl=vec3(.42,.86,1.); }
      else if(m<1.5){ lo=vec3(.07,.68,.50); hi=vec3(.20,.82,.63); gl=vec3(.82,1.,.93); }
      else { lo=vec3(.95,.66,.03); hi=vec3(1.,.81,.25); gl=vec3(1.,.96,.80); }
    }
    void main(){
      vec2 mid=(c+.5-uGrid*.5)*uS+uRes*.5;             // centre of this block in pixels
      float jit=hash2(c)*.12, t=uT;
      float d=distance(mid,uOrigin), k=smoothstep(d-uS,d+uS*2.,uFront);
      vec2 h=mix(dance(uFrom,c,t),dance(uTo,c,t),k);
      vec3 lo,hi,gw,lo2,hi2,gw2; shade(uFrom,lo,hi,gw); shade(uTo,lo2,hi2,gw2);
      lo=mix(lo,lo2,k); hi=mix(hi,hi2,k); gw=mix(gw,gw2,k);
      // settle down behind the text so it stays easy to read
      vec2 q=smoothstep(uCalm.xy-uS*2.,uCalm.xy+uS,mid)*(1.-smoothstep(uCalm.zw-uS,uCalm.zw+uS*2.,mid));
      float quiet=max(q.x*q.y,1.-smoothstep(50.,100.,mid.y)); h.x=mix(h.x,h.x*.45,quiet); h.y*=1.-.85*quiet;
      float p=1.-smoothstep(0.,uS*3.6,distance(mid,uPtr)); h.x+=p*p*uPush*1.1; h.y+=p*p*uPush*.35;
      float ring=distance(mid,uShock)-uAge*uS*26., f=exp(-pow(ring/(uS*1.7),2.))*max(0.,1.-uAge/1.5); h.x+=f*2.; h.y+=f*.75;
      float w=exp(-pow((d-uFront)/(uS*1.6),2.))*step(1.,uFront)*step(.5,abs(uTo-uFrom)); h.x+=w*1.6; h.y+=w*.5;
      float z=(h.x+jit)*uS*1.05;
      vec2 xy=mid+a.xy*uS*mix(.965,1.,quiet);
      float top=a.z*z, D=max(uRes.x,uRes.y)*1.15;
      vec2 e=xy-uRes*.5+top*uTilt; e*=D/(D-top);
      gl_Position=vec4(e.x/uRes.x*2.,-e.y/uRes.y*2.,-top/(uS*8.),1.);
      vec3 col=mix(lo,hi,clamp(h.x*.8+jit,0.,1.)); col=mix(col,gw,clamp(h.y,0.,1.));
      float light=n.z>.5?1.:(n.y<-.5?.86:n.x<-.5?.74:n.x>.5?.56:.48);
      if(n.z<.5) light*=mix(.62,1.,a.z);
      vCol=col*light;
    }`;
  const FS = 'precision mediump float; varying vec3 vCol; void main(){ gl_FragColor=vec4(vCol,1.); }';
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('Wall is off:', gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(prog, s);
  }
  ['a', 'n', 'c'].forEach((name, i) => gl.bindAttribLocation(prog, i, name));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const u = n => gl.getUniformLocation(prog, n), U = {};
  for (const n of ['uRes', 'uGrid', 'uPtr', 'uOrigin', 'uShock', 'uTilt', 'uS', 'uT', 'uPush', 'uFront', 'uAge', 'uFrom', 'uTo', 'uCalm']) U[n] = u(n);

  // A box without its hidden back: position (x, y, z) then normal
  const V = [], face = (pts, n) => { for (const i of [0, 1, 2, 0, 2, 3]) V.push(...pts[i], ...n); }, h = .5;
  face([[-h, -h, 1], [h, -h, 1], [h, h, 1], [-h, h, 1]], [0, 0, 1]);
  face([[-h, -h, 0], [h, -h, 0], [h, -h, 1], [-h, -h, 1]], [0, -1, 0]); face([[-h, h, 0], [h, h, 0], [h, h, 1], [-h, h, 1]], [0, 1, 0]);
  face([[-h, -h, 0], [-h, h, 0], [-h, h, 1], [-h, -h, 1]], [-1, 0, 0]); face([[h, -h, 0], [h, h, 0], [h, h, 1], [h, -h, 1]], [1, 0, 0]);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  const cells = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cells);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0); inst.vertexAttribDivisorANGLE(2, 1);
  gl.enable(gl.DEPTH_TEST);

  let W = 0, H = 0, S = 60, cols = 0, rows = 0, dpr = 1, raf = 0, last = 0, t = 20, visible = false, calm = [-9999, -9999, -9998, -9998];
  const s = { from: MODES[role], to: MODES[role], front: 0, ox: 0, oy: 0, px: -9999, py: -9999, push: 0, sx: 0, sy: 0, age: 9, tx: 0, ty: 0, cx: 0, cy: 0 };
  function measure() {
    const b = section.getBoundingClientRect();
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return; dpr = Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    S = Math.min(74, Math.max(38, W / 21)); cols = Math.ceil(W / S) + 4; rows = Math.ceil(H / S) + 4;
    const d = new Float32Array(cols * rows * 2);
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++) { d[i++] = x; d[i++] = y; }
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
    const zs = calmZone ? [...section.querySelectorAll(calmZone)].map(e => e.getBoundingClientRect()) : [];
    if (zs.length) calm = [Math.min(...zs.map(z => z.left)) - b.left, Math.min(...zs.map(z => z.top)) - b.top, Math.max(...zs.map(z => z.right)) - b.left, Math.max(...zs.map(z => z.bottom)) - b.top];
    if (still || !visible) draw();
  }
  function draw() {
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(...SEAM[s.to], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uGrid, cols, rows); gl.uniform1f(U.uS, S); gl.uniform1f(U.uT, t);
    gl.uniform2f(U.uPtr, s.px, s.py); gl.uniform1f(U.uPush, s.push); gl.uniform2f(U.uOrigin, s.ox, s.oy); gl.uniform1f(U.uFront, s.front);
    gl.uniform2f(U.uShock, s.sx, s.sy); gl.uniform1f(U.uAge, s.age); gl.uniform1f(U.uFrom, s.from); gl.uniform1f(U.uTo, s.to);
    gl.uniform2f(U.uTilt, .24 + s.cx * .22, -.34 + s.cy * .18); gl.uniform4f(U.uCalm, ...calm);
    inst.drawArraysInstancedANGLE(gl.TRIANGLES, 0, 30, cols * rows);
  }
  function frame(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt;
    s.push = Math.max(0, s.push - dt * .9); s.age += dt;
    s.cx += (s.tx - s.cx) * Math.min(1, dt * 4); s.cy += (s.ty - s.cy) * Math.min(1, dt * 4);
    if (s.from !== s.to) { s.front += dt * Math.hypot(W, H) / .85; if (s.front > Math.hypot(W, H) + S * 6) { s.from = s.to; s.front = 0; } }
    draw(); if (visible) raf = requestAnimationFrame(frame);
  }
  section.prepend(cv); section.classList.add('walled'); measure();
  new ResizeObserver(measure).observe(section);
  cv.addEventListener('webglcontextlost', () => { visible = false; section.classList.remove('walled'); cv.remove(); });
  if (!still) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }).observe(section);
    section.addEventListener('pointermove', e => { const b = section.getBoundingClientRect(); s.px = e.clientX - b.left; s.py = e.clientY - b.top; s.push = Math.min(1, s.push + .14); if (e.pointerType === 'mouse') { s.tx = s.px / W * 2 - 1; s.ty = s.py / H * 2 - 1; } });
    section.addEventListener('click', e => {
      if (e.target.closest('[data-pick],a')) return;
      const b = section.getBoundingClientRect(), r = e.target.closest('[data-boom]') && section.querySelector('.stage')?.getBoundingClientRect();
      s.sx = (r ? r.left + r.width * .55 : e.clientX) - b.left; s.sy = (r ? r.top + r.height * .5 : e.clientY) - b.top; s.age = 0;
    });
  }
  return { to(name, x, y) { s.from = s.to; s.to = MODES[name]; s.ox = x; s.oy = y; s.front = 1; if (still) { s.from = s.to; draw(); } } };
};
