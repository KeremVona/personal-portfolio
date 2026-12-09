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
import type { ProjectItem } from './types'

const variants = (meta: ImagetoolsMetadata | ImagetoolsMetadata[]) =>
  (Array.isArray(meta) ? meta : [meta]).toSorted((a, b) => a.width - b.width)

/** Lead project first. Highlights transcribed verbatim from the résumé. */
export const PROJECTS: ProjectItem[] = [
  {
    slug: 'encircled',
    name: 'HOI4 Multiplayer Platform',
    summary:
      'Ranked matches, save-file parsing and anti-cheat for Hearts of Iron IV.',
    description:
      'A full-stack platform for Hearts of Iron IV multiplayer. Players host and browse lobbies, a desktop app uploads save files during each match, and the site verifies the result, updates rankings and builds a post-game summary.',
    highlights: [
      'Developed a full-stack multiplayer platform for the game Hearts of Iron IV. The platform enables users to earn rankings, gain insights about a match using the system’s game save file reader and browse user hosted lobbies.',
      'The website connects to the desktop app to periodically upload save files to parse the game info to determine if the game is over when conditions are met. The anti-cheat system checks to see if there are inconsistencies to determine cheats.',
      'After each verified match, the users get rankings and a post-game summary section to view statistics such as in-game casualties, equipment loss and much more.',
    ],
    // Not listed on the résumé; Kerem supplies it later.
    stack: ['React', 'TypeScript', 'Express', 'Rust', 'PostgreSQL', 'SocketIO'],
    media: [],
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
