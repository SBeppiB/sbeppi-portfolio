import { resolveRelative, type FullSlug } from "@quartz-community/utils"

export const PROJECT_CATEGORIES = [
  { id: "game-development", label: "Game Development" },
  { id: "software", label: "Software & Programming" },
  { id: "3d-modelling", label: "3D Modelling" },
  { id: "2d-art", label: "2D Art" },
  { id: "animation", label: "Animation" },
  { id: "writing", label: "Writing" },
  { id: "systems-design", label: "Systems Design" },
] as const

export const PROJECT_STATUSES = [
  { id: "completed", label: "Completed" },
  { id: "in-development", label: "In development" },
  { id: "prototype", label: "Prototype" },
  { id: "ongoing", label: "Ongoing" },
] as const

export type CategoryId = (typeof PROJECT_CATEGORIES)[number]["id"] | "other"
export type StatusId = (typeof PROJECT_STATUSES)[number]["id"]

export interface ProjectLink {
  label: string
  url: string
}

export interface ProjectView {
  slug: string
  title: string
  description: string
  category: CategoryId
  categoryRaw: string
  status: StatusId
  contribution: string
  implementation: string
  tech: string[]
  featured: boolean
  flagship: boolean
  placeholder: boolean
  sample: boolean
  cover: unknown
  links: ProjectLink[]
  date: string
}

/** Map the human wording used in frontmatter to stable filter ids. */
export function normalizeCategory(raw: unknown): CategoryId {
  const value = String(raw ?? "").toLowerCase()
  if (!value) return "other"
  if (value.includes("game")) return "game-development"
  if (value.includes("system") || value.includes("mechanic")) return "systems-design"
  if (value.includes("software") || value.includes("program") || value.includes("code"))
    return "software"
  if (value.includes("3d")) return "3d-modelling"
  if (value.includes("2d") || value.includes("illustration") || value.includes("art"))
    return "2d-art"
  if (value.includes("anim") || value.includes("motion")) return "animation"
  if (value.includes("writ") || value.includes("story") || value.includes("narrative"))
    return "writing"
  return "other"
}

/**
 * Unknown or missing statuses deliberately resolve to "in development".
 * A project is never presented as completed unless the frontmatter says so.
 */
export function normalizeStatus(raw: unknown): StatusId {
  const value = String(raw ?? "").toLowerCase()
  if (!value) return "in-development"
  if (value.includes("complete") || value === "done" || value === "finished") return "completed"
  if (
    value.includes("progress") ||
    value.includes("development") ||
    value.includes("wip") ||
    value.includes("active")
  )
    return "in-development"
  if (
    value.includes("prototype") ||
    value.includes("experiment") ||
    value.includes("study") ||
    value.includes("demo")
  )
    return "prototype"
  if (value.includes("ongoing") || value.includes("continuing") || value.includes("series"))
    return "ongoing"
  return "in-development"
}

export function categoryLabel(id: string): string {
  return PROJECT_CATEGORIES.find((category) => category.id === id)?.label ?? "Project"
}

export function statusLabel(id: string): string {
  return PROJECT_STATUSES.find((status) => status.id === id)?.label ?? "In development"
}

function toLinks(raw: unknown): ProjectLink[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === "string") return { label: item, url: item }
        if (item && typeof item === "object") {
          const record = item as Record<string, unknown>
          return {
            label: String(record.label ?? record.name ?? "Link"),
            url: String(record.url ?? record.href ?? ""),
          }
        }
        return null
      })
      .filter((link): link is ProjectLink => Boolean(link?.url))
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw as Record<string, unknown>).map(([label, url]) => ({
      label,
      url: String(url),
    }))
  }
  return []
}

function dateOf(file: Record<string, any>): string {
  const fm = file.frontmatter ?? {}
  return String(fm.date ?? fm.published ?? file.dates?.published ?? file.dates?.created ?? "")
}

/**
 * One source of truth for every project collection on the site. Only public
 * Markdown files under `projects/` are read; a private vault is never touched.
 */
export function collectProjects(allFiles: unknown): ProjectView[] {
  return ((allFiles ?? []) as Record<string, any>[])
    .filter((file) => {
      const slug = String(file?.slug ?? "")
      return slug.startsWith("projects/") && slug !== "projects/index" && !file.unlisted
    })
    .map((file) => {
      const frontmatter: Record<string, any> = (file.frontmatter ?? {}) as Record<string, any>
      const links = toLinks(frontmatter.links)
      if (frontmatter.demo) links.unshift({ label: "Demo", url: String(frontmatter.demo) })
      return {
        slug: String(file.slug),
        title: String(frontmatter.title ?? file.slug),
        description: String(frontmatter.description ?? ""),
        category: normalizeCategory(frontmatter.category),
        categoryRaw: String(frontmatter.category ?? ""),
        status: normalizeStatus(frontmatter.status),
        contribution: String(frontmatter.contribution ?? ""),
        implementation: String(frontmatter.implementation ?? ""),
        tech: (Array.isArray(frontmatter.tech) ? frontmatter.tech : []).map((tech: unknown) =>
          String(tech),
        ),
        featured: Boolean(frontmatter.featured),
        flagship: Boolean(frontmatter.flagship),
        placeholder: Boolean(frontmatter.placeholder),
        sample: Boolean(frontmatter.sample),
        cover: frontmatter.cover ?? frontmatter.socialImage,
        links,
        date: dateOf(file),
      }
    })
    .sort((a, b) => {
      if (a.flagship !== b.flagship) return a.flagship ? -1 : 1
      if (a.featured !== b.featured) return a.featured ? -1 : 1
      return b.date.localeCompare(a.date)
    })
}

export function coverUrl(project: ProjectView, current: FullSlug): string | null {
  if (!project.cover) return null
  const value = String(project.cover)
  if (/^https?:\/\//i.test(value)) return value
  return resolveRelative(current, value as FullSlug)
}
