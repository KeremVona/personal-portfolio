import agritechHero from '../assets/projects/agritech-hero.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import agritechDiagnostics from '../assets/projects/agritech-diagnostics.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import agritechWater from '../assets/projects/agritech-water.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import agritechMap from '../assets/projects/agritech-map.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import diagnosisClip from '../assets/projects/agritech-diagnosis-clip.webp?url'
import diagnosisStill from '../assets/projects/agritech-diagnosis-still.webp?url'
import irrigationClip from '../assets/projects/agritech-irrigation-clip.webp?url'
import irrigationStill from '../assets/projects/agritech-irrigation-still.webp?url'
import progressionClip from '../assets/projects/agritech-progression-clip.webp?url'
import progressionStill from '../assets/projects/agritech-progression-still.webp?url'
import encircledHero from '../assets/projects/encircled-hero.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledLobbies from '../assets/projects/encircled-lobbies.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledRoom from '../assets/projects/encircled-room.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledMatch from '../assets/projects/encircled-match.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledLeaderboard from '../assets/projects/encircled-leaderboard.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledTournament from '../assets/projects/encircled-tournament.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledDesktop from '../assets/projects/encircled-desktop.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledMobile from '../assets/projects/encircled-mobile.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledTourClip from '../assets/projects/encircled-tour-clip.webp?url'
import encircledTourStill from '../assets/projects/encircled-tour-still.webp?url'
import encircledMatchClip from '../assets/projects/encircled-match-clip.webp?url'
import encircledMatchStill from '../assets/projects/encircled-match-still.webp?url'
import encircledThemesClip from '../assets/projects/encircled-themes-clip.webp?url'
import encircledThemesStill from '../assets/projects/encircled-themes-still.webp?url'
import type { ProjectItem } from './types'

const variants = (meta: ImagetoolsMetadata | ImagetoolsMetadata[]) =>
  (Array.isArray(meta) ? meta : [meta]).toSorted((a, b) => a.width - b.width)

/** Lead project first. AgriTech's highlights are transcribed verbatim from the résumé. */
export const PROJECTS: ProjectItem[] = [
  {
    slug: 'encircled',
    name: 'HOI4 Multiplayer Platform',
    summary:
      'Ranked Hearts of Iron IV multiplayer: lobbies, match reports read from the saves, ratings and tournaments.',
    description:
      'A home for Hearts of Iron IV multiplayer. Hosts open lobbies, players claim a country and ready up, and a small desktop app uploads the game’s saves while they play. A Rust parser reads every save, the site decides who won from what actually happened in the game, and the result moves everyone’s rating. Tournaments run their brackets the same way.',
    // Rewritten for the rebuild (2026-12); the résumé still has the first version's wording.
    highlights: [
      'Built a full-stack platform in a pnpm and Cargo monorepo: a React 19 website, an Express 5 API with Socket.IO for live lobbies and chat, and a pg-boss worker, on PostgreSQL with Prisma.',
      'Wrote a Rust save parser that turns each save into a typed match report (countries, wars, casualties, divisions, navies, air forces and production). Its JSON Schema generates the shared Zod contracts, and CI fails if they drift.',
      'Scored matches from facts, not claims: victory rules decide the winner, and a role-weighted rating moves each player against what their country is expected to do. Raw saves are kept, so every result can be recomputed.',
      'Built a Tauri desktop companion that pairs with a code, watches the save folder and uploads the host’s saves, while the other players’ apps send save fingerprints so a match can be checked against more than one copy.',
    ],
    stack: [
      'React',
      'TypeScript',
      'Rust',
      'Tauri',
      'Express',
      'PostgreSQL',
      'Socket.IO',
      'Prisma',
    ],
    liveUrl: 'https://encircledmp.com',
    // Screenshots and recordings from the Encircled README (npm run art:encircled).
    media: [
      {
        kind: 'image',
        variants: variants(encircledHero),
        alt: 'The EncircledMP landing page: ranked Hearts of Iron IV multiplayer',
      },
      {
        kind: 'image',
        variants: variants(encircledLobbies),
        alt: 'The lobby browser, with open historical and ahistorical lobbies',
      },
      {
        kind: 'image',
        variants: variants(encircledRoom),
        alt: 'A lobby room with the roster, who is ready and the host’s settings',
      },
      {
        kind: 'image',
        variants: variants(encircledMatch),
        alt: 'A finished ranked match report: Axis victory, with the combat record',
      },
      {
        kind: 'image',
        variants: variants(encircledLeaderboard),
        alt: 'The leaderboard, ranked by rating',
      },
      {
        kind: 'image',
        variants: variants(encircledTournament),
        alt: 'A running tournament with its groups and bracket',
      },
      {
        kind: 'image',
        variants: variants(encircledDesktop),
        alt: 'The Encircled desktop app: its status screen and the pairing screen',
      },
      {
        kind: 'image',
        variants: variants(encircledMobile),
        alt: 'The landing page, a lobby room and a match report on a phone',
      },
    ],
    clips: [
      {
        src: encircledTourClip,
        still: encircledTourStill,
        width: 960,
        height: 600,
        alt: 'A tour of EncircledMP: the landing page, the leaderboard and a player profile',
        caption: 'A quick tour of the site',
      },
      {
        src: encircledMatchClip,
        still: encircledMatchStill,
        width: 960,
        height: 600,
        alt: 'Clicking through the tabs of a match report',
        caption: 'Match reports, straight from the save',
      },
      {
        src: encircledThemesClip,
        still: encircledThemesStill,
        width: 960,
        height: 600,
        alt: 'Switching between the light and dark theme',
        caption: 'Light and dark, on any screen',
      },
    ],
  },
  {
    slug: 'agritech',
    // Résumé reads "Agricultural Management and Platform"; Kerem confirms when rewriting copy.
    name: 'Agricultural Management Platform',
    summary:
      'A vision-transformer pipeline for crop disease detection, with a real-time WebGL viewer for disease progression.',
    description:
      'Detects crop diseases from leaf photos and shows how a disease would progress. A calibrated vision model recognises 33 classes and rejects photos it was not trained for, and a React and WebGL viewer blends between symptom stages in real time.',
    highlights: [
      'Architected a multi-task Vision Transformer pipeline (PyTorch Lightning, DINOv2) across 33 classes, implementing hierarchical masked cross-entropy and outlier-exposure loss with temperature scaling to calibrate confidence and reject out-of-distribution inputs.',
      'Engineered a data deduplication and streaming pipeline for 220K+ images using perceptual hashing (pHash) and DINOv2 cosine similarity to eliminate cross-split data leakage, packaging datasets into WebDataset tar shards to achieve 107 img/s training throughput.',
      'Developed a generative disease progression engine and 60 FPS WebGL viewer (React, TypeScript), combining Stable Diffusion Prompt-to-Prompt cross-attention control with custom two-phase GLSL fragment shaders to interpolate symptom severity in real time.',
    ],
    stack: [
      'PyTorch Lightning',
      'DINOv2',
      'Stable Diffusion',
      'React',
      'TypeScript',
      'WebGL',
      'GLSL',
    ],
    repoUrl: 'https://github.com/KeremVona/agritech',
    liveUrl: 'https://sagrim.com',
    // Screenshots and recordings from the AgriTech README (npm run art:agritech).
    media: [
      {
        kind: 'image',
        variants: variants(agritechHero),
        alt: 'The AgriTech landing page',
      },
      {
        kind: 'image',
        variants: variants(agritechDiagnostics),
        alt: 'Leaf diagnostics result: late blight at 96% confidence, with treatments and risk factors',
      },
      {
        kind: 'image',
        variants: variants(agritechWater),
        alt: 'A parcel’s water dashboard: soil moisture chart, forecast, water budget gauge and valve control',
      },
      {
        kind: 'image',
        variants: variants(agritechMap),
        alt: 'The field map with two demo parcels on satellite imagery',
      },
    ],
    clips: [
      {
        src: diagnosisClip,
        still: diagnosisStill,
        width: 760,
        height: 354,
        alt: 'A tomato leaf is scanned and diagnosed as late blight with 96% confidence',
        caption: 'Leaf diagnostics: one photo to a treatment plan',
      },
      {
        src: irrigationClip,
        still: irrigationStill,
        width: 760,
        height: 322,
        alt: 'Two days of soil moisture: it dries in the sun, stays flat at night, and the valve opens at the refill point',
        caption: 'Smart irrigation: water only when the soil asks',
      },
      {
        src: progressionClip,
        still: progressionStill,
        width: 440,
        height: 416,
        alt: 'A tomato leaf goes from healthy to severe early blight over 19 days',
        caption: 'Disease progression: watch a disease grow',
      },
    ],
  },
]
