import { ThemedLayers } from '../../components/ThemedLayers'
import type { ProjectImage } from '../../content/types'
import type { Theme } from '../../theme/themeLogic'
import { useTheme } from '../../theme/useTheme'
import { largest, srcSet, variantsFor } from './art'

interface ProjectPictureProps {
  image: ProjectImage
  sizes: string
}

/** A project's screenshot at full width, in its dark version at night if it has one. */
export function ProjectPicture({ image, sizes }: ProjectPictureProps) {
  const { theme } = useTheme()
  const { width, height } = largest(image.variants)

  const img = (layer: Theme) => {
    const variants = variantsFor(image, layer)
    return {
      src: largest(variants).src,
      srcSet: srcSet(variants),
      sizes,
      width,
      height,
      alt: image.alt,
      decoding: 'async',
    } as const
  }

  if (!image.night)
    return (
      <img {...img('day')} loading="lazy" className="block h-auto w-full" />
    )

  return (
    <div className="relative" style={{ aspectRatio: `${width} / ${height}` }}>
      <ThemedLayers theme={theme}>
        {(layer, { onLoad, onError, loading, className }) => (
          <img
            {...img(layer)}
            loading={loading ?? 'lazy'}
            onLoad={onLoad}
            onError={onError}
            className={`absolute inset-0 size-full ${className}`}
          />
        )}
      </ThemedLayers>
    </div>
  )
}
