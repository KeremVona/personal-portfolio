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
      className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-ink/20 bg-white/55 backdrop-blur-sm transition-colors duration-150 hover:bg-white focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream night:border-night-line/50 night:bg-night-window/45 night:hover:bg-cream/12"
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  )
}
