import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative, type FullSlug } from "@quartz-community/utils"
import {
  collectProjects,
  coverUrl,
  categoryLabel,
  statusLabel,
  type ProjectView,
} from "./projectData"

interface FeaturedData {
  index?: string
  kicker?: string
  heading?: string
  lede?: string
}

/** Homepage feature: one flagship spread, followed by smaller featured entries. */
export default (() => {
  const FeaturedProjects: QuartzComponent = ({ allFiles, fileData }: QuartzComponentProps) => {
    const current = (fileData?.slug ?? "index") as FullSlug
    const raw = (fileData?.frontmatter?.featured ?? {}) as FeaturedData
    const featured = collectProjects(allFiles).filter((project) => project.featured)
    const lead = featured.find((project) => project.flagship) ?? featured[0]
    const rest = featured.filter((project) => project !== lead)

    const hrefOf = (project: ProjectView) => resolveRelative(current, project.slug as FullSlug)

    return (
      <section class="featured" aria-labelledby="featured-heading">
        <header class="section-head section-head--wide">
          <div class="section-head__index">{raw.index ?? "02 / Selected work"}</div>
          <p class="section-kicker">{raw.kicker ?? "Featured"}</p>
          <h2 id="featured-heading" class="section-title">
            {raw.heading ?? "Selected projects"}
          </h2>
          <p class="section-lede">
            {raw.lede ?? "A short list of work that stands for the whole."}
          </p>
        </header>

        {featured.length === 0 ? (
          <div class="projects-empty">
            <span class="projects-empty__icon" aria-hidden="true">
              ✦
            </span>
            <p>
              No featured projects yet. Add <code>featured: true</code> to a project's frontmatter.
            </p>
          </div>
        ) : (
          <>
            {lead && (
              <article class="feature" aria-label={`Featured project: ${lead.title}`}>
                <div class="feature__copy">
                  <div class="feature__topline">
                    <span class="feature__ordinal" aria-hidden="true">
                      00
                    </span>
                    <span class="feature__label">Flagship project</span>
                    {lead.placeholder && (
                      <span class="tag tag--placeholder">Placeholder — details to add</span>
                    )}
                  </div>
                  <h3 class="feature__title">{lead.title}</h3>
                  {lead.description && <p class="feature__description">{lead.description}</p>}
                  <dl class="feature__meta">
                    {lead.contribution && (
                      <div>
                        <dt>Contribution</dt>
                        <dd>{lead.contribution}</dd>
                      </div>
                    )}
                    {lead.implementation && (
                      <div>
                        <dt>Implementation</dt>
                        <dd>{lead.implementation}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Status</dt>
                      <dd class="feature__status">
                        {lead.placeholder ? "To be confirmed" : statusLabel(lead.status)}
                      </dd>
                    </div>
                  </dl>
                  {lead.tech.length > 0 && (
                    <ul class="feature__tech">
                      {lead.tech.map((tech) => (
                        <li>{tech}</li>
                      ))}
                    </ul>
                  )}
                  <a class="text-link text-link--large" href={hrefOf(lead)}>
                    Read the project <span aria-hidden="true">↗</span>
                  </a>
                </div>
                <a class="feature__visual" href={hrefOf(lead)} aria-hidden="true" tabindex={-1}>
                  {(() => {
                    const image = coverUrl(lead, current)
                    return image ? (
                      <img src={image} alt="" />
                    ) : (
                      <span class="feature__monogram">{lead.title.charAt(0)}</span>
                    )
                  })()}
                  <span class="feature__visual-label">{lead.title} / flagship</span>
                  <span class="feature__visual-rule" />
                </a>
              </article>
            )}

            {rest.length > 0 && (
              <div class="feature-list">
                {rest.map((project, index) => (
                  <article class="feature-row">
                    <span class="feature-row__number" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div class="feature-row__body">
                      <div class="feature-row__meta">
                        <span>{categoryLabel(project.category)}</span>
                        <span>
                          {project.placeholder ? "To be confirmed" : statusLabel(project.status)}
                        </span>
                        {project.placeholder && (
                          <span class="tag tag--placeholder">Placeholder</span>
                        )}
                      </div>
                      <h3 class="feature-row__title">
                        <a href={hrefOf(project)}>{project.title}</a>
                      </h3>
                      {project.description && (
                        <p class="feature-row__description">{project.description}</p>
                      )}
                    </div>
                    <a class="feature-row__arrow" href={hrefOf(project)} aria-label={project.title}>
                      <span aria-hidden="true">↗</span>
                    </a>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    )
  }

  return FeaturedProjects
}) satisfies QuartzComponentConstructor
