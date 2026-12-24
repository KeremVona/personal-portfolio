// Cuts the Experience section's clouds from the private hero paintings, and its stars from
// the committed night sky. Run `npm run art:experience` after `art:hero`.
//
// The hero's own cut-out has a stair-stepped rim that shows once the cloud stands on a
// plain sky, so the edge is recovered from the paintings: the day and night versions line
// up pixel for pixel, which gives six colour values to compare with the sky behind.
// See docs/superpowers/specs/2026-12-24-experience-clouds-design.md §7.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import {
  BILLOW_MID,
  billow,
  clamp,
  mix,
  planes,
  smooth,
} from './cloud-matte.mjs'

const SOURCES = ['reference/647386481.png', 'reference/hero-dark.png']
const HERO = 'src/assets/hero'
const OUT = 'src/assets/experience'

for (const file of SOURCES)
  if (!existsSync(file)) {
    console.error(`${file} not found`)
    process.exit(1)
  }
mkdirSync(OUT, { recursive: true })

// The hero cloud's box with some sky around it. Coordinates below are the box's own.
const box = JSON.parse(readFileSync(`${HERO}/cloud-box.json`, 'utf8'))
const M = 40
const W = box.width + 2 * M
const H = box.height + M
const { n, blur, distance, spread, keepConnected } = planes(W, H)
const X = (i) => (i % W) - M
const Y = (i) => Math.floor(i / W)
const plane = (fill) => {
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) out[i] = fill(i)
  return out
}
const inDisc = (x, y, [cx, cy, r]) => Math.hypot(x - cx, y - cy) < r
/** A height per column, from points joined by straight lines. */
const line = (points) => {
  const heights = Float32Array.from({ length: W }, (_, k) => {
    const x = k - M
    let j = 0
    while (j < points.length - 2 && x > points[j + 1][0]) j++
    const [[x0, y0], [x1, y1]] = [points[j], points[j + 1]]
    return mix(y0, y1, clamp((x - x0) / (x1 - x0)))
  })
  return (x) => heights[x + M]
}

// Six colour planes: day r, g, b, then night r, g, b.
const C = (
  await Promise.all(
    SOURCES.map((file) =>
      sharp(file)
        .removeAlpha()
        .extract({ left: box.left - M, top: box.top, width: W, height: H })
        .raw()
        .toBuffer(),
    ),
  )
).flatMap((rgb) => [0, 1, 2].map((c) => plane((i) => rgb[i * 3 + c])))
const light = (colours, i) => {
  let sum = 0
  for (let c = 0; c < 3; c++) sum += colours[c][i]
  return sum / 3
}
const gap = (a, b, i) => {
  let sum = 0
  for (let c = 0; c < 6; c++) sum += (a[c][i] - b[c][i]) ** 2
  return Math.sqrt(sum)
}

// 1. The cloud against the sky ------------------------------------------------------------
// How much cloud each pixel holds = how far its colour is from the sky's, compared with how
// far the cloud's own colour is. Done twice: the first round starts from the hero's rough
// cut-out, the second from the first one's result.
const rough = await sharp(`${HERO}/cloud.webp`)
  .ensureAlpha()
  .extend({
    left: M,
    right: M,
    bottom: M,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .extractChannel(3)
  .raw()
  .toBuffer()
// The sky's own gradient, from its left and right margins (the median skips floating seeds).
const gradient = C.map((channel) => {
  const side = (y, right) => {
    const values = []
    for (let r = Math.max(0, y - 6); r <= Math.min(H - 1, y + 6); r++)
      for (let k = 0; k < 10; k++)
        values.push(channel[r * W + (right ? W - 1 - k : k)])
    return values.sort((a, b) => a - b)[values.length >> 1]
  }
  const sides = Array.from({ length: H }, (_, y) => [
    side(y, false),
    side(y, true),
  ])
  return plane((i) => mix(...sides[Math.floor(i / W)], (i % W) / W))
})
const offGradient = C.map((channel, c) =>
  channel.map((v, i) => v - gradient[c][i]),
)
const SEED = 600 * W + 560 // well inside the cloud

const cutFromSky = (shape, first) => {
  const [far, near, reach, depth] = first ? [40, 16, 34, 8] : [9, 7, 8, 5]
  const outside = distance((i) => shape[i] > 0.12)
  const inside = distance((i) => shape[i] < 0.98)
  let isSky = plane((i) => +(outside[i] > far))
  let sky
  for (let pass = 0; pass < 2; pass++) {
    sky = spread(offGradient, isSky, [10, 24, 60, 140]).map((channel, c) =>
      channel.map((v, i) => v + gradient[c][i]),
    )
    isSky = plane((i) => +(outside[i] > near && gap(C, sky, i) < 16))
  }
  const own = spread(
    C,
    plane((i) => +(inside[i] > depth)),
    [6, 14, 30, 70],
  )
  const alpha = plane((i) =>
    outside[i] > reach
      ? 0
      : smooth(0.07, 0.8, gap(C, sky, i) / Math.max(40, gap(own, sky, i))),
  )
  // Well inside it is solid, whatever the colours say.
  const solid = blur(
    plane((i) => +(alpha[i] > 0.5 || inside[i] > 6)),
    6,
  )
  // Under the cloud's lowest point there is only the horizon's haze.
  for (let i = 0; i < n; i++)
    alpha[i] =
      Math.max(alpha[i], smooth(0.86, 0.99, solid[i])) * smooth(791, 783, Y(i))
  return { alpha: keepConnected(alpha, SEED, 0.06), sky, own, solid }
}
const { alpha, sky, own, solid } = cutFromSky(
  cutFromSky(
    plane((i) => rough[i] / 255),
    true,
  ).alpha,
  false,
)
/** A colour without the `behind` that shows through it. */
const unmix = (c, i, a, behind, front, from, to) => {
  const v = a > 0.02 ? (C[c][i] - (1 - a) * behind[c][i]) / a : front[c][i]
  return Math.min(255, Math.max(0, mix(front[c][i], v, smooth(from, to, a))))
}
const clean = C.map((_, c) =>
  plane((i) => unmix(c, i, alpha[i], sky, own, 0.15, 0.6)),
)

// 2. The plants ---------------------------------------------------------------------------
// Only the tall ones; the daisies stand on the cloud and stay.
const HEADS = [
  [208, 390, 34],
  [145, 447, 17],
  [828, 380, 34],
]
const FLOATING_SEED = [945, 442, 30]
const isPlantColour = (x, y, r, g, b) => {
  if (y > 505 || y < 330 || x < 128 || (x > 311 && x < 743)) return false
  if (x > 290 && x < 312 && (y < 462 || !(g > b + 40 && g > r))) return false
  if (x < 768 && x > 742) return g > b + 22 && g >= r - 2 // not the computer's vents
  return (
    (g > b + 14 && g >= r - 6) ||
    (r > b + 80 && y < 478) ||
    (x > 742 && r + g + b < 276) ||
    (x > 905 && x < 935 && r + g + b < 390)
  )
}
const STANDING = [
  [299, 491, 23],
  [231, 516, 24],
  [797, 507, 24],
]
const plant = plane((i) => {
  const [x, y] = [X(i), Y(i)]
  if (STANDING.some((disc) => inDisc(x, y, disc))) return 0
  if (x > 288 && x < 308 && y > 484) return 0
  if (inDisc(x, y, FLOATING_SEED)) return 1
  if (y < 460 && HEADS.some((disc) => inDisc(x, y, disc))) return 1
  return +isPlantColour(x, y, C[0][i], C[1][i], C[2][i])
})
const toPlant = distance((i) => plant[i] > 0)
const isPlant = (i) => toPlant[i] <= 3 && Y(i) < 508

// 3. The puffs in front of the computer ---------------------------------------------------
// The same idea as in 1, with the computer's colours behind instead of the sky.
const PUFFS = line([
  [288, 500],
  [313, 498],
  [337, 493],
  [357, 495],
  [377, 508],
  [403, 513],
  [417, 501],
  [433, 494],
  [457, 492],
  [477, 486],
  [503, 484],
  [537, 486],
  [570, 492],
  [597, 495],
  [610, 508],
  [623, 514],
  [647, 511],
  [667, 513],
  [684, 520],
  [694, 517],
  [704, 505],
  [717, 491],
  [739, 483],
  [757, 478],
  [775, 477],
])
const computerLeft = (y) =>
  y > 457 ? 312 : y > 436 ? 312 - (457 - y) * 0.95 : 291
const onComputer = (x, y) => x > computerLeft(y) && x < 774 && y < PUFFS(x) + 10
// The daisies whose heads stand in front of the computer, and the tall one that goes.
const DAISIES = [
  [299, 491, 22],
  [520, 487, 22],
  [649, 489, 23],
]
const inTallStem = (x) => x > 566 && x < 584
const puffy = (x, y, amount) => amount * (billow(x, y) - BILLOW_MID)

const plain = (i, x, y) =>
  !isPlant(i) &&
  !inTallStem(x) &&
  !DAISIES.some(([cx, cy, r]) => inDisc(x, y, [cx, cy, r + 2]))
const SPREAD = [5, 12, 26, 60]
const puffColour = spread(
  C,
  plane((i) => {
    const [x, y] = [X(i), Y(i)]
    if (x < 286 || x > 790) return +(!isPlant(i) && alpha[i] > 0.98 && y > 470)
    return +(y - PUFFS(x) > 7 && plain(i, x, y))
  }),
  SPREAD,
)
const computerColour = spread(
  C,
  plane((i) => {
    const [x, y] = [X(i), Y(i)]
    const d = y - PUFFS(x)
    return +(x > 316 && x < 760 && d < -9 && d > -60 && plain(i, x, y))
  }),
  SPREAD,
)
const front = plane((i) => {
  const [x, y] = [X(i), Y(i)]
  if (!onComputer(x, y)) return 1
  const d = y - PUFFS(x)
  // Too alike on the right to tell apart by colour: the edge is drawn there.
  const drawn = smooth(-3, 6, d + puffy(x, y, 10))
  if (x > 736) return drawn
  if (d < -9) return drawn * smooth(716, 736, x)
  let toPuff = 0
  let whole = 0
  for (let c = 0; c < 6; c++) {
    const span = puffColour[c][i] - computerColour[c][i]
    toPuff += (C[c][i] - computerColour[c][i]) * span
    whole += span ** 2
  }
  const above = x > 612 && x < 692 ? smooth(-1, 3, d) : smooth(-9, -3, d)
  const below = smooth(2, 9, d)
  const byColour = mix(
    smooth(0.12, 0.85, toPuff / Math.max(900, whole)) * above,
    1,
    below,
  )
  return mix(byColour, drawn, smooth(716, 736, x))
})
// The tall daisy's stem goes: its place takes the edge on either side of it.
for (let i = 0; i < n; i++) {
  const [x, y] = [X(i), Y(i)]
  if (x <= 564 || x >= 586 || y >= 512) continue
  front[i] = mix(
    front[i - 14 + ((564 - x) >> 1)],
    front[i + 14 + ((586 - x) >> 1)],
    (x - 564) / 22,
  )
}
// Petals over the computer: whatever is lighter than it, and the yellow hearts.
const petals = plane((i) => {
  const [x, y] = [X(i), Y(i)]
  const [r, g, b] = [C[0][i], C[1][i], C[2][i]]
  // The third daisy's stem, which crosses the edge.
  if (x > 622 && x < 654 && y > 500 && y < 534 && g >= r - 6 && g - b > 24)
    return smooth(24, 44, g - b)
  const daisy = DAISIES.find((disc) => inDisc(x, y, disc))
  if (!daisy) return 0
  const d = Math.hypot(x - daisy[0], y - daisy[1])
  if (d < (x < 330 ? 7 : 12)) return 1
  const rim = smooth(daisy[2], daisy[2] - 2, d)
  if (x < 330)
    return smooth(172, 200, Math.min(r, g, b)) * smooth(18, 8, r - b) * rim
  const [day, night] = [2, 5].map(
    (c) =>
      (C[c][i] - computerColour[c][i]) /
      ((c === 2 ? 215 : 200) - computerColour[c][i]),
  )
  return smooth(0.18, 0.75, (day + night) / 2) * rim
})

// 4. The two mounds beside the computer ----------------------------------------------------
// The painting hides their tops behind the plants and the computer, so these are drawn:
// a round top with a puffy edge. Where the line is high (380), the
// painting's own edge is left alone.
const MOUND = line([
  [104, 380],
  [112, 480],
  [128, 471],
  [150, 465],
  [180, 460],
  [212, 457],
  [245, 460],
  [272, 467],
  [294, 478],
  [308, 488],
  [320, 497],
  [330, 492],
  [345, 380],
  [758, 380],
  [764, 480],
  [800, 474],
  [828, 475],
  [856, 471],
  [884, 463],
  [914, 460],
  [934, 466],
  [946, 476],
  [953, 484],
  [958, 380],
  [1090, 380],
])
const mound = plane((i) =>
  smooth(-3, 8, Y(i) - MOUND(X(i)) + puffy(X(i), Y(i), 22)),
)
const painted = plane((i) => alpha[i] * front[i] * mound[i])
const seen = plane(
  (i) => +!(isPlant(i) || (toPlant[i] < 5 && painted[i] < 1 && Y(i) < 508)),
)
const solidColour = plane((i) => +(seen[i] && painted[i] > 0.95))
const FILL = [4, 9, 18, 40, 90]
const [hiddenEdge] = spread([painted], seen, FILL)
const hiddenColour = spread(clean, solidColour, FILL)
const bareAlpha = keepConnected(
  plane((i) => {
    if (seen[i]) return painted[i]
    if (X(i) > 954 && Y(i) < 482) return 0
    return front[i] * mound[i] * (MOUND(X(i)) > 452 ? 1 : hiddenEdge[i])
  }),
  SEED,
  0.06,
)
/** Filled-in colours are smooth, so give them a little of the cloud's own unevenness. */
const uneven = (v, x, y) => Math.min(255, v * (1 + puffy(x, y, 0.14)))
const bareColour = clean.map((channel, c) =>
  plane((i) => {
    const [x, y] = [X(i), Y(i)]
    if (onComputer(x, y) && x > 728)
      return mix(puffColour[c][i], channel[i], smooth(6, 14, y - PUFFS(x)))
    if (onComputer(x, y) && front[i] < 1)
      return unmix(c, i, front[i], computerColour, puffColour, 0.3, 0.8)
    // Along the rim the sky's colour is hard to take out completely and leaves a tint:
    // keep how light the pixel is, and take the colour from further inside.
    const day = c < 3 ? 0 : 3
    const set = (from) => [from[day], from[day + 1], from[day + 2]]
    const rim = 1 - smooth(0.9, 0.999, solid[i])
    const plainRim =
      own[c][i] * clamp(light(set(clean), i) / Math.max(1, light(set(own), i)))
    const v = y > 505 ? mix(channel[i], plainRim, rim) : channel[i]
    const hidden = !seen[i]
      ? 1
      : y < 512 && !petals[i]
        ? 1 - smooth(3, 11, toPlant[i])
        : 0
    return hidden ? mix(v, uneven(hiddenColour[c][i], x + 300, y), hidden) : v
  }),
)
for (const channel of bareColour)
  for (let i = 0; i < n; i++) {
    const [x, y] = [X(i), Y(i)]
    if (!inTallStem(x) || y < 470 || y > 516) continue
    const w = smooth(566, 570, x) * smooth(584, 580, x) * smooth(516, 511, y)
    channel[i] = mix(channel[i], channel[i + 20], w)
  }

// 5. The three clouds ---------------------------------------------------------------------
// bank: the daisies stay, the tall plants go.
const bank = {
  alpha: plane((i) => Math.max(bareAlpha[i], petals[i])),
  colour: bareColour.map((channel, c) =>
    plane((i) => mix(channel[i], C[c][i], petals[i])),
  ),
}
// flowers: the same with the tall plants back on top.
const plantEdge = blur(plant, 0.8)
const plantAlpha = plane((i) => {
  const [x, y] = [X(i), Y(i)]
  if (!isPlant(i) || (x > 900 && y > 410)) return 0 // the floating seed goes
  if (y < 452 && HEADS.some((disc) => inDisc(x, y, disc))) return alpha[i]
  return Math.min(
    onComputer(x, y) ? 1 : alpha[i],
    smooth(0.25, 0.7, plantEdge[i]),
  )
})
const flowers = {
  alpha: plane((i) => Math.max(bank.alpha[i], plantAlpha[i])),
  colour: bank.colour.map((channel, c) =>
    plane((i) => {
      const [x, y] = [X(i), Y(i)]
      const untouched =
        toPlant[i] < 12 &&
        !(x > 896 && y < 494) &&
        !onComputer(x, y) &&
        !petals[i] &&
        mound[i] > 0.9 &&
        alpha[i] > 0.95
      return plantAlpha[i] > 0 || untouched ? clean[c][i] : channel[i]
    }),
  ),
}
// puff: no flowers at all. It is shown small, where they would be miniatures.
// Each daisy's head (x, y) and the foot of its stem.
const STEMS = [
  [299, 491, 297, 545],
  [231, 516, 258, 560],
  [520, 487, 538, 535],
  [649, 489, 626, 534],
  [797, 507, 770, 568],
  [873, 563, 843, 582],
]
const daisy = plane((i) => {
  const [x, y] = [X(i), Y(i)]
  return +STEMS.some(([hx, hy, fx, fy]) => {
    const [dx, dy] = [fx - hx, fy - hy]
    const t = clamp(((x - hx) * dx + (y - hy) * dy) / (dx * dx + dy * dy))
    return (
      inDisc(x, y, [hx, hy, 27]) || inDisc(x, y, [hx + t * dx, hy + t * dy, 7])
    )
  })
})
const toDaisy = distance((i) => daisy[i] > 0)
const underDaisies = spread(
  bareColour,
  solidColour.map((v, i) => (daisy[i] ? 0 : v)),
  FILL,
)
const puff = {
  alpha: keepConnected(
    plane((i) => {
      const [x, y] = [X(i), Y(i)]
      return daisy[i] && x > 320 && x < 700 && y < 525
        ? smooth(-3, 6, y - PUFFS(x) + puffy(x, y, 14))
        : bareAlpha[i]
    }),
    SEED,
    0.06,
  ),
  colour: bareColour.map((channel, c) =>
    plane((i) =>
      mix(
        channel[i],
        uneven(underDaisies[c][i], X(i), Y(i) + 90),
        1 - smooth(0, 5, toDaisy[i]),
      ),
    ),
  ),
}

const SIDE = 16 // px kept beside the hero's box: the wisps reach a little past it
const BOTTOM = 800
const write = (cloud, name, top, night) => {
  const rgba = Buffer.alloc(n * 4)
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++)
      rgba[i * 4 + c] = Math.round(
        clamp(cloud.colour[c + (night ? 3 : 0)][i] / 255) * 255,
      )
    rgba[i * 4 + 3] = Math.round(cloud.alpha[i] * 255)
  }
  return sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
    .extract({
      left: M - SIDE,
      top,
      width: box.width + 2 * SIDE - 4,
      height: BOTTOM - top,
    })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile(`${OUT}/${name}${night ? '-night' : ''}.webp`)
}
await Promise.all(
  [false, true].flatMap((night) => [
    write(flowers, 'flowers', 340, night),
    write(bank, 'bank', 440, night),
    write(puff, 'puff', 440, night),
  ]),
)

// 6. The hero's own stars, without its sky: white, with their brightness as alpha ----------
const STARS = { left: 0, top: 0, width: 1500, height: 820 }
const night = sharp(`${HERO}/sky-night.webp`).extract(STARS).greyscale()
const sharpSky = await night.clone().raw().toBuffer()
const blurred = await night.clone().blur(9).raw().toBuffer()
const stars = Buffer.alloc(STARS.width * STARS.height * 4, 255)
for (let i = 0; i < STARS.width * STARS.height; i++) {
  const lift = sharpSky[i] - blurred[i]
  stars[i * 4 + 3] = lift < 14 ? 0 : Math.min(255, Math.round((lift - 8) * 1.7))
}
await sharp(stars, {
  raw: { width: STARS.width, height: STARS.height, channels: 4 },
})
  .webp({ quality: 40, alphaQuality: 60 })
  .toFile(`${OUT}/stars.webp`)

console.log(`Wrote the Experience clouds and stars in ${OUT}`)
