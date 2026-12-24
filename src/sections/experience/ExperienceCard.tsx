import { ChevronDown } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { TAG_LABEL } from '../../components/labelStyle'
import type { ExperienceItem } from '../../content/types'
import { splitHighlights } from './experienceLogic'

/**
 * One role: a computer-cream card that rests on a cloud. Its dates, place and headline
 * numbers sit in the sky beside it (Experience.tsx).
 */
export function ExperienceCard({ item }: { item: ExperienceItem }) {
  const { shown, hidden } = splitHighlights(item.highlights)
  const [expanded, setExpanded] = useState(false)
  const moreId = useId()
  const firstHidden = useRef<HTMLLIElement>(null)

  const toggle = () => {
    if (expanded) return setExpanded(false)
    // The revealed bullets sit above the button, so move focus to them; otherwise
    // a screen reader hears "expanded" and reads on past the new content.
    flushSync(() => setExpanded(true))
    firstHidden.current?.focus()
  }

  return (
    <article className="exp-card rounded-xl border border-transparent bg-computer px-5 pt-5 text-ink sm:px-7 sm:pt-6">
      <h3 className="exp-company font-display text-[1.375rem] leading-tight font-semibold tracking-[-0.02em]">
        {item.companyUrl ? (
          <a
            href={item.companyUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-baseline gap-1 underline decoration-ink/35 decoration-1 underline-offset-4 transition-colors duration-150 hover:text-sky-deep hover:decoration-sky-deep"
          >
            {item.company}
            <span aria-hidden="true" className="text-[0.8em] text-sky-deep">
              ↗
            </span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          item.company
        )}
      </h3>
      <p className="mt-0.5 text-sm text-ink-soft">{item.role}</p>

      <ul className="mt-3 list-disc space-y-1.5 pl-[18px] text-[0.875rem] leading-relaxed text-ink-soft marker:text-sky-deep">
        {shown.map((highlight) => (
          <li key={highlight}>{highlight}</li>
        ))}
      </ul>
      {hidden.length > 0 && (
        <>
          <div
            id={moreId}
            inert={!expanded}
            aria-hidden={!expanded}
            className={`grid transition-[grid-template-rows,opacity] duration-[260ms] ease-out motion-reduce:transition-none ${expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
          >
            <div className="overflow-hidden">
              <ul className="mt-1.5 list-disc space-y-1.5 pl-[18px] text-[0.875rem] leading-relaxed text-ink-soft marker:text-sky-deep">
                {hidden.map((highlight, index) => (
                  <li
                    key={highlight}
                    ref={index === 0 ? firstHidden : undefined}
                    tabIndex={index === 0 ? -1 : undefined}
                  >
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={moreId}
            onClick={toggle}
            className="-mx-1.5 mt-0 -mb-1.5 inline-flex cursor-pointer items-center gap-1 px-1.5 py-2 text-[13px] font-medium text-sky-deep transition-colors duration-150 hover:underline"
          >
            {expanded ? 'Show less' : `Show ${hidden.length} more`}
            <ChevronDown
              aria-hidden="true"
              className={`size-3.5 transition-transform duration-150 motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`}
            />
          </button>
        </>
      )}

      {item.stack.length > 0 && (
        <ul className="mt-3.5 flex flex-wrap gap-1.5 text-ink-soft">
          {item.stack.map((tag) => (
            <li key={tag} className={TAG_LABEL}>
              {tag}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
