/** Fine filaments of a dandelion seed's parachute, as angles from straight up. */
const FILAMENTS = [-78, -58, -38, -19, 0, 19, 38, 58, 78]
const RADIUS = 10

/**
 * A dandelion seed: a fan of fine filaments over a thin stem and a small gold seed.
 * The filaments take the current colour, so they follow the rail's tone.
 */
export function Seed({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="-12 -13 24 30"
      aria-hidden="true"
      className={className}
      fill="none"
      strokeLinecap="round"
    >
      {FILAMENTS.map((deg) => {
        const a = (deg * Math.PI) / 180
        const x = Math.sin(a) * RADIUS
        const y = -1 - Math.cos(a) * RADIUS
        return (
          <g key={deg}>
            <path
              d={`M0 -1 Q${x * 0.45} ${y * 0.6} ${x} ${y}`}
              stroke="currentColor"
              strokeWidth="0.7"
              opacity="0.85"
            />
            <circle cx={x} cy={y} r="0.9" fill="currentColor" opacity="0.7" />
          </g>
        )
      })}
      <path d="M0 -1 V9" stroke="currentColor" strokeWidth="0.8" />
      <ellipse cx="0" cy="12" rx="1.7" ry="3.3" fill="var(--color-dandelion)" />
    </svg>
  )
}
