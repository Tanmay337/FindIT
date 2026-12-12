/**
 * FindIt — WebGL2 Ink-Bleed Theme Transition
 * Adapted from codemure-official/ink-bleed-theme-changer (vanilla ES6, zero build step)
 * Tuned to FindIt's Gothic Archive aesthetic (Warm Vellum <-> Nocturnal Obsidian).
 *
 * Uses a zero-capture WebGL2 alpha-blended ink shader (no html2canvas DOM cloning)
 * so transitions start on the very next frame with 0ms main-thread freeze.
 */
(function () {
  'use strict';

  const NOISE_SIZE = 256;
  const NOISE_CELLS = 32;

  const SPREAD_MS = 850;
  const DISSOLVE_MS = 580;
  const TOTAL_MS = SPREAD_MS + DISSOLVE_MS;

  const SPREAD = {
    growth: 0.98,
    cleanupFrom: 0.60,
    cleanupReach: 0.42,
    cleanupPow: 2,
  };

  const INK_PARAMS = {
    tendril: 1.12,
    noiseScale: 1.0,
    softness: 1.6,
    drift: 1.0,
    timeScale: 0.9,
  };

  // Gothic Archive palette:
  // -> dark: Nocturnal Obsidian ink (#11100f) with Oxblood Crimson & Burnished Gold wet rim
  // -> light: Warm Aged Vellum (#efe7d7) with deep Oxblood Crimson & Burnished Bronze frontier
  const INK_PALETTE = {
    dark: {
      base: [0.067, 0.063, 0.059],
      rimOuter: [0.64, 0.14, 0.20],
      rimInner: [0.83, 0.64, 0.35],
      maxAlpha: 0.98,
      grainStrength: 0.018,
    },
    light: {
      base: [0.925, 0.892, 0.828],
      rimOuter: [0.48, 0.09, 0.14],
      rimInner: [0.68, 0.42, 0.15],
      maxAlpha: 0.97,
      grainStrength: 0.022,
    },
  };

  const FULLSCREEN_VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const INK_FRAG = `#version 300 es
precision highp float;
precision highp int;

uniform float uCanvasScale;
uniform vec2 uRes;

uniform vec2 uCenter;
uniform float uRadius;
uniform float uCleanup;
uniform float uDissolve;
uniform float uMaxDist;
uniform float uTime;
uniform float uRef;
uniform vec2 uSeed;
uniform mat2 uSeedRot;

uniform float uTendril;
uniform float uNoiseScale;
uniform float uSoftness;
uniform float uDrift;
uniform float uMaxAlpha;
uniform float uGrainStrength;
uniform vec3 uBaseColor;
uniform vec3 uRimOuter;
uniform vec3 uRimInner;

out vec4 outColor;

const float A_LOBE = 0.22;
const float A_BLOB = 0.20;
const float A_SUM = A_LOBE + A_BLOB;
const float TENDRIL_REACH = 0.26;
const float FIBRE_PX = 2.0;
const float THIN_MAX_PX = 34.0;
const float SPECK_PX = 22.0;
const float HAZE_PX = 20.0;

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

void main() {
  vec2 devPx = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 css = devPx / uCanvasScale;
  vec2 rel = css - uCenter;
  float d = length(rel);

  // Fine multi-octave vellum / ink paper fibre grain (avoids coarse blotches)
  float fineGrain = gnoise2(css * 0.18 + uSeed * 2.7) * 0.6 + gnoise2(css * 0.55 + uSeed * 7.1) * 0.4;
  float paperGrain = fineGrain * uGrainStrength;
  vec3 texturedBase = clamp(uBaseColor + vec3(paperGrain, paperGrain * 0.85, paperGrain * 0.65), 0.0, 1.0);

  // Stage 2: Crisp organic radial soak/dissolve outward from the click origin
  if (uDissolve > 0.001) {
    float waveR = uDissolve * (uMaxDist * 1.22);
    float n = fbm3((rel / uRef) * 3.2 + uSeed * 1.3) * 120.0;
    float edge = smoothstep(waveR - 90.0, waveR + 45.0, d + n);
    float globalFade = pow(1.0 - uDissolve, 1.35);
    float a = clamp(edge * globalFade * uMaxAlpha, 0.0, 1.0);
    // Faint crimson-gold drying edge as the ink clears
    float dryRim = smoothstep(0.05, 0.5, edge) * (1.0 - smoothstep(0.5, 0.95, edge)) * globalFade;
    vec3 col = mix(texturedBase, uRimInner, dryRim * 0.52);
    outColor = vec4(col, a);
    return;
  }

  float R = uRadius;
  float cleanup = uCleanup;

  float inner = R * (1.0 - A_SUM) + cleanup - FIBRE_PX - THIN_MAX_PX - uSoftness * 2.0 - 42.0;
  float outer = R * (1.0 + A_SUM) * (1.0 + TENDRIL_REACH * uTendril) + cleanup + FIBRE_PX + SPECK_PX + uSoftness * 2.0;

  if (d < inner) {
    outColor = vec4(texturedBase, uMaxAlpha);
    return;
  }
  if (d > outer) {
    outColor = vec4(0.0);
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
  float width = clamp(R * 0.024, 1.8, 10.5) * (1.0 - along * along) * gate;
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

  float thinW = mix(4.0, THIN_MAX_PX, clamp(blob * 0.8 + 0.3, 0.0, 1.0));
  float density = mix(0.62, 1.0, smoothstep(0.0, thinW, -f));
  float cov = inked * density;

  float hazeW = mix(5.0, HAZE_PX, clamp(0.5 + 0.5 * blob, 0.0, 1.0));
  float haze = (1.0 - smoothstep(0.0, hazeW, f)) * smoothstep(-0.3, 0.6, 0.35 * fibre + w.x);
  cov = max(cov, haze * 0.32 * step(0.0, f));

  float ahead = clamp(f / SPECK_PX, 0.0, 1.0);
  if (f > 0.0 && ahead < 1.0) {
    float sn = gnoise2(css * 0.55 + uSeed * 7.0 + 41.0) * 0.5 + 0.5;
    float th = mix(0.78, 0.95, ahead);
    cov = max(cov, smoothstep(th, th + 0.04, sn) * 0.82 * (1.0 - ahead));
  }

  // Two-tone Gothic Archive wet-ink frontier:
  // Outer Oxblood Crimson edge + trailing Burnished Gold/Bronze bleed
  float outerRimX = (f + 4.5) / 8.5;
  float outerRim = exp(-outerRimX * outerRimX) * clamp(cov * 1.4, 0.0, 1.0);
  float innerRimX = (f + 22.0) / 18.0;
  float innerRim = exp(-innerRimX * innerRimX) * inked;

  vec3 col = mix(texturedBase, uRimInner, innerRim * 0.52);
  col = mix(col, uRimOuter, outerRim * 0.85);

  outColor = vec4(col, clamp(cov * uMaxAlpha, 0.0, 1.0));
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

  // --- Lightweight WebGL2 Ink Renderer ---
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
        'uNoise',
        'uCanvasScale', 'uRes',
        'uCenter', 'uRadius', 'uCleanup', 'uDissolve', 'uMaxDist',
        'uTime', 'uRef', 'uSeed', 'uSeedRot',
        'uTendril', 'uNoiseScale', 'uSoftness', 'uDrift',
        'uMaxAlpha', 'uGrainStrength', 'uBaseColor', 'uRimOuter', 'uRimInner',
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

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const width = Math.round(vw * dpr);
      const height = Math.round(vh * dpr);
      if (this.canvas.width !== width || this.canvas.height !== height) {
        this.canvas.width = width;
        this.canvas.height = height;
      }
      this.canvasScale = width / vw;
      return { vw, vh };
    }

    clear() {
      const gl = this.gl;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }

    render(p) {
      const gl = this.gl;
      const u = this.uniforms;

      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.noiseTex);
      gl.uniform1i(u.uNoise, 0);

      gl.uniform1f(u.uCanvasScale, this.canvasScale);
      gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);

      gl.uniform2f(u.uCenter, p.cx, p.cy);
      gl.uniform1f(u.uRadius, p.radius);
      gl.uniform1f(u.uCleanup, p.cleanup);
      gl.uniform1f(u.uDissolve, p.dissolve);
      gl.uniform1f(u.uMaxDist, p.maxDist);
      gl.uniform1f(u.uTime, p.time);
      gl.uniform1f(u.uRef, p.ref);
      gl.uniform2f(u.uSeed, p.seedX, p.seedY);
      gl.uniformMatrix2fv(u.uSeedRot, false, p.seedRot);

      gl.uniform1f(u.uTendril, INK_PARAMS.tendril);
      gl.uniform1f(u.uNoiseScale, INK_PARAMS.noiseScale);
      gl.uniform1f(u.uSoftness, INK_PARAMS.softness);
      gl.uniform1f(u.uDrift, INK_PARAMS.drift);
      gl.uniform1f(u.uMaxAlpha, p.maxAlpha);
      gl.uniform1f(u.uGrainStrength, p.grainStrength);
      gl.uniform3fv(u.uBaseColor, p.baseColor);
      gl.uniform3fv(u.uRimOuter, p.rimOuter);
      gl.uniform3fv(u.uRimInner, p.rimInner);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }
  }

  // --- Controller ---
  let renderer = null;
  let webglFailed = false;
  let rafId = null;
  let fadeTimeout = null;
  let safetyTimeout = null;
  let pendingApply = null;
  let pendingTheme = null;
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

  function getPendingTheme() {
    return pendingTheme;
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

  function clearPendingTheme() {
    pendingApply = null;
    pendingTheme = null;
  }

  function flushPendingTheme() {
    if (typeof pendingApply === 'function') {
      const fn = pendingApply;
      clearPendingTheme();
      document.documentElement.classList.add('ink-no-transition');
      fn();
      requestAnimationFrame(() => {
        document.documentElement.classList.remove('ink-no-transition');
      });
    }
  }

  function stopAnimation(hideCanvas) {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.clearTimeout(safetyTimeout);
    safetyTimeout = null;
    document.documentElement.classList.remove('ink-no-transition');

    if (hideCanvas) {
      const canvas = getCanvas();
      if (canvas) {
        canvas.classList.remove('is-active');
        canvas.style.opacity = '';
      }
      if (renderer) {
        try {
          renderer.clear();
        } catch (_err) {
          // Ignore WebGL context loss
        }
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

  function transition({ toTheme, origin, applyTheme }) {
    if (typeof applyTheme !== 'function') return;

    const liveDomTheme = document.documentElement.getAttribute('data-theme');

    // If a rapid second click reverses mid-spread back to the live DOM theme,
    // cancel the pending swap cleanly instead of snapping the DOM underneath.
    if (pendingApply && toTheme === liveDomTheme) {
      const seq = ++transitionSeq;
      clearPendingTheme();
      applyTheme();
      stopAnimation(false);

      const canvas = getCanvas();
      if (canvas && canvas.classList.contains('is-active')) {
        const fadeStart = performance.now();
        const REVERSE_FADE_MS = 240;
        const fadeTick = (now) => {
          if (seq !== transitionSeq) return;
          const t = Math.min(1, (now - fadeStart) / REVERSE_FADE_MS);
          canvas.style.opacity = String(1 - t);
          if (t < 1) {
            rafId = requestAnimationFrame(fadeTick);
          } else {
            stopAnimation(true);
          }
        };
        rafId = requestAnimationFrame(fadeTick);
      } else {
        stopAnimation(true);
      }
      return;
    }

    flushPendingTheme();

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
    stopAnimation(false);

    try {
      const { vw, vh } = r.resize();
      const cx = origin && Number.isFinite(origin.x) ? origin.x : vw * 0.5;
      const cy = origin && Number.isFinite(origin.y) ? origin.y : vh * 0.5;
      const maxDist = Math.max(
        Math.hypot(cx, cy),
        Math.hypot(vw - cx, cy),
        Math.hypot(cx, vh - cy),
        Math.hypot(vw - cx, vh - cy)
      );
      const ref = Math.max(120, Math.hypot(vw, vh) * 0.5);
      const seed = createSeedState();
      const palette = INK_PALETTE[toTheme] || INK_PALETTE.dark;

      pendingApply = applyTheme;
      pendingTheme = toTheme;

      const buildFrame = (progress, elapsedSec, dissolve) => {
        const radius = maxDist * (progress / SPREAD.growth);
        let cleanup = 0;
        if (progress > SPREAD.cleanupFrom) {
          const ct = Math.min(
            1,
            (progress - SPREAD.cleanupFrom) / (1 - SPREAD.cleanupFrom)
          );
          cleanup =
            Math.pow(ct, SPREAD.cleanupPow) * maxDist * SPREAD.cleanupReach +
            ct * 72;
        }
        return {
          cx,
          cy,
          radius,
          cleanup,
          dissolve,
          maxDist,
          time: elapsedSec * INK_PARAMS.timeScale,
          ref,
          seedX: seed.seedX,
          seedY: seed.seedY,
          seedRot: seed.seedRot,
          maxAlpha: palette.maxAlpha,
          grainStrength: palette.grainStrength,
          baseColor: palette.base,
          rimOuter: palette.rimOuter,
          rimInner: palette.rimInner,
        };
      };

      canvas.style.pointerEvents = 'none';
      canvas.style.opacity = '1';
      canvas.classList.add('is-active');
      r.render(buildFrame(0.01, 0, 0));

      const startTime = performance.now();

      // Hard safety net: guarantees canvas hides and theme applies even if tab is backgrounded
      safetyTimeout = window.setTimeout(() => {
        if (seq !== transitionSeq) return;
        flushPendingTheme();
        stopAnimation(true);
      }, TOTAL_MS + 400);

      const tick = (now) => {
        if (seq !== transitionSeq) return;
        try {
          const elapsedMs = now - startTime;

          if (elapsedMs < SPREAD_MS) {
            const linear = Math.min(1, elapsedMs / SPREAD_MS);
            const eased = 1 - Math.pow(1 - linear, 1.45);
            r.render(buildFrame(eased, elapsedMs * 0.001, 0));
            rafId = requestAnimationFrame(tick);
            return;
          }

          // Ink has filled the viewport: swap live DOM theme invisibly underneath
          flushPendingTheme();

          const dissolveElapsed = elapsedMs - SPREAD_MS;
          if (dissolveElapsed < DISSOLVE_MS) {
            const dt = Math.min(1, dissolveElapsed / DISSOLVE_MS);
            const easedDissolve = 1 - Math.pow(1 - dt, 1.8);
            r.render(buildFrame(1, elapsedMs * 0.001, easedDissolve));
            rafId = requestAnimationFrame(tick);
            return;
          }

          stopAnimation(true);
        } catch (_err) {
          flushPendingTheme();
          stopAnimation(true);
        }
      };

      rafId = requestAnimationFrame(tick);
    } catch (_err) {
      flushPendingTheme();
      stopAnimation(true);
      runCssFallback(applyTheme);
    }
  }

  window.FindItInkTransition = { transition, getPendingTheme };
})();
