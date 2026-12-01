export interface ProjectSummary {
  slug: string
  title: string
  path: string
  category: string
  status: string
  description: string
  featured: boolean
  flagship: boolean
  sample: boolean
  placeholder: boolean
  date: string
}

export interface ProjectLink {
  label: string
  url: string
}

export interface ProjectData {
  title: string
  description: string
  category: string
  status: string
  contribution: string
  implementation: string
  tech: string[]
  featured: boolean
  flagship: boolean
  sample: boolean
  placeholder: boolean
  date: string
  cover: string
  demo: string
  links: ProjectLink[]
  extra: Record<string, any>
  body: string
}

export interface ProjectDetail {
  slug: string
  path: string
  frontmatter_raw: string
  body: string
  content: string
}

export interface MediaItem {
  relative_path: string
  name: string
  size: number
}

export interface ChangedFile {
  path: string
  status: string
  staged: boolean
}

export interface GitStatus {
  is_repo: boolean
  root: string
  remote_url: string | null
  branch: string | null
  last_commit: string | null
  ahead: number
  behind: number
  has_conflicts: boolean
  changed_files: ChangedFile[]
  clean: boolean
}

export type View = "dashboard" | "projects" | "pages" | "media" | "settings" | "preview" | "github"
