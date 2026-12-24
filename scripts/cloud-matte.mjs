// Pixel helpers for cutting the painted cloud out of its sky (prepare-experience-art.mjs).
// A "plane" is a Float32Array with one value per pixel, row by row.

export const clamp = (v) => Math.min(1, Math.max(0, v))
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const mix = (a, b, t) => a * (1 - t) + b * t

export function planes(W, H) {
  const n = W * H

  /** About a Gaussian blur of `sigma` px: three box blurs, edges repeated. */
  const blur = (plane, sigma) => {
    const r = Math.max(1, Math.round(sigma * 0.95))
    const size = 2 * r + 1
    let from = Float32Array.from(plane)
    let to = new Float32Array(n)
    const pass = (lines, length, step, jump) => {
      for (let l = 0; l < lines; l++) {
        const first = l * jump
        const last = first + (length - 1) * step
        let sum = 0
        for (let k = -r; k <= r; k++)
          sum += from[Math.min(last, Math.max(first, first + k * step))]
        for (let k = 0, i = first; k < length; k++, i += step) {
          to[i] = sum / size
          const next = i + (r + 1) * step
          const old = i - r * step
          sum +=
            from[next < last ? next : last] - from[old > first ? old : first]
        }
      }
      ;[from, to] = [to, from]
    }
    for (let i = 0; i < 3; i++) {
      pass(H, W, 1, W)
      pass(W, H, W, 1)
    }
    return from
  }

  /** Distance in px to the nearest pixel where `test(i)` is true (chamfer transform). */
  const distance = (test) => {
    const d = new Float32Array(n)
    for (let i = 0; i < n; i++) d[i] = test(i) ? 0 : 1e6
    const sweep = (y0, y1, dir) => {
      for (let y = y0; y !== y1; y += dir)
        for (let k = 0; k < W; k++) {
          const x = dir > 0 ? k : W - 1 - k
          const i = y * W + x
          const before = x - dir >= 0 && x - dir < W
          const after = x + dir >= 0 && x + dir < W
          const row = y - dir >= 0 && y - dir < H
          let v = d[i]
          if (before) v = Math.min(v, d[i - dir] + 1)
          if (row) {
            v = Math.min(v, d[i - dir * W] + 1)
            if (before) v = Math.min(v, d[i - dir * W - dir] + Math.SQRT2)
            if (after) v = Math.min(v, d[i - dir * W + dir] + Math.SQRT2)
          }
          d[i] = v
        }
    }
    sweep(0, H, 1)
    sweep(H - 1, -1, -1)
    return d
  }

  /**
   * Spreads the values where `weight` is set over the whole picture: fine detail close
   * to them, melting into ever broader averages further away.
   */
  const spread = (channels, weight, sigmas) => {
    const steps = sigmas
      .toSorted((a, b) => b - a)
      .map((sigma) => ({ sigma, near: blur(weight, sigma) }))
    return channels.map((channel) => {
      const known = channel.map((v, i) => v * weight[i])
      let out = null
      for (const { sigma, near } of steps) {
        const sum = blur(known, sigma)
        out = sum.map((v, i) => {
          if (!out) return v / Math.max(1e-6, near[i])
          const t = smooth(0.03, 0.45, near[i])
          return t ? mix(out[i], v / near[i], t) : out[i]
        })
      }
      return out
    })
  }

  /** Clears everything not connected to the pixel `seed`. */
  const keepConnected = (plane, seed, threshold) => {
    const seen = new Uint8Array(n)
    const stack = [seed]
    while (stack.length) {
      const i = stack.pop()
      if (i < 0 || i >= n || seen[i] || plane[i] < threshold) continue
      seen[i] = 1
      if (i % W) stack.push(i - 1)
      if (i % W < W - 1) stack.push(i + 1)
      stack.push(i + W, i - W)
    }
    return plane.map((v, i) => (seen[i] ? v : 0))
  }

  return { n, blur, distance, spread, keepConnected }
}

// Billowy noise, about 0 to 1: round puffs with creases between them. Not random: the
// same picture every run.
const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const valueNoise = (x, y, s) => {
  const a = Math.floor(x)
  const b = Math.floor(y)
  const u = smooth(0, 1, x - a)
  return mix(
    mix(hash(a, b, s), hash(a + 1, b, s), u),
    mix(hash(a, b + 1, s), hash(a + 1, b + 1, s), u),
    smooth(0, 1, y - b),
  )
}
export const billow = (x, y) => {
  let v = 0
  let size = 0.5
  let f = 1 / 34
  for (let o = 0; o < 4; o++) {
    v += size * Math.abs(2 * valueNoise(x * f, y * f, o + 3) - 1)
    size *= 0.52
    f *= 2.1
  }
  return v
}
/** billow()'s middle, so edges built with it stay where they were drawn. */
export const BILLOW_MID = 0.32
