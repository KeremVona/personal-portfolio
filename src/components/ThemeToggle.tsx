import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../theme/useTheme'

/** Day/night switch: a moon by day, a sun at night. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const night = theme === 'night'
  const Icon = night ? Sun : Moon
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={night ? 'Switch to day' : 'Switch to night'}
      className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-ink/20 bg-white/55 hover:bg-white night:border-night-line/50 night:bg-transparent night:hover:bg-cream/10"
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  )
}
