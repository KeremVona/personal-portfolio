// Cuts the Experience section's clouds and stars from the committed hero layers, so it
// doesn't need the private reference art. Run `npm run art:experience` after `art:hero`.
// See docs/superpowers/specs/2026-12-24-experience-clouds-design.md.
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'

const HERO = 'src/assets/hero'
const OUT = 'src/assets/experience'
mkdirSync(OUT, { recursive: true })

const clamp = (v) => Math.min(1, Math.max(0, v))
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const load = async (file) => {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { data, W: info.width, H: info.height }
}
/** A 0..1 mask from an SVG shape, softened by `blur` px. */
const mask = async (W, H, shape, blur) => {
  const { data, info } = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%"/><g fill="#fff">${shape}</g></svg>`,
    ),
  )
    .blur(blur)
    .raw()
    .toBuffer({ resolveWithObject: true })
  return (x, y) => data[(y * W + x) * info.channels] / 255
}
const polygon = (points) =>
  `<polygon points="${points.map((p) => p.join()).join(' ')}"/>`

// Everything below is in the pixels of cloud.webp (1047 × 775).
// The computer's outline where it meets the puffs in front of it.
const COMPUTER = [
  [270, 0],
  [290, 300],
  [289, 450],
  [298, 478],
  [312, 494],
  [338, 500],
  [362, 508],
  [385, 520],
  [402, 524],
  [420, 518],
  [440, 508],
  [462, 498],
  [480, 493],
  [500, 495],
  [540, 499],
  [565, 503],
  [590, 500],
  [604, 516],
  [625, 531],
  [645, 529],
  [670, 532],
  [694, 538],
  [704, 512],
  [716, 497],
  [735, 487],
  [752, 478],
  [764, 474],
  [766, 300],
  [800, 0],
]
// The cloud's top once the tall plants are gone too (the middle has none).
const PLANTS = [
  [0, 0],
  [0, 470],
  [108, 492],
  [128, 484],
  [150, 476],
  [172, 480],
  [200, 487],
  [228, 489],
  [252, 491],
  [276, 489],
  [300, 487],
  [322, 490],
  [350, 495],
  [360, 0],
  [690, 0],
  [698, 536],
  [722, 520],
  [748, 508],
  [775, 502],
  [805, 504],
  [835, 506],
  [862, 502],
  [890, 498],
  [905, 486],
  [930, 484],
  [960, 500],
  [1047, 520],
  [1047, 0],
]
// Daisies whose heads stick up over a cut edge: centre x, y and radius.
const DAISIES = [
  [299, 491, 20],
  [520, 487, 22],
  [797, 507, 23],
]
// A thin horn at the cloud's left end that reads as a fin once it stands alone.
const HORN = [
  [0, 490],
  [74, 490],
  [66, 566],
  [44, 582],
  [0, 592],
]
// Painted over with the cloud beside or below them: stems whose heads went with the
// computer, and what the tall plants leave behind when they go.
const STEMS = [
  { x0: 566, x1: 584, y0: 485, y1: 515, dx: 22, dy: 0 },
  { x0: 626, x1: 654, y0: 500, y1: 545, dx: 34, dy: 8 },
]
const PLANT_BITS = [
  { x0: 148, x1: 170, y0: 466, y1: 494, dx: 18, dy: 2 },
  { x0: 240, x1: 284, y0: 460, y1: 498, dx: 6, dy: 34 },
  { x0: 896, x1: 946, y0: 470, y1: 522, dx: -10, dy: 36 },
]
// Every daisy, stem and all, painted over for the small clouds: at their size the flowers
// would be miniatures.
const ALL_DAISIES = [
  { x0: 200, x1: 268, y0: 482, y1: 566, dx: -64, dy: 34 },
  { x0: 268, x1: 330, y0: 460, y1: 556, dx: 56, dy: 44 },
  { x0: 488, x1: 550, y0: 455, y1: 542, dx: -58, dy: 36 },
  { x0: 762, x1: 830, y0: 476, y1: 572, dx: -72, dy: 48 },
  { x0: 836, x1: 902, y0: 536, y1: 592, dx: 24, dy: 58 },
]
const FLOWERS_TOP = 340
const BANK_TOP = 450

const day = await load(`${HERO}/cloud.webp`)
const { W, H } = day
const at = (x, y) => (y * W + x) * 4
const computer = await mask(W, H, polygon(COMPUTER), 1.6)
const plants = await mask(W, H, polygon(PLANTS), 2.2)
const horn = await mask(W, H, polygon(HORN), 5)
// Petals and leaves that lie over the computer, picked by colour in the day picture.
const petalAt = (x, y) => {
  if (x > 309 && x < 330 && y < 492) return false // the computer's pale corner
  const o = at(x, y)
  const [r, g, b] = [day.data[o], day.data[o + 1], day.data[o + 2]]
  const yellow = r > 140 && r > b + 75
  // Petals are neutral white; the sunlit cloud beside them is cream.
  const white =
    Math.min(r, g, b) > 180 && (x > 700 || r - b < (x > 400 ? 26 : 16))
  return (
    (white || yellow) &&
    DAISIES.some(([cx, cy, R]) => Math.hypot(x - cx, y - cy) < R)
  )
}
const leafAt = (x, y) => {
  const o = at(x, y)
  const [r, g, b] = [day.data[o], day.data[o + 1], day.data[o + 2]]
  return x > 744 && x < 768 && y > 395 && y < 485 && g > b + 22 && g >= r - 2
}

const softly = async (test) => {
  const hits = Buffer.alloc(W * H)
  for (let y = 400; y < 540; y++)
    for (let x = 0; x < W; x++) if (test(x, y)) hits[y * W + x] = 255
  const { data, info } = await sharp(hits, {
    raw: { width: W, height: H, channels: 1 },
  })
    .blur(0.7)
    .raw()
    .toBuffer({ resolveWithObject: true })
  return (x, y) => data[(y * W + x) * info.channels] / 255
}
const petals = await softly(petalAt)
const leaves = await softly(leafAt)

// The hero's cut-out has a stair-stepped, slightly blue rim. Blur its alpha and pull it
// inwards to get a soft edge; the thin plants above the cloud keep their own.
const EDGE = 24 // px of empty margin, so the blur fades at the picture's sides too
const rim = await sharp(day.data, { raw: { width: W, height: H, channels: 4 } })
  .extend({
    top: EDGE,
    bottom: EDGE,
    left: EDGE,
    right: EDGE,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .extractChannel(3)
  .blur(5)
  .raw()
  .toBuffer({ resolveWithObject: true })
const rimAt = (x, y) =>
  rim.data[((y + EDGE) * rim.info.width + x + EDGE) * rim.info.channels] / 255
const softRim = (x, y) => {
  const own = day.data[at(x, y) + 3] / 255
  const inside = rimAt(x, y) // 0.5 on the old edge, 1 well inside it
  const soft = Math.min(
    own,
    0.35 * smooth(0.5, 0.72, inside) + 0.65 * smooth(0.6, 0.97, inside),
  )
  const cloudy = Math.max(smooth(470, 505, y), smooth(945, 965, x))
  return (own * (1 - cloudy) + soft * cloudy) * (1 - horn(x, y))
}

for (const night of ['', '-night']) {
  const { data } = await load(`${HERO}/cloud${night}.webp`)
  const paintOver = (target, { x0, x1, y0, y1, dx, dy }, feather = 4) => {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const w =
          clamp(Math.min(x - x0, x1 - x) / feather) *
          clamp(Math.min(y - y0, y1 - y) / feather)
        for (let c = 0; c < 3; c++)
          target[at(x, y) + c] =
            target[at(x, y) + c] * (1 - w) + data[at(x + dx, y + dy) + c] * w
      }
  }
  for (const stem of STEMS) paintOver(data, stem)
  const flowers = Buffer.from(data)
  const bank = Buffer.from(data)
  for (const bit of PLANT_BITS) paintOver(bank, bit, 8)
  const puff = Buffer.from(bank)
  for (const daisy of ALL_DAISIES) paintOver(puff, daisy, 14)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const hole = computer(x, y)
      let a =
        softRim(x, y) * (1 - hole + hole * Math.max(petals(x, y), leaves(x, y)))
      // Faint leftovers of the computer's own soft edge.
      if (a < 0.28 && y < 490 && x > 288 && x < 772) a = 0
      flowers[at(x, y) + 3] = Math.round(a * 255)
      const cut = 1 - plants(x, y)
      bank[at(x, y) + 3] = Math.round(a * Math.max(cut, petals(x, y)) * 255)
      puff[at(x, y) + 3] = Math.round(softRim(x, y) * (1 - hole) * cut * 255)
    }
  const raw = { raw: { width: W, height: H, channels: 4 } }
  const write = (buffer, name, top) =>
    sharp(buffer, raw)
      .extract({ left: 0, top, width: W, height: H - top })
      .webp({ quality: 88, alphaQuality: 90 })
      .toFile(`${OUT}/${name}${night}.webp`)
  await write(flowers, 'flowers', FLOWERS_TOP)
  await write(bank, 'bank', BANK_TOP)
  await write(puff, 'puff', BANK_TOP)
}

// The hero's own stars, without its sky: white, with their brightness as alpha.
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
