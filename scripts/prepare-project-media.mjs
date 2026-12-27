// Makes the projects' pictures and recordings from the private raw files: 16:10 WebP
// sources (vite-imagetools makes the sizes), and animated WebP clips plus a still of
// each clip's last frame (shown while paused).
//
// Usage: npm run art:projects [-- encircled|agritech]
//   Needs reference/projects/<name>/. AgriTech's files come from its README media
//   (field.png from the live site); Encircled's were taken from the site running
//   locally with demo data, each in its light and dark theme.
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const W = 1600
const H = 1000
const TO = 'src/assets/projects'
/** Encircled's page colours, a step darker, behind the app windows and phones. */
const BACKDROP = { light: '#e6e1d3', dark: '#26261f' }

const from = (project, file) => join('reference/projects', project, file)

async function save(image, name) {
  await image.webp({ quality: 90 }).toFile(join(TO, `${name}.webp`))
  console.log(`${name}.webp`)
}

/** Several tall shots side by side on a backdrop, with rounded corners. */
async function sideBySide(files, height, gap, theme) {
  const shots = await Promise.all(
    files.map(async (file) => {
      const { data, info } = await sharp(file)
        .resize({ height })
        .toBuffer({ resolveWithObject: true })
      const corners = Buffer.from(
        `<svg width="${info.width}" height="${height}"><rect width="100%" height="100%" rx="18"/></svg>`,
      )
      const input = await sharp(data)
        .composite([{ input: corners, blend: 'dest-in' }])
        .png()
        .toBuffer()
      return { input, width: info.width }
    }),
  )
  const total =
    shots.reduce((sum, shot) => sum + shot.width, 0) + gap * (shots.length - 1)
  let left = Math.round((W - total) / 2)
  const layers = shots.map(({ input, width }) => {
    const layer = { input, left, top: Math.round((H - height) / 2) }
    left += width + gap
    return layer
  })
  return sharp({
    create: { width: W, height: H, channels: 3, background: BACKDROP[theme] },
  }).composite(layers)
}

/** The clip as animated WebP, and its last frame. */
async function clip(project, name, file) {
  const source = from(project, file)
  const out = join(TO, `${project}-${name}`)
  if (file.endsWith('.webp')) copyFileSync(source, `${out}-clip.webp`)
  else
    await sharp(source, { animated: true })
      .webp({ quality: 75, effort: 6, loop: 0 })
      .toFile(`${out}-clip.webp`)
  const { pages = 1 } = await sharp(source).metadata()
  await sharp(source, { page: pages - 1 })
    .webp({ quality: 85 })
    .toFile(`${out}-still.webp`)
  console.log(`${project}-${name}-clip.webp + still`)
}

const PROJECTS = {
  async agritech() {
    for (const name of ['field', 'diagnostics', 'water'])
      await save(sharp(from('agritech', `${name}.png`)), `agritech-${name}`)
    for (const name of ['diagnosis', 'irrigation', 'progression'])
      await clip('agritech', name, `${name}.gif`)
  },
  async encircled() {
    for (const theme of ['light', 'dark']) {
      const raw = (name) => from('encircled', `${name}-${theme}.png`)
      const out = (name) =>
        `encircled-${name}${theme === 'dark' ? '-night' : ''}`
      for (const name of ['match', 'war', 'lobbies', 'room', 'player', 'cup'])
        await save(sharp(raw(name)), out(name))
      await save(
        await sideBySide(
          [raw('desk-recording'), raw('desk-close-winner')],
          880,
          70,
          theme,
        ),
        out('desktop'),
      )
      await save(
        await sideBySide(
          [raw('phone-lobbies'), raw('phone-room'), raw('phone-match')],
          900,
          50,
          theme,
        ),
        out('phones'),
      )
    }
    await clip('encircled', 'match', 'match-clip.webp')
    await clip('encircled', 'lobby', 'lobby-clip.webp')
  },
}

const only = process.argv[2]
if (only && !(only in PROJECTS)) {
  console.error(
    `Usage: npm run art:projects [-- ${Object.keys(PROJECTS).join('|')}]`,
  )
  process.exit(1)
}
await Promise.all(
  Object.entries(PROJECTS)
    .filter(([name]) => !only || name === only)
    .map(([, make]) => make()),
)
