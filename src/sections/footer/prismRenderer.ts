/**
 * Draws the footer computer prism with WebGL1 in a single full-quad fragment pass:
 * subtle CRT hover sheen + outer casing rim catchlight, soft white incident light
 * shaft, strike-pulsed impact flare + drifting bokeh discs, internal CRT chromatic
 * caustics/bevel arcs/scanlines, Snell-deflected spectral_zucconi6 iridescent
 * rainbow fan (with phosphor afterglow), and illuminated drifting dust motes.
 * Tuned separately for Night (screen) and Day (airy sunlit alpha).
 * See docs/superpowers/specs/2026-12-10-footer-prism-design.md.
 */
import {
  CASING,
  CRT,
  PRISM_LOOK,
  type ArtMapping,
  type Point,
  type PrismOptics,
} from './prismLogic'

export interface PrismFrame {
  cssWidth: number
  cssHeight: number
  mapping: ArtMapping
  optics: PrismOptics
  pointer: Point
  beamActive: number
  glowActive: number
  strikePulse: number
  hover: number
  time: number
  night: boolean
}

export interface PrismRenderer {
  resize(cssWidth: number, cssHeight: number, dpr: number): void
  clear(): void
  draw(frame: PrismFrame): void
  destroy(): void
}

const f = (n: number) => (Number.isInteger(n) ? `${n}.0` : `${n}`)

export const VERTEX = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
  v_uv = a_pos * 0.5 + 0.5;
}`

// Geometry and Option B (Warm CRT Prism) look constants come straight from prismLogic.ts
// so shader and pure TypeScript math stay in lockstep.
export const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 v_uv;

uniform vec4 u_artMap;    // originX, originY, scaleX * cssWidth, scaleY * cssHeight
uniform vec4 u_entryExit; // entry.x, entry.y, exit.x, exit.y
uniform vec4 u_dirs;      // dirIn.x, dirIn.y, dirOut.x, dirOut.y
uniform vec4 u_state;     // pointer.x, pointer.y, beamActive, glowActive
uniform vec4 u_env;       // hover, strikePulse, time, night (1.0 night, 0.0 day)

const vec2 CASING_C = vec2(${f(CASING.cx)}, ${f(CASING.cy)});
const vec2 CASING_H = vec2(${f(CASING.hx)}, ${f(CASING.hy)});
const float CASING_R = ${f(CASING.r)};
const vec2 CRT_C = vec2(${f(CRT.cx)}, ${f(CRT.cy)});
const vec2 CRT_H = vec2(${f(CRT.hx)}, ${f(CRT.hy)});
const float CRT_R = ${f(CRT.r)};

const float BEAM_CORE = ${f(PRISM_LOOK.beamCore)};
const float BEAM_HALO = ${f(PRISM_LOOK.beamHalo)};
const float BEAM_INT = ${f(PRISM_LOOK.beamIntensity)};
const float FLARE_SZ = ${f(PRISM_LOOK.flareSize)};
const float BOKEH_STR = ${f(PRISM_LOOK.bokehStrength)};
const float CRT_CAUSTIC = ${f(PRISM_LOOK.crtCaustic)};
const float CRT_BLOOM = ${f(PRISM_LOOK.crtBloom)};
const float FAN_BASE_W = ${f(PRISM_LOOK.fanBaseW)};
const float FAN_SPREAD = ${f(PRISM_LOOK.fanSpread)};
const float FAN_DECAY = ${f(PRISM_LOOK.fanDecay)};
const float FAN_INT = ${f(PRISM_LOOK.fanIntensity)};
const float IRID_STR = ${f(PRISM_LOOK.iridStrength)};
const float DAY_ALPHA = ${f(PRISM_LOOK.dayAlpha)};

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - (b - vec2(r));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// Alan Zucconi's 6-bump spectral curve for continuous optical dispersion.
vec3 bump3y(vec3 x, vec3 yoffset) {
  vec3 y = 1.0 - x * x;
  return clamp(y - yoffset, 0.0, 1.0);
}
vec3 spectral_zucconi6(float x) {
  const vec3 c1 = vec3(3.54585104, 2.93225262, 2.41593945);
  const vec3 x1 = vec3(0.69549072, 0.49228336, 0.27699880);
  const vec3 y1 = vec3(0.02312639, 0.15225084, 0.52607955);
  const vec3 c2 = vec3(3.90307140, 3.21182957, 3.96587128);
  const vec3 x2 = vec3(0.11748627, 0.86755042, 0.66077860);
  const vec3 y2 = vec3(0.84897130, 0.88445281, 0.73949448);
  return bump3y(c1 * (x - x1), y1) + bump3y(c2 * (x - x2), y2);
}

float segProj(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

// Drifting, gently twinkling dust/seed motes; caller masks strictly to active light.
float moteLayer(vec2 p, float cellSize, float t, vec2 driftVel) {
  vec2 q = p + driftVel * t;
  vec2 id = floor(q / cellSize);
  vec2 local = q - id * cellSize;
  vec2 rnd = hash22(id);
  if (rnd.x < 0.35) return 0.0;
  vec2 jitter = (0.18 + 0.64 * rnd) * cellSize;
  jitter += vec2(
    sin(t * (0.55 + rnd.y * 0.6) + rnd.x * 19.0),
    cos(t * (0.48 + rnd.x * 0.5) + rnd.y * 23.0)
  ) * (cellSize * 0.11);
  float d = length(local - jitter);
  float rad = 1.3 + rnd.y * 2.1;
  float sparkle = 0.5 + 0.5 * sin(t * (1.4 + rnd.x * 2.2) + rnd.y * 31.0);
  float core = 1.0 - smoothstep(rad * 0.2, rad + 2.4, d);
  float soft = exp(-d / (rad * 2.6)) * 0.38;
  return (core + soft) * (0.45 + 0.55 * sparkle);
}

void main() {
  vec2 p = vec2(
    u_artMap.x + v_uv.x * u_artMap.z,
    u_artMap.y + (1.0 - v_uv.y) * u_artMap.w
  );

  vec2 entry = u_entryExit.xy;
  vec2 exitPt = u_entryExit.zw;
  vec2 dirIn = u_dirs.xy;
  vec2 dirOut = u_dirs.zw;
  vec2 pointer = u_state.xy;
  float beamAct = u_state.z;
  float glowAct = u_state.w;
  float hover = u_env.x;
  float pulse = u_env.y;
  float time = u_env.z;
  float night = u_env.w;

  float dCasing = sdRoundedBox(p - CASING_C, CASING_H, CASING_R);
  float dCrt = sdRoundedBox(p - CRT_C, CRT_H, CRT_R);
  float outsideCasing = smoothstep(-3.0, 6.0, dCasing);
  float insideCrt = 1.0 - smoothstep(-6.0, 4.0, dCrt);

  vec3 totalLight = vec3(0.0);

  // 1. Subtle CRT glass sheen and casing rim catchlight when hovering near the computer.
  if (hover > 0.001) {
    vec2 relP = (pointer - CRT_C) / CRT_H;
    vec2 rel = (p - CRT_C) / CRT_H;
    float diag = dot(rel - relP * 0.28, normalize(vec2(0.75, 0.66)));
    vec3 hintCol = mix(
      vec3(0.95, 0.98, 1.0),
      spectral_zucconi6(clamp(0.5 + diag * 0.55, 0.0, 1.0)),
      0.42
    );
    float hoverFade = hover * (1.0 - max(beamAct, glowAct) * 0.7);
    if (insideCrt > 0.001) {
      float sheen = exp(-diag * diag * 10.0) * 0.28 + exp(-diag * diag * 42.0) * 0.22;
      float crtRim = smoothstep(-18.0, -1.0, dCrt) * insideCrt;
      totalLight += hintCol * (sheen + crtRim * 0.3) * hoverFade;
    }
    float outerRim = exp(-max(dCasing, 0.0) / 26.0) * smoothstep(-10.0, 2.0, dCasing);
    vec2 toPtr = pointer - CASING_C;
    vec2 ptrDir = toPtr / max(length(toPtr), 1.0);
    vec2 edgeDir = (p - CASING_C) / max(length(p - CASING_C), 1.0);
    float sideBias = 0.45 + 0.55 * clamp(dot(edgeDir, ptrDir), 0.0, 1.0);
    float rimWl = clamp(0.5 + 0.45 * dot(edgeDir, vec2(-ptrDir.y, ptrDir.x)), 0.0, 1.0);
    vec3 rimCol = mix(vec3(0.95, 0.98, 1.0), spectral_zucconi6(rimWl), 0.55);
    totalLight += rimCol * outerRim * sideBias * 0.28 * hoverFade;
  }

  if (beamAct > 0.001 || glowAct > 0.001) {
    // 2. Soft atmospheric white incident beam stopping cleanly at the casing edge.
    vec2 backDir = -dirIn;
    vec2 perpIn = vec2(-dirIn.y, dirIn.x);
    float tIn = dot(p - entry, backDir);
    float dIn = abs(dot(p - entry, perpIn));
    float inMask = smoothstep(-8.0, 10.0, tIn) * outsideCasing;
    float longFade = exp(-max(tIn, 0.0) / 1450.0);
    float core = exp(-dIn * dIn / (BEAM_CORE * BEAM_CORE * 2.0));
    float mid = exp(-dIn / (BEAM_CORE * 3.8)) * 0.42;
    float halo = exp(-dIn / BEAM_HALO) * 0.22 * exp(-max(tIn, 0.0) / 560.0);
    float beamVal =
      (core + mid + halo) * inMask * longFade * BEAM_INT * beamAct * (1.0 + pulse * 0.25);
    vec3 beamCol = mix(vec3(0.96, 0.98, 1.0), vec3(1.0, 0.99, 0.96), 0.35);

    // 3. Impact lens flare, anamorphic streak (surging on initial strike) and drifting bokeh.
    vec2 toEntry = p - entry;
    float rEntry = length(toEntry);
    float flareScale = FLARE_SZ * (1.0 + pulse * 0.32);
    float flareCoreR = 20.0 * flareScale;
    float flareCore = exp(-(rEntry * rEntry) / (flareCoreR * flareCoreR)) * (1.15 + pulse * 0.55);
    float flareHalo = exp(-rEntry / (88.0 * flareScale)) * (0.42 + pulse * 0.22);
    float streakAlong = abs(dot(toEntry, perpIn));
    float streakAcross = abs(dot(toEntry, dirIn));
    float streak =
      exp(-streakAlong / (125.0 * flareScale)) *
      exp(-streakAcross / (5.5 * flareScale)) *
      (0.55 + pulse * 0.65);
    float flareVal = (flareCore + flareHalo + streak) * beamAct * mix(0.85, 1.0, night);
    vec3 flareCol = vec3(1.0, 0.98, 0.95);

    vec3 bokehCol = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float drift = sin(time * (0.45 + fi * 0.12) + fi * 2.1) * 14.0;
      float driftP = cos(time * (0.38 + fi * 0.15) + fi * 1.7) * 10.0;
      float side = i < 2 ? -1.0 : 1.0;
      float distAlong = (75.0 + fi * 95.0) * side + drift;
      vec2 axis = i < 2 ? dirIn : dirOut;
      vec2 perpA = vec2(-axis.y, axis.x);
      vec2 bPos = (i < 2 ? entry : exitPt) + axis * distAlong + perpA * driftP;
      float br = length(p - bPos);
      float rad = (14.0 + fi * 9.0) * FLARE_SZ;
      float disc =
        (1.0 - smoothstep(rad - 8.0, rad + 6.0, br)) *
        (0.45 + 0.55 * smoothstep(rad * 0.2, rad * 0.92, br));
      vec3 tint = spectral_zucconi6(fract(0.18 + fi * 0.24 + time * 0.02));
      float bAct = i < 2 ? beamAct : glowAct;
      float bAmt = disc * 0.14 * BOKEH_STR * bAct * mix(0.45, 1.0, night);
      bokehCol += mix(vec3(1.0), tint, 0.72) * bAmt;
    }

    // 4. Internal CRT refraction, sharp bevel chromatic arcs, scanline grain and screen bloom.
    vec3 crtCol = vec3(0.0);
    if (insideCrt > 0.001 && glowAct > 0.001) {
      float hSeg = segProj(p, entry, exitPt);
      vec2 segVec = exitPt - entry;
      float segLen = max(length(segVec), 0.001);
      vec2 segDir = segVec / segLen;
      vec2 segPerp = vec2(-segDir.y, segDir.x);
      float signedOff = dot(p - mix(entry, exitPt, hSeg), segPerp);
      float fanIntW = 14.0 + hSeg * 48.0;
      float uOff = signedOff / fanIntW;
      float wlIn = clamp(uOff * 0.5 + 0.5, 0.0, 1.0);
      float beamInEnv = exp(-(uOff * uOff) * 1.8);
      vec3 inSpec = mix(vec3(1.0), spectral_zucconi6(wlIn), smoothstep(0.05, 0.85, hSeg));

      float rimBand = smoothstep(-22.0, -1.0, dCrt);
      float nearEnds =
        exp(-length(p - entry) / 135.0) + exp(-length(p - exitPt) / 145.0);
      float rimGlint = rimBand * nearEnds * 0.85;
      float rimPhase = 0.5 + 0.5 * sin(dot(p - CRT_C, vec2(0.015, 0.02)) + time * 0.5);
      vec3 rimSpec = spectral_zucconi6(clamp(0.15 + 0.7 * rimPhase, 0.0, 1.0));
      float crtCenterGlow = exp(-length((p - CRT_C) / CRT_H) * 1.15) * CRT_BLOOM;

      // Sharp optical bevel refraction arcs hugging the curved CRT glass rim.
      float rimD = (dCrt + 6.5) / 5.5;
      float sharpRim = exp(-(rimD * rimD));
      float entryArc = sharpRim * exp(-length(p - entry) / 120.0);
      float exitArc = sharpRim * exp(-length(p - exitPt) / 135.0);
      float exitTang = clamp(0.5 + dot(p - exitPt, vec2(-dirOut.y, dirOut.x)) / 150.0, 0.0, 1.0);
      vec3 entryCol = mix(vec3(1.0, 0.99, 0.96), spectral_zucconi6(0.25 + 0.4 * rimPhase), 0.4);
      vec3 exitCol = spectral_zucconi6(exitTang);
      vec3 bevelCaustic =
        entryCol * entryArc * (0.95 + pulse * 0.75) + exitCol * exitArc * 1.05;

      float scan = 0.92 + 0.08 * sin(p.y * 0.95);
      crtCol =
        ((inSpec * beamInEnv * 0.48 * CRT_CAUSTIC +
          rimSpec * rimGlint * 0.72 * CRT_CAUSTIC +
          mix(vec3(0.85, 0.93, 1.0), inSpec, 0.5) * crtCenterGlow * 0.45) *
          scan +
          bevelCaustic) *
        insideCrt *
        glowAct;
    }

    // 5. Refracted iridescent rainbow fan emerging from exitPt along dirOut.
    vec2 perpOut = vec2(-dirOut.y, dirOut.x);
    float along = dot(p - exitPt, dirOut);
    float across = dot(p - exitPt, perpOut);
    float outMask = smoothstep(-10.0, 16.0, along) * outsideCasing;
    float halfW = FAN_BASE_W + max(along, 0.0) * FAN_SPREAD;
    float v = across / max(halfW, 1.0);
    float wl = clamp(v * 0.5 + 0.5, 0.0, 1.0);

    float wave1 = sin(along * 0.0085 - time * 1.35 + v * 3.2);
    float wave2 = cos(along * 0.014 - time * 0.85 - v * 4.6);
    float irid = 0.5 + 0.5 * (0.6 * wave1 + 0.4 * wave2);
    float wlShift = clamp(wl + (irid - 0.5) * 0.075 * IRID_STR, 0.0, 1.0);
    vec3 spec = spectral_zucconi6(wlShift);

    float throat = exp(-max(along, 0.0) / 140.0);
    spec = mix(spec, vec3(1.0, 0.99, 0.96), throat * (0.42 + pulse * 0.2));
    spec *= 1.0 + (irid - 0.45) * 0.34 * IRID_STR;

    float envCore = exp(-pow(max(abs(v), 0.0001), 2.35) * 1.45);
    float envGlow = exp(-abs(v) * 1.55) * 0.32 * mix(0.45, 1.0, night);
    float distFade = exp(-max(along, 0.0) / FAN_DECAY);
    // Keep contact copy in the upper sky legible even when aiming upward from the grass.
    float topSafe = mix(0.55, 1.0, smoothstep(140.0, 440.0, p.y));
    // Soften Day rainbow slightly where it crosses the shadowed lower hilltop grass.
    float grassSoft = night < 0.5
      ? mix(1.0, 0.58, smoothstep(1120.0, 1440.0, p.y))
      : 1.0;

    float fanEnergy =
      (envCore + envGlow) * distFade * outMask * FAN_INT * topSafe * grassSoft * glowAct;
    vec3 fanCol = spec * fanEnergy;

    // 6. Illuminated drifting air motes, strictly masked to the active light cone.
    vec3 moteCol = vec3(0.0);
    float beamMoteMask = exp(-dIn / (BEAM_HALO * 1.25)) * inMask * longFade * beamAct;
    float fanMoteMask = exp(-abs(v) * 1.15) * distFade * outMask * topSafe * glowAct;
    float localLight = beamMoteMask + fanMoteMask;
    if (localLight > 0.01) {
      float m1 = moteLayer(p, 74.0, time, vec2(-9.5, -5.5));
      float m2 = moteLayer(p + vec2(37.0, 19.0), 118.0, time, vec2(6.5, -8.0));
      float motes = m1 * 0.72 + m2 * 0.58;
      vec3 moteTint = mix(
        vec3(1.0, 0.99, 0.95),
        mix(spec, vec3(1.0), 0.35),
        clamp(fanMoteMask / max(localLight, 0.001), 0.0, 1.0)
      );
      moteCol = moteTint * motes * localLight * mix(0.48, 0.78, night);
    }

    totalLight += beamCol * beamVal + flareCol * flareVal + bokehCol + crtCol + fanCol + moteCol;
  }

  float peak = max(totalLight.r, max(totalLight.g, totalLight.b));
  if (peak <= 0.0005) {
    gl_FragColor = vec4(0.0);
    return;
  }

  if (night > 0.5) {
    // Night uses CSS mix-blend-mode: screen; output valid premultiplied luminous RGB.
    vec3 mapped = 1.0 - exp(-totalLight * 1.35);
    float aNight = clamp(max(mapped.r, max(mapped.g, mapped.b)), 0.0, 1.0);
    gl_FragColor = vec4(mapped, aNight);
  } else {
    // Day uses normal alpha compositing: keep pure unpremultiplied hue separate from
    // opacity with a gentle sunlit lift so edges feather brightly with zero dark fringe.
    vec3 pure = totalLight / max(peak, 0.0001);
    float hotWhite = smoothstep(0.95, 2.4, peak);
    vec3 dayColor = mix(pure, vec3(1.0), clamp(hotWhite * 0.72 + 0.14, 0.0, 0.92));
    float luma = dot(dayColor, vec3(0.299, 0.587, 0.114));
    dayColor = clamp(mix(vec3(luma), dayColor, 1.18), 0.0, 1.0);
    float aDay = clamp(
      (1.0 - exp(-peak * 1.05)) * mix(DAY_ALPHA, 0.96, hotWhite),
      0.0,
      0.96
    );
    gl_FragColor = vec4(dayColor * aDay, aDay);
  }
}`

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

export function createPrismRenderer(
  canvas: HTMLCanvasElement,
  onLost: () => void,
): PrismRenderer | null {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
  })
  if (!gl) return null

  const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX)
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT)
  const program = gl.createProgram()
  if (!vert || !frag || !program) {
    if (vert) gl.deleteShader(vert)
    if (frag) gl.deleteShader(frag)
    if (program) gl.deleteProgram(program)
    return null
  }
  gl.attachShader(program, vert)
  gl.attachShader(program, frag)
  gl.bindAttribLocation(program, 0, 'a_pos')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteShader(vert)
    gl.deleteShader(frag)
    gl.deleteProgram(program)
    return null
  }

  const buffer = gl.createBuffer()
  if (!buffer) {
    gl.deleteShader(vert)
    gl.deleteShader(frag)
    gl.deleteProgram(program)
    return null
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  )
  gl.useProgram(program)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.clearColor(0, 0, 0, 0)

  const uArtMap = gl.getUniformLocation(program, 'u_artMap')
  const uEntryExit = gl.getUniformLocation(program, 'u_entryExit')
  const uDirs = gl.getUniformLocation(program, 'u_dirs')
  const uState = gl.getUniformLocation(program, 'u_state')
  const uEnv = gl.getUniformLocation(program, 'u_env')

  const lost = (event: Event) => {
    event.preventDefault()
    onLost()
  }
  canvas.addEventListener('webglcontextlost', lost)

  return {
    resize(cssWidth, cssHeight, dpr) {
      const width = Math.max(1, Math.round(cssWidth * dpr))
      const height = Math.max(1, Math.round(cssHeight * dpr))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
      }
    },
    clear() {
      if (gl.isContextLost()) return
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
    draw(frame) {
      if (gl.isContextLost()) return
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (
        frame.beamActive <= 0.001 &&
        frame.glowActive <= 0.001 &&
        frame.hover <= 0.001
      ) {
        return
      }
      gl.uniform4f(
        uArtMap,
        frame.mapping.originX,
        frame.mapping.originY,
        frame.mapping.scaleX * frame.cssWidth,
        frame.mapping.scaleY * frame.cssHeight,
      )
      gl.uniform4f(
        uEntryExit,
        frame.optics.entry.x,
        frame.optics.entry.y,
        frame.optics.exit.x,
        frame.optics.exit.y,
      )
      gl.uniform4f(
        uDirs,
        frame.optics.dirIn.x,
        frame.optics.dirIn.y,
        frame.optics.dirOut.x,
        frame.optics.dirOut.y,
      )
      gl.uniform4f(
        uState,
        frame.pointer.x,
        frame.pointer.y,
        frame.beamActive,
        frame.glowActive,
      )
      gl.uniform4f(
        uEnv,
        frame.hover,
        frame.strikePulse,
        frame.time,
        frame.night ? 1 : 0,
      )
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', lost)
      gl.deleteBuffer(buffer)
      gl.deleteShader(vert)
      gl.deleteShader(frag)
      gl.deleteProgram(program)
    },
  }
}
