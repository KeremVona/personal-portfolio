import agritechField from '../assets/projects/agritech-field.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import agritechDiagnostics from '../assets/projects/agritech-diagnostics.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import agritechWater from '../assets/projects/agritech-water.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import leafScan from '../assets/projects/agritech-diagnosis-still.webp?w=380;760&format=webp&quality=85&as=metadata'
import diagnosisClip from '../assets/projects/agritech-diagnosis-clip.webp?url'
import diagnosisStill from '../assets/projects/agritech-diagnosis-still.webp?url'
import irrigationClip from '../assets/projects/agritech-irrigation-clip.webp?url'
import irrigationStill from '../assets/projects/agritech-irrigation-still.webp?url'
import progressionClip from '../assets/projects/agritech-progression-clip.webp?url'
import progressionStill from '../assets/projects/agritech-progression-still.webp?url'
import encircledMatch from '../assets/projects/encircled-match.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledMatchNight from '../assets/projects/encircled-match-night.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledWar from '../assets/projects/encircled-war.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledWarNight from '../assets/projects/encircled-war-night.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledLobbies from '../assets/projects/encircled-lobbies.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledLobbiesNight from '../assets/projects/encircled-lobbies-night.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledRoom from '../assets/projects/encircled-room.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledRoomNight from '../assets/projects/encircled-room-night.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledPlayer from '../assets/projects/encircled-player.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledPlayerNight from '../assets/projects/encircled-player-night.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledCup from '../assets/projects/encircled-cup.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledCupNight from '../assets/projects/encircled-cup-night.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledDesktop from '../assets/projects/encircled-desktop.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledDesktopNight from '../assets/projects/encircled-desktop-night.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledPhones from '../assets/projects/encircled-phones.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import encircledPhonesNight from '../assets/projects/encircled-phones-night.webp?w=480;960;1440&format=webp&quality=80&as=metadata'
import matchClip from '../assets/projects/encircled-match-clip.webp?url'
import matchStill from '../assets/projects/encircled-match-still.webp?url'
import lobbyClip from '../assets/projects/encircled-lobby-clip.webp?url'
import lobbyStill from '../assets/projects/encircled-lobby-still.webp?url'
import type { ProjectImage, ProjectItem } from './types'

type Meta = ImagetoolsMetadata | ImagetoolsMetadata[]

const bySize = (meta: Meta) =>
  (Array.isArray(meta) ? meta : [meta]).toSorted((a, b) => a.width - b.width)

const picture = (alt: string, day: Meta, night?: Meta): ProjectImage => ({
  variants: bySize(day),
  night: night && bySize(night),
  alt,
})

/** Lead project first. */
export const PROJECTS: ProjectItem[] = [
  {
    slug: 'encircled',
    name: 'Encircled',
    role: 'Solo project · Live, open beta',
    summary:
      'Ranked multiplayer for the strategy game Hearts of Iron IV. It reads the game’s own save files to decide who won, so nobody has to argue about it.',
    facts: [
      {
        lead: 'Rust parser',
        text: 'that turns a 50–60 MB save into a typed match report',
      },
      {
        lead: 'Live lobbies and chat',
        text: 'over Socket.IO, with saves parsed in a job queue',
      },
      {
        lead: 'Desktop app',
        text: '(Tauri) that uploads saves while you play',
      },
    ],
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
      'Express',
      'PostgreSQL',
      'Rust',
      'Tauri',
      'Socket.IO',
      'Prisma',
    ],
    liveUrl: 'https://encircledmp.com',
    // Taken from the site running with demo data (npm run art:projects).
    media: [
      picture(
        'A finished ranked match: the Allies won, with every player’s country and the change in rating',
        encircledMatch,
        encircledMatchNight,
      ),
      picture(
        'How the war went: the land each side held from 1936 to 1944, read from 19 saves',
        encircledWar,
        encircledWarNight,
      ),
      picture(
        'The lobby list, with the countries that are still free in each game',
        encircledLobbies,
        encircledLobbiesNight,
      ),
      picture(
        'A lobby room: who plays which country, and who is ready',
        encircledRoom,
        encircledRoomNight,
      ),
      picture(
        'A player’s page, with their rating match by match',
        encircledPlayer,
        encircledPlayerNight,
      ),
      picture('A tournament with its bracket', encircledCup, encircledCupNight),
      picture(
        'The desktop app while it records a match, and when the match is over',
        encircledDesktop,
        encircledDesktopNight,
      ),
      picture(
        'The lobby list, a lobby room and a match report on a phone',
        encircledPhones,
        encircledPhonesNight,
      ),
    ],
    front: {
      kind: 'flow',
      title: 'from save to result',
      steps: [
        { label: 'save', note: 'desktop app' },
        { label: 'API', note: 'Express' },
        { label: 'parser', note: 'Rust' },
        { label: 'result', note: 'rating' },
      ],
    },
    clips: [
      {
        src: matchClip,
        still: matchStill,
        width: 960,
        height: 600,
        alt: 'Scrolling a match report: picking the Soviet Union, everybody’s numbers, then the war by land, divisions and factories',
        caption: 'A match report, straight from the saves',
      },
      {
        src: lobbyClip,
        still: lobbyStill,
        width: 960,
        height: 600,
        alt: 'Taking the United States in a lobby and getting ready',
        caption: 'Taking a country in a lobby',
      },
    ],
  },
  {
    slug: 'agritech',
    name: 'AgriTech',
    role: 'Team of three · I built the front end and most of the ML',
    summary:
      'Maps a farm’s fields, spots leaf disease from one photo, and waters only when the soil asks.',
    facts: [
      {
        lead: 'The whole React front end:',
        text: 'field map, leaf scan, water dashboard',
      },
      {
        lead: 'Vision model',
        text: 'trained on 220K+ images, 33 classes, and it says no to photos it doesn’t know',
      },
      {
        lead: '60 FPS WebGL viewer',
        text: 'that shows a disease growing day by day',
      },
    ],
    description:
      'A graduation project by three software engineering students. I built the web app and most of the machine learning: the field map, the leaf scan and its model, the disease viewer and the water dashboard. The .NET API behind the fields, weather and irrigation is mostly a teammate’s work.',
    // The last three are the résumé's, word for word.
    highlights: [
      'Built the whole React and TypeScript front end: a satellite map where you draw and edit parcels, leaf diagnostics, the disease studio, and a water dashboard for every parcel.',
      'Architected a multi-task Vision Transformer pipeline (PyTorch Lightning, DINOv2) across 33 classes, implementing hierarchical masked cross-entropy and outlier-exposure loss with temperature scaling to calibrate confidence and reject out-of-distribution inputs.',
      'Engineered a data deduplication and streaming pipeline for 220K+ images using perceptual hashing (pHash) and DINOv2 cosine similarity to eliminate cross-split data leakage, packaging datasets into WebDataset tar shards to achieve 107 img/s training throughput.',
      'Developed a generative disease progression engine and 60 FPS WebGL viewer (React, TypeScript), combining Stable Diffusion Prompt-to-Prompt cross-attention control with custom two-phase GLSL fragment shaders to interpolate symptom severity in real time.',
    ],
    stack: [
      'React',
      'TypeScript',
      'WebGL',
      'PyTorch',
      '.NET',
      'DINOv2',
      'Stable Diffusion',
      'FastAPI',
      'PostGIS',
      'MQTT',
    ],
    repoUrl: 'https://github.com/KeremVona/AgriTech',
    liveUrl: 'https://sagrim.com',
    // The field map from the live site, the rest from the AgriTech README (npm run art:projects).
    media: [
      picture(
        'The field map: two demo parcels drawn on satellite imagery',
        agritechField,
      ),
      picture(
        'Leaf diagnostics result: late blight at 96% confidence, with treatments and risk factors',
        agritechDiagnostics,
      ),
      picture(
        'A parcel’s water dashboard: soil moisture chart, forecast, water budget gauge and valve control',
        agritechWater,
      ),
    ],
    front: {
      kind: 'image',
      title: 'leaf scan',
      image: picture(
        'A tomato leaf, diagnosed as late blight with 96% confidence',
        leafScan,
      ),
    },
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
