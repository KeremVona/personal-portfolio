export type SectionId = 'about' | 'projects' | 'experience' | 'contact'

export interface SectionLink {
  id: SectionId
  label: string
}

export interface Profile {
  name: string
  role: string
  location: string
  school: string
  /** YYYY-MM */
  graduation: string
  availability: string
  email: string
  languages: string[]
}

export interface ExternalLink {
  label: string
  href: string
}

export type WorkMode = 'Onsite' | 'Hybrid' | 'Remote'

export interface ExperienceItem {
  company: string
  companyUrl?: string
  role: string
  /** YYYY-MM */
  start: string
  /** YYYY-MM, or null while the role is ongoing */
  end: string | null
  location: string
  workMode: WorkMode
  stack: string[]
  highlights: string[]
  /** Headline numbers, shown in the role's card. */
  stats?: { value: string; label: string }[]
}

/** A screenshot: 16:10, except in the small front window, which takes any shape. */
export interface ProjectImage {
  variants: ImagetoolsMetadata[]
  /** The same view in the project's dark theme, shown in night mode. */
  night?: ImagetoolsMetadata[]
  alt: string
}

/** What the smaller window in front shows. */
export type ProjectFront =
  | { kind: 'image'; title: string; image: ProjectImage }
  | { kind: 'flow'; title: string; steps: { label: string; note: string }[] }

/** A short looping screen recording, shown uncropped with a pause button. */
export interface ProjectClip {
  /** The animated image. */
  src: string
  /** Its last frame, shown while paused and with reduced motion. */
  still: string
  width: number
  height: number
  alt: string
  /** What the clip shows, in a few words. */
  caption: string
}

export interface ProjectItem {
  /** Also the window's title and the address of its panel ("#agritech"). */
  slug: string
  name: string
  /** Alone or in a team, Kerem's part, and its state. */
  role: string
  /** One or two sentences on the page. */
  summary: string
  /** Three things worth knowing without a click; `lead` is bold. */
  facts: { lead: string; text: string }[]
  /** The panel's longer paragraph. */
  description: string
  highlights: string[]
  /** Most telling first: the page shows the first five. */
  stack: string[]
  /** Set when the code is public. */
  repoUrl?: string
  liveUrl?: string
  /** The first one is the main window's picture. */
  media: ProjectImage[]
  front: ProjectFront
  /** Screen recordings, shown in the panel under the screenshots. */
  clips?: ProjectClip[]
}
