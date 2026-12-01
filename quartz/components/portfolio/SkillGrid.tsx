import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"

interface SkillGroup {
  title: string
  description?: string
  /** Capabilities — what the work involves. */
  skills?: string[]
  /** Software and technologies — what is used to produce the work. */
  tools?: string[]
  /** Legacy single-list field, kept for existing frontmatter. */
  items?: string[]
}

interface SkillsData {
  kicker?: string
  heading?: string
  lede?: string
  groups?: SkillGroup[]
}

/**
 * Renders the `skills:` frontmatter from `content/skills.md` as capability
 * cards. Skills and tools are kept as separate lists so proficiency is never
 * implied by the tool list, and so either can be edited independently.
 */
export default (() => {
  const SkillGrid: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
    const raw = (fileData?.frontmatter?.skills ?? {}) as SkillsData
    const groups = Array.isArray(raw.groups) ? raw.groups : []

    return (
      <section class="skills-showcase" aria-labelledby="skills-heading">
        <header class="skills-showcase__header">
          <p class="section-kicker">{raw.kicker ?? "Capabilities"}</p>
          <h2 id="skills-heading" class="section-title">
            {raw.heading ?? "Skills & tools"}
          </h2>
          <p class="section-lede">
            {raw.lede ??
              "Capabilities grouped by discipline, with the tools used for each kept separate."}
          </p>
        </header>

        {groups.length > 0 && (
          <div class="skills-grid">
            {groups.map((group, index) => {
              const skillItems = group.skills ?? group.items ?? []
              const toolItems = group.tools ?? []
              return (
                <article class="skill-card" style={{ "--skill-index": index } as any}>
                  <div class="skill-card__top">
                    <span class="skill-card__number" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span class="skill-card__spark" aria-hidden="true" />
                  </div>
                  <h3>{group.title}</h3>
                  {group.description && <p class="skill-card__description">{group.description}</p>}
                  {skillItems.length > 0 && (
                    <div class="skill-card__group">
                      <h4 class="skill-card__group-title">Skills</h4>
                      <ul class="skill-card__chips">
                        {skillItems.map((item) => (
                          <li>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {toolItems.length > 0 && (
                    <div class="skill-card__group skill-card__group--tools">
                      <h4 class="skill-card__group-title">Tools</h4>
                      <ul class="skill-card__chips skill-card__chips--tools">
                        {toolItems.map((item) => (
                          <li>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    )
  }

  return SkillGrid
}) satisfies QuartzComponentConstructor
