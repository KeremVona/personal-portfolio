// Copies a project's README media into the site: screenshots as 16:10 WebP
// sources (vite-imagetools makes the sizes), and GIFs as animated WebP clips plus
// a still of each clip's last frame (shown while paused).
//
// Usage: node scripts/prepare-project-media.mjs <agritech|encircled> "<repo>/<readme media folder>"
//   AgriTech:  <AgriTech repo>/docs/media/readme
//   Encircled: <Encircled repo>/docs/readme
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const W = 1600
const H = 1000

/**
 * Per project: screenshots (`fit: 'top'` crops a tall shot to 16:10 from the top,
 * `fit: 'pad'` centres a see-through one on a backdrop) and clips.
 */
const PROJECTS = {
  agritech: {
    stills: {
      hero: 'hero.jpg',
      diagnostics: 'diagnostics.png',
      water: 'water.png',
      map: 'map.jpg',
    },
    clips: {
      diagnosis: 'diagnosis.gif',
      irrigation: 'irrigation.gif',
      progression: 'progression.gif',
    },
  },
  encircled: {
    // The page colour of the light theme, behind the window corners.
    page: '#faf8f2',
    backdrop: '#ebe7db',
    stills: {
      hero: 'hero-light.webp',
      lobbies: 'lobbies-light.webp',
      room: { file: 'room-light.webp', fit: 'top' },
      match: { file: 'match-light.webp', fit: 'top' },
      leaderboard: { file: 'leaderboard-light.webp', fit: 'top' },
      tournament: { file: 'tournament-light.webp', fit: 'top' },
      desktop: { file: 'desktop-app.webp', fit: 'pad' },
      mobile: { file: 'mobile-light.webp', fit: 'pad' },
    },
    clips: {
      tour: 'tour-light.gif',
      match: 'match-light.gif',
      themes: 'themes.gif',
    },
  },
}

const [name, from] = process.argv.slice(2)
const project = PROJECTS[name]
if (!project || !from) {
  console.error(
    `Usage: prepare-project-media.mjs <${Object.keys(PROJECTS).join('|')}> <media folder>`,
  )
  process.exit(1)
}
const to = 'src/assets/projects'
mkdirSync(to, { recursive: true })

for (const [still, entry] of Object.entries(project.stills)) {
  const { file, fit } = typeof entry === 'string' ? { file: entry } : entry
  let image = sharp(join(from, file))
  if (fit === 'top') {
    image = image.resize(W, H, { fit: 'cover', position: 'top' })
  } else if (fit === 'pad') {
    // Fit inside a 16:10 frame with a margin, on the backdrop.
    const inner = await image
      .resize(Math.round(W * 0.88), Math.round(H * 0.88), { fit: 'inside' })
      .toBuffer()
    image = sharp({
      create: {
        width: W,
        height: H,
        channels: 4,
        background: project.backdrop,
      },
    }).composite([{ input: inner, gravity: 'center' }])
  }
  if (project.page) image = image.flatten({ background: project.page })
  await image.webp({ quality: 90 }).toFile(join(to, `${name}-${still}.webp`))
  console.log(`${name}-${still}.webp`)
}

for (const [clip, file] of Object.entries(project.clips)) {
  const gif = join(from, file)
  await sharp(gif, { animated: true })
    .webp({ quality: 75, effort: 6, loop: 0 })
    .toFile(join(to, `${name}-${clip}-clip.webp`))
  const { pages = 1 } = await sharp(gif).metadata()
  await sharp(gif, { page: pages - 1 })
    .webp({ quality: 85 })
    .toFile(join(to, `${name}-${clip}-still.webp`))
  console.log(`${name}-${clip}-clip.webp + still`)
}
