import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative, type FullSlug } from "@quartz-community/utils"
import {
  collectProjects,
  coverUrl,
  categoryLabel,
  statusLabel,
  type ProjectView,
} from "./projectData"

interface DisciplineData {
  index?: string
  kicker?: string
  heading?: string
  lede?: string
  categories?: string[]
  emptyNote?: string
}

/**
 * Renders the works for one discipline page. The category filter comes from
 * `discipline.categories` in that page's frontmatter, so no component edits
 * are needed to add another discipline page later.
 */
export default (() => {
  const DisciplineSection: QuartzComponent = ({ allFiles, fileData }: QuartzComponentProps) => {
    const current = (fileData?.slug ?? "index") as FullSlug
    const raw = (fileData?.frontmatter?.discipline ?? {}) as DisciplineData
    const wanted = Array.isArray(raw.categories) ? raw.categories : []
    const projects = collectProjects(allFiles).filter(
      (project) => wanted.length === 0 || wanted.includes(project.category),
    )

    return (
      <section class="discipline" aria-labelledby="discipline-heading">
        <header class="section-head section-head--wide">
          <div class="section-head__index">{raw.index ?? "00"}</div>
          <p class="section-kicker">{raw.kicker ?? "Discipline"}</p>
          <h2 id="discipline-heading" class="section-title">
            {raw.heading ?? "Work"}
          </h2>
          <p class="section-lede">{raw.lede ?? "Selected work in this discipline."}</p>
        </header>

        {projects.length === 0 ? (
          <div class="projects-empty">
            <span class="projects-empty__icon" aria-hidden="true">
              ✦
            </span>
            <p>{raw.emptyNote ?? "No projects in this discipline yet."}</p>
          </div>
        ) : (
          <div class="discipline-list">
            {projects.map((project: ProjectView, index: number) => {
              const image = coverUrl(project, current)
              return (
                <article class="discipline-item">
                  <span class="discipline-item__number" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <a
                    class="discipline-item__visual"
                    href={resolveRelative(current, project.slug as FullSlug)}
                    aria-hidden="true"
                    tabindex={-1}
                  >
                    {image ? (
                      <img src={image} alt="" loading="lazy" />
                    ) : (
                      <span class="discipline-item__glyph">{project.title.charAt(0)}</span>
                    )}
                  </a>
                  <div class="discipline-item__body">
                    <div class="discipline-item__meta">
                      <span>
                        {project.placeholder ? "Project" : categoryLabel(project.category)}
                      </span>
                      <span class="discipline-item__dot" aria-hidden="true" />
                      <span>
                        {project.placeholder ? "To be confirmed" : statusLabel(project.status)}
                      </span>
                      {project.sample && <span class="tag tag--sample">Example entry</span>}
                    </div>
                    <h3 class="discipline-item__title">
                      <a href={resolveRelative(current, project.slug as FullSlug)}>
                        {project.title}
                      </a>
                    </h3>
                    {project.description && (
                      <p class="discipline-item__description">{project.description}</p>
                    )}
                    {project.tech.length > 0 && (
                      <ul class="discipline-item__tech">
                        {project.tech.slice(0, 5).map((tech) => (
                          <li>{tech}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <a
                    class="discipline-item__arrow"
                    href={resolveRelative(current, project.slug as FullSlug)}
                    aria-label={project.title}
                  >
                    <span aria-hidden="true">↗</span>
                  </a>
                </article>
              )
            })}
          </div>
        )}
      </section>
    )
  }

  return DisciplineSection
}) satisfies QuartzComponentConstructor
