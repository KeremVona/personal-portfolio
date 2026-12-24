import { Reveal } from '../components/Reveal'
import { Section } from '../components/Section'
import { SectionHeading } from '../components/SectionHeading'
import { EXPERIENCE } from '../content/experience'
import { formatDateRange } from '../content/format'
import { sectionLabel } from '../content/sections'
import type { ExperienceItem } from '../content/types'
import { Cloud } from './experience/Cloud'
import { ExperienceCard } from './experience/ExperienceCard'
import { orderRoles, placeLabel } from './experience/experienceLogic'
import { StatValue } from './experience/StatValue'

const ROLES = orderRoles(EXPERIENCE)

/**
 * Experience: each job rests on its own cloud, newest first, on the way down from the
 * hero's cloud to the footer's hill. The newest one gets the cloud with the dandelions.
 * Geometry and motion: .perch and .cloud in index.css.
 * See docs/superpowers/specs/2026-12-24-experience-clouds-design.md.
 */
export function Experience() {
  return (
    <Section
      id="experience"
      className="sky-experience text-cream"
      heading={
        <SectionHeading
          id="experience"
          eyebrow={sectionLabel('experience')}
          title="Where I've worked"
          tone="dark"
        />
      }
    >
      <ol className="perches">
        {ROLES.map((item, index) => (
          <Perch
            key={`${item.company}-${item.start}`}
            item={item}
            first={index === 0}
          />
        ))}
      </ol>
    </Section>
  )
}

function Perch({ item, first }: { item: ExperienceItem; first: boolean }) {
  const stats = item.stats ?? []

  return (
    <li className="perch">
      {/* Only where the sky beside the card is empty. */}
      {stats.length === 0 && (
        <Cloud art="puff" className="cloud-far" sizes="220px" />
      )}
      <div className="perch-when">
        {item.end === null && (
          <p className="mb-2 inline-flex items-center gap-2.5 font-mono text-[13px] font-semibold">
            <span aria-hidden="true" className="now-dot" />
            Now
          </p>
        )}
        <p
          className={`font-display leading-tight font-semibold tracking-[-0.02em] ${first ? 'text-[1.75rem] lg:text-[2rem]' : 'text-2xl'}`}
        >
          {formatDateRange(item.start, item.end)}
        </p>
        <p className="mt-1 text-sm">{placeLabel(item)}</p>
      </div>
      {stats.length > 0 && (
        <dl className="perch-stats flex flex-wrap gap-x-7 gap-y-5">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse">
              <dt className="mt-1 text-sm">{stat.label}</dt>
              <dd className="font-display text-[2.5rem] leading-none font-bold tracking-[-0.045em] tabular-nums lg:text-[3.125rem]">
                <StatValue value={stat.value} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      <Reveal className="perch-rest">
        <ExperienceCard item={item} />
        <Cloud
          art={first ? 'flowers' : 'bank'}
          className="cloud-main"
          sizes="(min-width: 1100px) 826px, (min-width: 768px) 76vw, 112vw"
        />
        {!first && (
          <Cloud
            art="puff"
            className="cloud-puff"
            sizes="(min-width: 768px) 460px, 60vw"
          />
        )}
      </Reveal>
    </li>
  )
}
