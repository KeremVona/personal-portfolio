import bankNightMeta from '../../assets/experience/bank-night.webp?w=420;700;1075&format=webp&quality=78&as=metadata'
import bankMeta from '../../assets/experience/bank.webp?w=420;700;1075&format=webp&quality=78&as=metadata'
import flowersNightMeta from '../../assets/experience/flowers-night.webp?w=420;700;1075&format=webp&quality=78&as=metadata'
import flowersMeta from '../../assets/experience/flowers.webp?w=420;700;1075&format=webp&quality=78&as=metadata'
import puffNightMeta from '../../assets/experience/puff-night.webp?w=280;560&format=webp&quality=74&as=metadata'
import puffMeta from '../../assets/experience/puff.webp?w=280;560&format=webp&quality=74&as=metadata'
import { ThemedLayers } from '../../components/ThemedLayers'
import { useTheme } from '../../theme/useTheme'
import { largest, srcSet } from '../projects/art'

const byWidth = (meta: ImagetoolsMetadata | ImagetoolsMetadata[]) =>
  (Array.isArray(meta) ? meta : [meta]).toSorted((a, b) => a.width - b.width)

/**
 * Cut from the hero paintings by `npm run art:experience`: `flowers` keeps the dandelions,
 * `bank` is the same cloud without the tall plants, and `puff` has no flowers at all.
 */
const ART = {
  flowers: { day: byWidth(flowersMeta), night: byWidth(flowersNightMeta) },
  bank: { day: byWidth(bankMeta), night: byWidth(bankNightMeta) },
  puff: { day: byWidth(puffMeta), night: byWidth(puffNightMeta) },
}

interface CloudProps {
  art: keyof typeof ART
  /** Where it sits: a .cloud-* class from index.css, which also sets its width. */
  className: string
  sizes: string
}

/** One decorative cloud, in the current theme's light. */
export function Cloud({ art, className, sizes }: CloudProps) {
  const { theme } = useTheme()
  const { width, height } = largest(ART[art].day)

  return (
    <div
      aria-hidden="true"
      className={`cloud ${className}`}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <ThemedLayers theme={theme}>
        {(layer, { onLoad, onError, loading, className: fade }) => (
          <img
            src={largest(ART[art][layer]).src}
            srcSet={srcSet(ART[art][layer])}
            sizes={sizes}
            width={width}
            height={height}
            alt=""
            draggable={false}
            loading={loading ?? 'lazy'}
            decoding="async"
            onLoad={onLoad}
            onError={onError}
            className={`absolute inset-0 size-full max-w-none ${fade}`}
          />
        )}
      </ThemedLayers>
    </div>
  )
}
