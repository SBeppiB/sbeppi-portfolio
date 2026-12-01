import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative, type FullSlug } from "@quartz-community/utils"

interface SectionLink {
  number?: string
  label: string
  description?: string
  slug: string
}

interface SectionsData {
  index?: string
  kicker?: string
  heading?: string
  lede?: string
  items?: SectionLink[]
}

/** Homepage "explore" grid — the primary way into each discipline. */
export default (() => {
  const SectionLinks: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
    const current = (fileData?.slug ?? "index") as FullSlug
    const raw = (fileData?.frontmatter?.sections ?? {}) as SectionsData
    const items = Array.isArray(raw.items) ? raw.items : []

    return (
      <section class="section-links" aria-labelledby="explore-heading">
        <header class="section-head section-head--wide">
          <div class="section-head__index">{raw.index ?? "03 / Explore"}</div>
          <p class="section-kicker">{raw.kicker ?? "The practice"}</p>
          <h2 id="explore-heading" class="section-title">
            {raw.heading ?? "Four ways in"}
          </h2>
          <p class="section-lede">{raw.lede ?? "The work is collected by discipline."}</p>
        </header>

        <div class="section-links__grid">
          {items.map((item, index) => (
            <a class="section-link" href={resolveRelative(current, item.slug as FullSlug)}>
              <span class="section-link__number" aria-hidden="true">
                {item.number ?? String(index + 1).padStart(2, "0")}
              </span>
              <span class="section-link__body">
                <span class="section-link__label">{item.label}</span>
                {item.description && (
                  <span class="section-link__description">{item.description}</span>
                )}
              </span>
              <span class="section-link__arrow" aria-hidden="true">
                ↗
              </span>
            </a>
          ))}
        </div>
      </section>
    )
  }

  return SectionLinks
}) satisfies QuartzComponentConstructor
