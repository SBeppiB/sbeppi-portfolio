import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative, type FullSlug } from "@quartz-community/utils"
import {
  collectProjects,
  coverUrl,
  categoryLabel,
  statusLabel,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
} from "./projectData"

/**
 * Frontmatter-driven project gallery for the "all work" index. Filtering is
 * CSS-only: the radios and card `data-*` attributes need no JavaScript, and
 * the radios are direct siblings of `.project-grid` so the combinators match.
 */
export default (() => {
  const ProjectGrid: QuartzComponent = ({ allFiles, fileData }: QuartzComponentProps) => {
    const current = (fileData?.slug ?? "projects/index") as FullSlug
    const projects = collectProjects(allFiles)

    const usedCategories = PROJECT_CATEGORIES.filter((category) =>
      projects.some((project) => project.category === category.id),
    )
    const usedStatuses = PROJECT_STATUSES.filter((status) =>
      projects.some((project) => project.status === status.id),
    )

    return (
      <section class="projects-showcase" aria-labelledby="projects-heading">
        <header class="section-head">
          <p class="section-kicker">Index</p>
          <h2 id="projects-heading" class="section-title">
            <span>All work</span>
          </h2>
          <p class="section-lede">
            Completed work, projects in development, prototypes and ongoing series. Each entry
            records its purpose, my contribution, the implementation and the tools used.
          </p>
        </header>

        {projects.length === 0 ? (
          <div class="projects-empty">
            <span class="projects-empty__icon" aria-hidden="true">
              ✦
            </span>
            <p>No projects to display yet. Add Markdown files to the projects folder.</p>
          </div>
        ) : (
          <>
            {/* Radio inputs stay here, as direct siblings of .project-grid. */}
            <input
              class="project-filter-input"
              type="radio"
              name="project-category"
              id="project-filter-all"
              checked
            />
            {usedCategories.map((category) => (
              <input
                class="project-filter-input"
                type="radio"
                name="project-category"
                id={`project-filter-${category.id}`}
              />
            ))}
            <input
              class="project-filter-input"
              type="radio"
              name="project-status"
              id="project-status-all"
              checked
            />
            {usedStatuses.map((status) => (
              <input
                class="project-filter-input"
                type="radio"
                name="project-status"
                id={`project-status-${status.id}`}
              />
            ))}

            <div class="project-filters" role="group" aria-label="Filter projects">
              <div class="project-filters__row">
                <span class="project-filters__caption">Discipline</span>
                <div class="project-filters__labels">
                  <label class="project-filter-chip" for="project-filter-all">
                    All <span>{projects.length}</span>
                  </label>
                  {usedCategories.map((category) => (
                    <label class="project-filter-chip" for={`project-filter-${category.id}`}>
                      {category.label}
                    </label>
                  ))}
                </div>
              </div>
              <div class="project-filters__row">
                <span class="project-filters__caption">Status</span>
                <div class="project-filters__labels">
                  <label
                    class="project-filter-chip project-filter-chip--status"
                    for="project-status-all"
                  >
                    All
                  </label>
                  {usedStatuses.map((status) => (
                    <label
                      class="project-filter-chip project-filter-chip--status"
                      for={`project-status-${status.id}`}
                    >
                      {status.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div class="project-grid">
              {projects.map((project, index) => {
                const href = resolveRelative(current, project.slug as FullSlug)
                const image = coverUrl(project, current)
                return (
                  <article
                    class="project-card"
                    data-category={project.category}
                    data-status={project.status}
                  >
                    <a class="project-card__main" href={href}>
                      <div class={`project-card__media project-card__media--${project.category}`}>
                        {image ? (
                          <img src={image} alt="" loading="lazy" />
                        ) : (
                          <span class="project-card__glyph" aria-hidden="true">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                        )}
                        <span class="project-card__media-shine" aria-hidden="true" />
                      </div>
                      <div class="project-card__body">
                        <div class="project-card__meta">
                          <span class="project-card__category">
                            {project.placeholder ? "Project" : categoryLabel(project.category)}
                          </span>
                          <span
                            class={`project-card__status project-card__status--${project.status}`}
                          >
                            {project.placeholder ? "Details to add" : statusLabel(project.status)}
                          </span>
                          {project.flagship && <span class="project-card__featured">Flagship</span>}
                          {project.sample && (
                            <span class="project-card__sample">Example entry</span>
                          )}
                        </div>
                        <h3 class="project-card__title">{project.title}</h3>
                        {project.description && (
                          <p class="project-card__description">{project.description}</p>
                        )}
                        {project.contribution && (
                          <p class="project-card__contribution">
                            <span>Contribution</span> {project.contribution}
                          </p>
                        )}
                      </div>
                    </a>
                    <div class="project-card__foot">
                      {project.tech.length > 0 && (
                        <ul class="project-card__tech">
                          {project.tech.slice(0, 4).map((tech) => (
                            <li>{tech}</li>
                          ))}
                        </ul>
                      )}
                      {project.links.length > 0 && (
                        <div class="project-card__links">
                          {project.links.map((link) => (
                            <a href={link.url} target="_blank" rel="noopener noreferrer">
                              {link.label} <span aria-hidden="true">↗</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </>
        )}
      </section>
    )
  }

  return ProjectGrid
}) satisfies QuartzComponentConstructor
