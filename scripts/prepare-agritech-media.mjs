// Copies the AgriTech README media into the site: the four screenshots as WebP
// sources (vite-imagetools makes the sizes), and the three GIFs as animated WebP
// clips plus a still of each clip's last frame (shown while paused).
//
// Usage: node scripts/prepare-agritech-media.mjs "<AgriTech repo>/docs/media/readme"
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const from = process.argv[2]
if (!from) {
  console.error('Pass the folder that holds the README media.')
  process.exit(1)
}
const to = 'src/assets/projects'
mkdirSync(to, { recursive: true })

const stills = {
  hero: 'hero.jpg',
  diagnostics: 'diagnostics.png',
  water: 'water.png',
  map: 'map.jpg',
}
for (const [name, file] of Object.entries(stills)) {
  await sharp(join(from, file))
    .webp({ quality: 90 })
    .toFile(join(to, `agritech-${name}.webp`))
  console.log(`agritech-${name}.webp`)
}

for (const name of ['diagnosis', 'irrigation', 'progression']) {
  const gif = join(from, `${name}.gif`)
  await sharp(gif, { animated: true })
    .webp({ quality: 75, effort: 6, loop: 0 })
    .toFile(join(to, `agritech-${name}-clip.webp`))
  const { pages = 1 } = await sharp(gif).metadata()
  await sharp(gif, { page: pages - 1 })
    .webp({ quality: 85 })
    .toFile(join(to, `agritech-${name}-still.webp`))
  console.log(`agritech-${name}-clip.webp + still`)
}
