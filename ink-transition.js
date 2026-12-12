/**
 * FindIt — WebGL2 Ink-Bleed Theme Transition
 * Adapted from codemure-official/ink-bleed-theme-changer (vanilla ES6, zero build step)
 * Tuned to FindIt's Gothic Archive aesthetic (Warm Vellum <-> Nocturnal Obsidian).
 */
(function () {
  'use strict';

  const HTML2CANVAS_CDN =
    'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';

  const NOISE_SIZE = 256;
  const NOISE_CELLS = 32;

  const DURATION_MS = 1400;
  const FADE_OUT_MS = 150;

  const SPREAD = {
    growth: 0.7,
    cleanupFrom: 0.45,
    cleanupReach: 0.4,
    cleanupPow: 2,
  };

  const INK_PARAMS = {
    tendril: 1.0,
    noiseScale: 1.0,
    softness: 1.4,
    drift: 1.0,
    timeScale: 1.0,
  };

  // Gothic Archive palette: deep obsidian-oxblood ink (to dark) & warm candlelit vellum (to light)
  const RIM_COLOR = {
    dark: [0.18, 0.04, 0.06],
    light: [0.97, 0.94, 0.88],
  };

  const THEME_BG = {
    dark: '#11100f',
    light: '#f5f1e8',
  };

  const FULLSCREEN_VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const INK_FRAG = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform vec2 uFromSize;
uniform vec2 uToSize;
uniform vec4 uFromMap;
uniform vec4 uToMap;
uniform float uCanvasScale;
uniform vec2 uRes;

uniform vec2 uCenter;
uniform float uRadius;
uniform float uCleanup;
uniform float uTime;
uniform float uRef;
uniform vec2 uSeed;
uniform mat2 uSeedRot;

uniform float uTendril;
uniform float uNoiseScale;
uniform float uSoftness;
uniform float uDrift;
uniform vec3 uRimColor;

out vec4 outColor;

const float A_LOBE = 0.22;
const float A_BLOB = 0.20;
const float A_SUM = A_LOBE + A_BLOB;
const float TENDRIL_REACH = 0.24;
const float FIBRE_PX = 1.8;
const float THIN_MAX_PX = 26.0;
const float SPECK_PX = 18.0;
const float HAZE_PX = 16.0;

uniform sampler2D uNoise;
const float INV_CELLS = 1.0 / 32.0;

float gnoise(vec2 p) {
  return textureLod(uNoise, p * INV_CELLS, 0.0).r * 2.0 - 1.0;
}

float gnoise2(vec2 p) {
  return textureLod(uNoise, p * INV_CELLS, 0.0).g * 2.0 - 1.0;
}

const mat2 OCT = mat2(0.8, 0.6, -0.6, 0.8) * 2.03;

float fbm3(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { s += a * gnoise(p); p = OCT * p + 17.13; a *= 0.5; }
  return s / 0.875;
}

float fbm4(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * gnoise(p); p = OCT * p + 17.13; a *= 0.5; }
  return s / 0.9375;
}

float fbm5(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * gnoise(p); p = OCT * p + 17.13; a *= 0.5; }
  return s / 0.96875;
}

vec3 sampleDoc(sampler2D tex, vec2 size, vec4 map, vec2 devPx) {
  vec2 texPx = devPx * map.x + map.yz;
  if (map.w > 0.5) texPx.y = size.y - texPx.y;
  vec2 uv = clamp(texPx, vec2(0.5), size - 0.5) / size;
  return texture(tex, uv).rgb;
}

void main() {
  vec2 devPx = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 css = devPx / uCanvasScale;
  vec2 rel = css - uCenter;
  float d = length(rel);
  float R = uRadius;
  float cleanup = uCleanup;

  float inner = R * (1.0 - A_SUM) + cleanup - FIBRE_PX - THIN_MAX_PX - uSoftness * 2.0;
  float outer = R * (1.0 + A_SUM) * (1.0 + TENDRIL_REACH * uTendril) + cleanup + FIBRE_PX + SPECK_PX + uSoftness * 2.0;
  if (d < inner) {
    outColor = vec4(sampleDoc(uTo, uToSize, uToMap, devPx), 1.0);
    return;
  }
  if (d > outer) {
    outColor = vec4(sampleDoc(uFrom, uFromSize, uFromMap, devPx), 1.0);
    return;
  }

  float t = uTime * uDrift;
  vec2 p = rel / uRef;
  vec2 dir = uSeedRot * (rel / max(d, 1e-3));
  float ns = uNoiseScale;

  vec2 q = p * (2.4 * ns) + uSeed;
  vec2 w = vec2(
    fbm3(q + vec2(0.0, 0.31 * t)),
    fbm3(q + vec2(5.2, 1.3) - vec2(0.27 * t, 0.0))
  );

  float blob = fbm5(q + 2.3 * w + vec2(0.12 * t, -0.08 * t));
  vec2 lq = dir * 0.9 + uSeed.yx * 0.37 + vec2(0.06 * t);
  float lobes = gnoise(lq) * 0.75 + gnoise(lq * 2.1 + 9.1) * 0.25;
  float reach = clamp(1.0 + A_LOBE * 1.6 * lobes + A_BLOB * 1.5 * blob, 1.0 - A_SUM, 1.0 + A_SUM);
  float f = d - R * reach;

  float gate = smoothstep(-0.35, 0.4, fbm3(dir * 1.6 + uSeed * 0.61 + 3.7));
  vec2 tq = dir * (2.2 * ns) + (d / uRef) * vec2(2.6, -1.9) * ns + 1.2 * w + uSeed * 1.7 + vec2(0.0, 0.18 * t);
  float n = fbm4(tq);
  float ridgePx = abs(n) * max(d, 24.0) / (4.0 * ns);
  float lenN = gnoise(dir * 3.1 + uSeed * 0.43 + vec2(0.1 * t)) * 0.5 + 0.5;
  float L = uTendril * TENDRIL_REACH * R * gate * (0.35 + 0.65 * lenN);
  float along = clamp(f / max(L, 1.0), 0.0, 1.0);
  float width = clamp(R * 0.022, 1.5, 9.0) * (1.0 - along * along) * gate;
  float ft = max(f - L, ridgePx - width);
  float k = 6.0;
  float hh = clamp(0.5 + 0.5 * (ft - f) / k, 0.0, 1.0);
  f = mix(ft, f, hh) - k * hh * (1.0 - hh);

  vec2 fq = css * 0.34 + uSeed * 13.0;
  float fibre = gnoise2(fq) * 0.65 + gnoise2(OCT * fq + 5.3) * 0.35;
  f += fibre * FIBRE_PX;

  f -= cleanup;

  float soft = max(uSoftness, 0.6);
  float inked = 1.0 - smoothstep(-soft, soft, f);

  float thinW = mix(3.0, THIN_MAX_PX, clamp(blob * 0.8 + 0.3, 0.0, 1.0));
  float density = mix(0.6, 1.0, smoothstep(0.0, thinW, -f));
  float cov = inked * density;

  float hazeW = mix(4.0, HAZE_PX, clamp(0.5 + 0.5 * blob, 0.0, 1.0));
  float haze = (1.0 - smoothstep(0.0, hazeW, f)) * smoothstep(-0.3, 0.6, 0.35 * fibre + w.x);
  cov = max(cov, haze * 0.24 * step(0.0, f));

  float ahead = clamp(f / SPECK_PX, 0.0, 1.0);
  if (f > 0.0 && ahead < 1.0) {
    float sn = gnoise2(css * 0.55 + uSeed * 7.0 + 41.0) * 0.5 + 0.5;
    float th = mix(0.80, 0.96, ahead);
    cov = max(cov, smoothstep(th, th + 0.04, sn) * 0.75 * (1.0 - ahead));
  }

  vec3 from = sampleDoc(uFrom, uFromSize, uFromMap, devPx);
  vec3 to = sampleDoc(uTo, uToSize, uToMap, devPx);
  vec3 col = mix(from, to, cov);

  float rimX = (f + soft * 1.1) / (soft * 1.4 + 1.2);
  float rim = exp(-rimX * rimX) * inked;
  col = mix(col, uRimColor, rim * 0.45);

  outColor = vec4(col, 1.0);
}`;

  // --- Deterministic tileable Perlin noise texture (4 channels, RGBA8) ---
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildNoiseData() {
    const rand = mulberry32(0x1b1eed);
    const data = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
    const grids = [];

    for (let ch = 0; ch < 4; ch++) {
      const gx = new Float32Array(NOISE_CELLS * NOISE_CELLS);
      const gy = new Float32Array(NOISE_CELLS * NOISE_CELLS);
      for (let i = 0; i < NOISE_CELLS * NOISE_CELLS; i++) {
        const angle = rand() * Math.PI * 2;
        gx[i] = Math.cos(angle);
        gy[i] = Math.sin(angle);
      }
      grids.push({ gx, gy });
    }

    const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const lerp = (a, b, t) => a + (b - a) * t;

    for (let y = 0; y < NOISE_SIZE; y++) {
      const gyF = (y / NOISE_SIZE) * NOISE_CELLS;
      const y0 = Math.floor(gyF) % NOISE_CELLS;
      const y1 = (y0 + 1) % NOISE_CELLS;
      const fy = gyF - Math.floor(gyF);
      const v = fade(fy);

      for (let x = 0; x < NOISE_SIZE; x++) {
        const gxF = (x / NOISE_SIZE) * NOISE_CELLS;
        const x0 = Math.floor(gxF) % NOISE_CELLS;
        const x1 = (x0 + 1) % NOISE_CELLS;
        const fx = gxF - Math.floor(gxF);
        const u = fade(fx);

        const baseIdx = (y * NOISE_SIZE + x) * 4;
        const i00 = y0 * NOISE_CELLS + x0;
        const i10 = y0 * NOISE_CELLS + x1;
        const i01 = y1 * NOISE_CELLS + x0;
        const i11 = y1 * NOISE_CELLS + x1;

        for (let ch = 0; ch < 4; ch++) {
          const { gx, gy } = grids[ch];
          const n00 = gx[i00] * fx + gy[i00] * fy;
          const n10 = gx[i10] * (fx - 1) + gy[i10] * fy;
          const n01 = gx[i01] * fx + gy[i01] * (fy - 1);
          const n11 = gx[i11] * (fx - 1) + gy[i11] * (fy - 1);
          const val = lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
          const norm = Math.max(-1, Math.min(1, val * 1.45));
          data[baseIdx + ch] = Math.round((norm * 0.5 + 0.5) * 255);
        }
      }
    }

    return data;
  }

  // --- Lazy html2canvas loader (pre-warmed on idle) ---
  let html2canvasPromise = null;

  function loadHtml2Canvas() {
    if (typeof window.html2canvas === 'function') {
      return Promise.resolve(window.html2canvas);
    }
    if (html2canvasPromise) return html2canvasPromise;

    html2canvasPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = HTML2CANVAS_CDN;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.onload = () => {
        if (typeof window.html2canvas === 'function') {
          resolve(window.html2canvas);
        } else {
          html2canvasPromise = null;
          reject(new Error('html2canvas did not initialize'));
        }
      };
      script.onerror = () => {
        html2canvasPromise = null;
        reject(new Error('Failed to load html2canvas'));
      };
      document.head.appendChild(script);
    });

    return html2canvasPromise;
  }

  // --- WebGL2 Ink Renderer with ping-pong FBO freeze support ---
  class InkRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
      });
      if (!gl) throw new Error('WebGL2 unavailable');
      this.gl = gl;

      this.program = this._createProgram(FULLSCREEN_VERT, INK_FRAG);
      this.vao = gl.createVertexArray();
      this.uniforms = this._getUniforms();

      this.noiseTex = this._createNoiseTexture();
      this.domFromTex = this._createEmptyTexture();
      this.domToTex = this._createEmptyTexture();

      // Ping-pong FBOs for freezing mid-transition state on rapid re-clicks
      this.fboPair = [this._createFbo(), this._createFbo()];
      this.fboIndex = 0;
      this.fboWidth = 0;
      this.fboHeight = 0;

      this.fromState = {
        tex: this.domFromTex,
        size: [1, 1],
        map: [1, 0, 0, 0],
      };
      this.toState = {
        tex: this.domToTex,
        size: [1, 1],
        map: [1, 0, 0, 0],
      };

      this.canvasScale = 1;
    }

    _compileShader(type, source) {
      const gl = this.gl;
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error(`Shader compile error: ${log}`);
      }
      return shader;
    }

    _createProgram(vertSrc, fragSrc) {
      const gl = this.gl;
      const vs = this._compileShader(gl.VERTEX_SHADER, vertSrc);
      const fs = this._compileShader(gl.FRAGMENT_SHADER, fragSrc);
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(prog);
        gl.deleteProgram(prog);
        throw new Error(`Program link error: ${log}`);
      }
      return prog;
    }

    _getUniforms() {
      const gl = this.gl;
      const names = [
        'uFrom', 'uTo', 'uNoise',
        'uFromSize', 'uToSize', 'uFromMap', 'uToMap',
        'uCanvasScale', 'uRes',
        'uCenter', 'uRadius', 'uCleanup', 'uTime', 'uRef', 'uSeed', 'uSeedRot',
        'uTendril', 'uNoiseScale', 'uSoftness', 'uDrift', 'uRimColor',
      ];
      const map = {};
      for (const name of names) {
        map[name] = gl.getUniformLocation(this.program, name);
      }
      return map;
    }

    _createNoiseTexture() {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        NOISE_SIZE,
        NOISE_SIZE,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        buildNoiseData()
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      gl.bindTexture(gl.TEXTURE_2D, null);
      return tex;
    }

    _createEmptyTexture() {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindTexture(gl.TEXTURE_2D, null);
      return tex;
    }

    _createFbo() {
      const gl = this.gl;
      const fbo = gl.createFramebuffer();
      const tex = this._createEmptyTexture();
      return { fbo, tex };
    }

    _ensureFboSize(width, height) {
      if (this.fboWidth === width && this.fboHeight === height) return;
      const gl = this.gl;
      for (const target of this.fboPair) {
        gl.bindTexture(gl.TEXTURE_2D, target.tex);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA8,
          width,
          height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          null
        );
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        gl.framebufferTexture2D(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          gl.TEXTURE_2D,
          target.tex,
          0
        );
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, null);
      this.fboWidth = width;
      this.fboHeight = height;
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const width = Math.round(vw * dpr);
      const height = Math.round(vh * dpr);
      if (this.canvas.width !== width || this.canvas.height !== height) {
        this.canvas.width = width;
        this.canvas.height = height;
      }
      this.canvasScale = width / vw;
      return { width, height, vw, vh };
    }

    uploadFrom(sourceCanvas) {
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.domFromTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        sourceCanvas
      );
      gl.bindTexture(gl.TEXTURE_2D, null);

      const scaleRatio = sourceCanvas.width / Math.max(1, this.canvas.width);
      this.fromState = {
        tex: this.domFromTex,
        size: [sourceCanvas.width, sourceCanvas.height],
        map: [scaleRatio, 0, 0, 0],
      };
    }

    uploadTo(sourceCanvas) {
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.domToTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        sourceCanvas
      );
      gl.bindTexture(gl.TEXTURE_2D, null);

      const scaleRatio = sourceCanvas.width / Math.max(1, this.canvas.width);
      this.toState = {
        tex: this.domToTex,
        size: [sourceCanvas.width, sourceCanvas.height],
        map: [scaleRatio, 0, 0, 0],
      };
    }

    /**
     * Renders the current in-flight frame into an offscreen FBO and promotes it
     * to `fromState`, allowing seamless mid-transition reversals on rapid clicks.
     */
    freeze(frameParams) {
      const gl = this.gl;
      const w = this.canvas.width;
      const h = this.canvas.height;
      this._ensureFboSize(w, h);

      // Pick the FBO not currently bound as fromState.tex
      const nextIdx = this.fromState.tex === this.fboPair[0].tex ? 1 : 0;
      const target = this.fboPair[nextIdx];
      this.fboIndex = nextIdx;

      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      this._drawPass(frameParams);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      this.fromState = {
        tex: target.tex,
        size: [w, h],
        map: [1, 0, 0, 1], // flipY = 1 because FBO stores bottom-up
      };
    }

    render(frameParams) {
      this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
      this._drawPass(frameParams);
    }

    _drawPass(p) {
      const gl = this.gl;
      const u = this.uniforms;

      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.fromState.tex);
      gl.uniform1i(u.uFrom, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.toState.tex);
      gl.uniform1i(u.uTo, 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.noiseTex);
      gl.uniform1i(u.uNoise, 2);

      gl.uniform2fv(u.uFromSize, this.fromState.size);
      gl.uniform2fv(u.uToSize, this.toState.size);
      gl.uniform4fv(u.uFromMap, this.fromState.map);
      gl.uniform4fv(u.uToMap, this.toState.map);

      gl.uniform1f(u.uCanvasScale, this.canvasScale);
      gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);

      gl.uniform2f(u.uCenter, p.cx, p.cy);
      gl.uniform1f(u.uRadius, p.radius);
      gl.uniform1f(u.uCleanup, p.cleanup);
      gl.uniform1f(u.uTime, p.time);
      gl.uniform1f(u.uRef, p.ref);
      gl.uniform2f(u.uSeed, p.seedX, p.seedY);
      gl.uniformMatrix2fv(u.uSeedRot, false, p.seedRot);

      gl.uniform1f(u.uTendril, INK_PARAMS.tendril);
      gl.uniform1f(u.uNoiseScale, INK_PARAMS.noiseScale);
      gl.uniform1f(u.uSoftness, INK_PARAMS.softness);
      gl.uniform1f(u.uDrift, INK_PARAMS.drift);
      gl.uniform3fv(u.uRimColor, p.rimColor);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }
  }

  // --- Viewport Snapshot Capture (SPA-aware for #landing-screen vs document) ---
  async function captureViewport(theme) {
    const html2canvas = await loadHtml2Canvas();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const landing = document.getElementById('landing-screen');
    const isLandingVisible = Boolean(landing && !landing.hidden);

    const target = isLandingVisible ? landing : document.documentElement;
    const scrollX = isLandingVisible ? landing.scrollLeft : window.scrollX;
    const scrollY = isLandingVisible ? landing.scrollTop : window.scrollY;

    return html2canvas(target, {
      backgroundColor: THEME_BG[theme] || THEME_BG.light,
      scale: dpr,
      x: scrollX,
      y: scrollY,
      width: vw,
      height: vh,
      windowWidth: vw,
      windowHeight: vh,
      scrollX: 0,
      scrollY: 0,
      useCORS: true,
      allowTaint: true,
      logging: false,
      ignoreElements: (el) => el.id === 'ink-canvas',
      onclone: (clonedDoc) => {
        const root = clonedDoc.documentElement;
        root.setAttribute('data-theme', theme);
        root.classList.add('ink-no-transition');

        const clonedCanvas = clonedDoc.getElementById('ink-canvas');
        if (clonedCanvas) clonedCanvas.style.display = 'none';

        if (isLandingVisible) {
          const clonedLanding = clonedDoc.getElementById('landing-screen');
          if (clonedLanding) {
            clonedLanding.scrollTop = scrollY;
            clonedLanding.scrollLeft = scrollX;
          }
        }
      },
    });
  }

  // --- Controller ---
  let renderer = null;
  let webglFailed = false;
  let rafId = null;
  let fadeTimeout = null;
  let isAnimating = false;
  let lastFrameParams = null;
  let transitionSeq = 0;

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function getCanvas() {
    return document.getElementById('ink-canvas');
  }

  function ensureRenderer() {
    if (webglFailed) return null;
    if (renderer) return renderer;
    const canvas = getCanvas();
    if (!canvas) return null;
    try {
      renderer = new InkRenderer(canvas);
      return renderer;
    } catch (_err) {
      webglFailed = true;
      return null;
    }
  }

  function runCssFallback(applyThemeFn) {
    const root = document.documentElement;
    root.classList.add('theme-fade');
    applyThemeFn();
    window.clearTimeout(fadeTimeout);
    fadeTimeout = window.setTimeout(() => {
      root.classList.remove('theme-fade');
    }, 480);
  }

  function stopAnimation(hideCanvas) {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    isAnimating = false;
    lastFrameParams = null;
    if (hideCanvas) {
      const canvas = getCanvas();
      if (canvas) {
        canvas.classList.remove('is-active');
        canvas.style.opacity = '';
      }
    }
  }

  function createSeedState() {
    const angle = Math.random() * Math.PI * 2;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return {
      seedX: (Math.random() - 0.5) * 40,
      seedY: (Math.random() - 0.5) * 40,
      seedRot: new Float32Array([c, s, -s, c]),
    };
  }

  async function transition({ fromTheme, toTheme, origin, applyTheme }) {
    if (typeof applyTheme !== 'function') return;

    // Respect reduced motion or missing WebGL2
    if (prefersReducedMotion()) {
      stopAnimation(true);
      applyTheme();
      return;
    }

    const r = ensureRenderer();
    const canvas = getCanvas();
    if (!r || !canvas) {
      stopAnimation(true);
      runCssFallback(applyTheme);
      return;
    }

    const seq = ++transitionSeq;
    const wasAnimating = isAnimating && lastFrameParams !== null;
    const frozenParams = wasAnimating ? { ...lastFrameParams } : null;

    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    try {
      const { vw, vh } = r.resize();

      // 1. Prepare "from" texture: freeze live mid-transition frame or capture current theme
      if (wasAnimating && frozenParams) {
        r.freeze(frozenParams);
      } else {
        const fromSnap = await captureViewport(fromTheme);
        if (seq !== transitionSeq) return;
        r.resize();
        r.uploadFrom(fromSnap);
      }

      // 2. Capture target theme in cloned DOM before swapping live theme
      const toSnap = await captureViewport(toTheme);
      if (seq !== transitionSeq) return;
      r.resize();
      r.uploadTo(toSnap);

      // 3. Reveal canvas with frame 0, then swap live DOM theme underneath
      const cx =
        origin && Number.isFinite(origin.x) ? origin.x : vw * 0.5;
      const cy =
        origin && Number.isFinite(origin.y) ? origin.y : vh * 0.5;
      const maxDist = Math.max(
        Math.hypot(cx, cy),
        Math.hypot(vw - cx, cy),
        Math.hypot(cx, vh - cy),
        Math.hypot(vw - cx, vh - cy)
      );
      const ref = Math.max(120, Math.hypot(vw, vh) * 0.5);
      const seed = createSeedState();
      const rimColor = RIM_COLOR[toTheme] || RIM_COLOR.dark;

      const buildFrame = (progress, elapsedSec) => {
        const radius = maxDist * (progress / SPREAD.growth);
        let cleanup = 0;
        if (progress > SPREAD.cleanupFrom) {
          const ct = Math.min(
            1,
            (progress - SPREAD.cleanupFrom) / (1 - SPREAD.cleanupFrom)
          );
          cleanup =
            Math.pow(ct, SPREAD.cleanupPow) * maxDist * SPREAD.cleanupReach +
            ct * 64;
        }
        return {
          cx,
          cy,
          radius,
          cleanup,
          time: elapsedSec * INK_PARAMS.timeScale,
          ref,
          seedX: seed.seedX,
          seedY: seed.seedY,
          seedRot: seed.seedRot,
          rimColor,
        };
      };

      const initialFrame = buildFrame(0, 0);
      lastFrameParams = initialFrame;
      r.render(initialFrame);

      canvas.style.opacity = '1';
      canvas.classList.add('is-active');

      // Apply live theme instantaneously behind the WebGL overlay
      document.documentElement.classList.add('ink-no-transition');
      applyTheme();
      requestAnimationFrame(() => {
        document.documentElement.classList.remove('ink-no-transition');
      });

      // 4. Animate ink bleed spread + quick opacity fade-out
      isAnimating = true;
      const startTime = performance.now();

      const tick = (now) => {
        if (seq !== transitionSeq) return;
        const elapsedMs = now - startTime;

        if (elapsedMs < DURATION_MS) {
          const linear = Math.min(1, elapsedMs / DURATION_MS);
          const eased = 1 - Math.pow(1 - linear, 3);
          const frame = buildFrame(eased, elapsedMs * 0.001);
          lastFrameParams = frame;
          r.render(frame);
          rafId = requestAnimationFrame(tick);
          return;
        }

        // Hold completed frame while fading canvas opacity to 0
        const fadeElapsed = elapsedMs - DURATION_MS;
        if (fadeElapsed < FADE_OUT_MS) {
          const frame = buildFrame(1, elapsedMs * 0.001);
          lastFrameParams = frame;
          r.render(frame);
          canvas.style.opacity = String(Math.max(0, 1 - fadeElapsed / FADE_OUT_MS));
          rafId = requestAnimationFrame(tick);
          return;
        }

        stopAnimation(true);
      };

      rafId = requestAnimationFrame(tick);
    } catch (_err) {
      if (seq !== transitionSeq) return;
      stopAnimation(true);
      runCssFallback(applyTheme);
    }
  }

  // Pre-warm html2canvas on idle so the first toggle feels instantaneous
  function prewarm() {
    if (prefersReducedMotion()) return;
    const warm = () => {
      loadHtml2Canvas().catch(() => {});
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(warm, { timeout: 3000 });
    } else {
      window.setTimeout(warm, 1500);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', prewarm, { once: true });
  } else {
    prewarm();
  }

  window.FindItInkTransition = { transition };
})();
