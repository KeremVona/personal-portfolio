import type { ProjectImage } from '../../content/types'
import type { Theme } from '../../theme/themeLogic'

export const srcSet = (variants: ImagetoolsMetadata[]) =>
  variants.map((v) => `${v.src} ${v.width}w`).join(', ')

/** The largest variant: its size gives an <img> its aspect ratio. */
export const largest = (variants: ImagetoolsMetadata[]) =>
  variants[variants.length - 1]

/** The picture for a theme; projects without a dark theme show the same one. */
export const variantsFor = (image: ProjectImage, theme: Theme) =>
  theme === 'night' && image.night ? image.night : image.variants
