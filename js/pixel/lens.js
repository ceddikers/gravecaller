'use strict';
// The camera lens.
//
// The world is drawn into a fixed 1280 × 720 scene (plus a small margin): one art pixel is a 2 × 2
// block there, while light, glow and particles are smooth. A small WebGL pass then puts the scene on
// the screen at any size with crisp pixel edges, and adds what makes it look like a lit miniature:
// a tilt-shift blur above and below the action, bloom on everything bright, and a colour grade.
// Without WebGL the scene is simply scaled up.

const APX = 2;                              // scene pixels per art pixel
const ART_S = BASE_ZOOM / APX;              // art pixels per ground unit
const LPAD = 16;

const Lens = {
  W: VW + LPAD * 2, H: VH + LPAD * 2, c: null, g: null,
  low: null, lg: null,
  ex: 0, ey: 0, cx: 0, cy: 0, qx: 0, qy: 0, f: 1,
  focus: VH / 2, gl: undefined,

  ensure() {
    if (!this.c) {
      this.c = document.createElement('canvas'); this.c.width = this.W; this.c.height = this.H;
      this.g = this.c.getContext('2d', { alpha: false });
      this.low = document.createElement('canvas'); this.low.width = this.W / APX; this.low.height = this.H / APX;
      this.lg = this.low.getContext('2d');
    }
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#05040a'; g.fillRect(0, 0, this.W, this.H);
    return g;
  },

  // World view: whole scene pixels at the base zoom. What is left over of the camera position, the
  // shake and the zoom punch are applied when the scene is put on the screen.
  beginWorld() {
    const g = this.ensure(), z = BASE_ZOOM;
    this.ex = Math.round(this.W / 2 - z * Cam.x); this.ey = Math.round(this.H / 2 - z * Cam.y);
    this.cx = this.ex + z * Cam.x; this.cy = this.ey + z * Cam.y;
    this.qx = VW / 2 + Cam.ox; this.qy = VH / 2 + Cam.oy;
    this.f = Cam.zoom / z;
    g.setTransform(z, 0, 0, z, this.ex, this.ey);
    return g;
  },

  // A scene in the logical view's own coordinates (the title).
  beginFlat() {
    const g = this.ensure();
    this.cx = this.W / 2; this.cy = this.H / 2; this.qx = VW / 2; this.qy = VH / 2; this.f = 1;
    g.setTransform(1, 0, 0, 1, LPAD, LPAD);
    return g;
  },

  // Draws fn at art resolution (chunky shapes: flames, smoke) and adds it to the scene.
  chunky(fn, op = 'source-over') {
    const g = this.g, q = this.lg, M = g.getTransform();
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalAlpha = 1; q.globalCompositeOperation = 'source-over';
    q.clearRect(0, 0, this.low.width, this.low.height);
    q.setTransform(M.a / APX, 0, 0, M.d / APX, M.e / APX, M.f / APX);
    fn(q);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = op; g.imageSmoothingEnabled = false;
    g.drawImage(this.low, 0, 0, this.W, this.H);
    g.restore();
  },

  // Puts the scene on ctx (the main canvas, in its logical view).
  // o: tilt (blur amount), dim, sat
  end(ctx, o = {}) {
    if (this.gl === undefined) this.gl = initLensGL();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const w = Math.round(VW * view.s), h = Math.round(VH * view.s), L = this.gl;
    if (L && !L.gl.isContextLost()) {
      const k = Math.min(1, 2560 / w), tw = Math.round(w * k), th = Math.round(h * k);
      drawLensGL(L, this, tw, th, o);
      ctx.imageSmoothingEnabled = k < 1;
      ctx.drawImage(L.canvas, 0, 0, tw, th, view.ox, view.oy, w, h);
    } else {
      ctx.imageSmoothingEnabled = false;
      const s = view.s * this.f;
      ctx.drawImage(this.c, view.ox + view.s * this.qx - this.cx * s, view.oy + view.s * this.qy - this.cy * s, this.W * s, this.H * s);
    }
    ctx.restore();
  },
};

// ---------------------------------------------------------------- the WebGL pass

const LENS_VS = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }';
const LENS_HEAD = 'precision highp float; varying vec2 uv; uniform sampler2D t0;';
const LENS_FS = {
  // half-size copy
  down: LENS_HEAD + `uniform vec2 px; void main(){
    gl_FragColor = 0.25*(texture2D(t0,uv+px*vec2(-.5,-.5))+texture2D(t0,uv+px*vec2(.5,-.5))+texture2D(t0,uv+px*vec2(-.5,.5))+texture2D(t0,uv+px*vec2(.5,.5))); }`,
  // the bright part of the picture, which will glow
  bright: LENS_HEAD + `uniform vec2 px; void main(){
    vec3 c = 0.25*(texture2D(t0,uv+px*vec2(-1.,-1.)).rgb+texture2D(t0,uv+px*vec2(1.,-1.)).rgb+texture2D(t0,uv+px*vec2(-1.,1.)).rgb+texture2D(t0,uv+px*vec2(1.,1.)).rgb);
    float m = max(c.r,max(c.g,c.b));
    gl_FragColor = vec4(c*smoothstep(0.5,0.95,m),1.); }`,
  blur: LENS_HEAD + `uniform vec2 dir; void main(){
    vec3 c = texture2D(t0,uv).rgb*0.2270;
    c += (texture2D(t0,uv+dir*1.3846).rgb+texture2D(t0,uv-dir*1.3846).rgb)*0.3162;
    c += (texture2D(t0,uv+dir*3.2308).rgb+texture2D(t0,uv-dir*3.2308).rgb)*0.0703;
    gl_FragColor = vec4(c,1.); }`,
  final: LENS_HEAD + `uniform sampler2D tSoft, tB1, tB2;
    uniform vec2 res, size, ctr, q0; uniform float f, focus, tilt, scale, dim, sat, bloom, vig;
    void main(){
      vec2 q = vec2(uv.x, 1.-uv.y)*res;                       // the logical view, y down
      vec2 s = ctr + (q - q0)/f;                              // scene pixels, y down
      vec2 t = vec2(s.x, size.y - s.y);
      // crisp edges at any scale: blend only across the last screen pixel of each scene pixel
      vec2 b = floor(t-0.5)+0.5, fr = t - b;
      vec2 w = clamp((fr-0.5)*scale*f+0.5, 0., 1.);
      vec2 st = (b+w)/size, su = t/size;
      vec3 c = texture2D(t0,st).rgb;
      vec3 soft = texture2D(tSoft,su).rgb;
      float d = (q.y - focus)/res.y;
      float k = d < 0. ? smoothstep(0.2,0.5,-d) : smoothstep(0.24,0.52,d);
      c = mix(c, soft, k*tilt);
      c += (texture2D(tB1,su).rgb*0.5 + texture2D(tB2,su).rgb*0.55)*bloom;
      // grade: cool shadows, warm light, a soft shoulder and a little more contrast
      float l = dot(c, vec3(.3,.59,.11));
      c = max(mix(vec3(l), c, sat), 0.);
      c += mix(vec3(-.002,.0,.012), vec3(.02,.006,-.014), smoothstep(0.05,0.6,l));
      c = max(c, 0.);
      c = c*(1.0+c*0.12)/(1.0+c*0.2)*1.1;
      c = mix(c, c*c*(3.-2.*c), 0.22*step(max(c.r,max(c.g,c.b)),1.));
      vec2 v = (q/res-0.5)*vec2(1.05,1.15);
      c *= 1.-smoothstep(0.16,0.72,dot(v,v)*1.5)*0.8*vig;
      gl_FragColor = vec4(c*dim,1.);
    }`,
};

function initLensGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const vs = sh(gl.VERTEX_SHADER, LENS_VS), P = {};
    for (const k in LENS_FS) {
      const p = gl.createProgram();
      gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, LENS_FS[k]));
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      P[k] = { p, u };
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = (w, h) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const target = (w, h) => {
      const t = tex(w, h), fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, fb, w, h };
    };
    const T = {};
    for (const [k, d] of [['a', 2], ['b', 2], ['c', 4], ['d', 4], ['e', 8], ['f', 8]]) T[k] = target(Math.ceil(Lens.W / d), Math.ceil(Lens.H / d));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    return { canvas, gl, P, T, scene: tex(), ready: false };
  } catch (e) {
    console.warn('Lens effects unavailable:', e.message);
    return null;
  }
}

function drawLensGL(L, S, tw, th, o) {
  const { gl, P, T, canvas } = L;
  if (canvas.width !== tw || canvas.height !== th) { canvas.width = tw; canvas.height = th; }
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, L.scene);
  if (!L.ready) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.c); L.ready = true; }
  else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, S.c);
  const pass = (prog, src, dst, set) => {
    const p = P[prog];
    gl.useProgram(p.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
    gl.viewport(0, 0, dst ? dst.w : tw, dst ? dst.h : th);
    gl.bindTexture(gl.TEXTURE_2D, src);
    gl.uniform1i(p.u.t0, 0);
    set(p.u);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const blur = (A, B, r) => {
    pass('blur', A.t, B, u => gl.uniform2f(u.dir, r / A.w, 0));
    pass('blur', B.t, A, u => gl.uniform2f(u.dir, 0, r / A.h));
  };
  pass('down', L.scene, T.a, u => gl.uniform2f(u.px, 1 / S.W, 1 / S.H));
  pass('bright', T.a.t, T.c, u => gl.uniform2f(u.px, 1 / T.a.w, 1 / T.a.h));
  blur(T.c, T.d, 1);
  pass('down', T.c.t, T.e, u => gl.uniform2f(u.px, 1 / T.c.w, 1 / T.c.h));
  blur(T.e, T.f, 1); blur(T.e, T.f, 1.6);
  blur(T.a, T.b, 0.9); blur(T.a, T.b, 1.3);
  const bind = (n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); };
  bind(1, T.a.t); bind(2, T.c.t); bind(3, T.e.t);
  gl.activeTexture(gl.TEXTURE0);
  pass('final', L.scene, null, u => {
    gl.uniform1i(u.tSoft, 1); gl.uniform1i(u.tB1, 2); gl.uniform1i(u.tB2, 3);
    gl.uniform2f(u.res, VW, VH); gl.uniform2f(u.size, S.W, S.H);
    gl.uniform2f(u.ctr, S.cx, S.cy); gl.uniform2f(u.q0, S.qx, S.qy);
    gl.uniform1f(u.f, S.f); gl.uniform1f(u.scale, tw / VW);
    gl.uniform1f(u.focus, S.focus);
    gl.uniform1f(u.tilt, G.settings.blur === false ? 0 : o.tilt === undefined ? 0.85 : o.tilt);
    gl.uniform1f(u.dim, o.dim === undefined ? 1 : o.dim);
    gl.uniform1f(u.sat, o.sat === undefined ? 1.12 : o.sat);
    gl.uniform1f(u.bloom, o.bloom === undefined ? 1 : o.bloom);   // (a pale, flat-lit room turns its bloom and vignette down: the Ronin's courtyard)
    gl.uniform1f(u.vig, o.vig === undefined ? 1 : o.vig);
  });
  for (let n = 1; n < 4; n++) bind(n, null);
  gl.activeTexture(gl.TEXTURE0);
}
