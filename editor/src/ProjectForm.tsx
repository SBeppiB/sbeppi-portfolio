import { h } from "preact"
import type { ProjectData, ProjectLink, MediaItem } from "./types"

interface Props {
  data: ProjectData
  media: MediaItem[]
  onChange: (d: ProjectData) => void
  onImport: () => Promise<void>
}

const CATEGORIES = [
  { id: "game-development", label: "Game Development" },
  { id: "software", label: "Software & Programming" },
  { id: "3d-modelling", label: "3D Modelling" },
  { id: "2d-art", label: "2D Art" },
  { id: "animation", label: "Animation" },
  { id: "writing", label: "Writing" },
  { id: "systems-design", label: "Systems Design" },
  { id: "other", label: "Other" },
]

const STATUSES = ["completed", "in-development", "prototype", "ongoing"]

export function ProjectForm({ data, media, onChange, onImport }: Props) {
  const set = (patch: Partial<ProjectData>) => onChange({ ...data, ...patch })

  const addTech = () => {
    const v = prompt("Add technology/tool:")
    if (v) set({ tech: [...data.tech, v] })
  }
  const removeTech = (i: number) => set({ tech: data.tech.filter((_, idx) => idx !== i) })

  const addLink = () => set({ links: [...data.links, { label: "", url: "" }] })
  const updateLink = (i: number, patch: Partial<ProjectLink>) => {
    const next = data.links.map((l, idx) => (idx === i ? { ...l, ...patch } : l))
    set({ links: next })
  }
  const removeLink = (i: number) => set({ links: data.links.filter((_, idx) => idx !== i) })

  const imageMedia = media.filter((m) => new RegExp("\\.(png|jpe?g|gif|webp|svg|avif)$", "i").test(m.relative_path))
  const refOf = (p: string) => p.replace("content/", "").replace("public/", "")

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div>
        <label>Title *</label>
        <input value={data.title} onInput={(e) => set({ title: (e.currentTarget as HTMLInputElement).value })} />
      </div>
      <div>
        <label>Description</label>
        <textarea value={data.description} onInput={(e) => set({ description: (e.currentTarget as HTMLTextAreaElement).value })} style={{ minHeight: "60px" }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        <div>
          <label>Category / discipline</label>
          <select value={data.category} onChange={(e) => set({ category: (e.currentTarget as HTMLSelectElement).value })}>
            <option value="">— select —</option>
            {CATEGORIES.map((c) => <option value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label>Status</label>
          <select value={data.status} onChange={(e) => set({ status: (e.currentTarget as HTMLSelectElement).value })}>
            {STATUSES.map((s) => <option value={s}>{s}</option>)}
            {!STATUSES.includes(data.status) && data.status && <option value={data.status}>{data.status}</option>}
          </select>
        </div>
      </div>
      <div>
        <label>Contribution</label>
        <textarea value={data.contribution} onInput={(e) => set({ contribution: (e.currentTarget as HTMLTextAreaElement).value })} style={{ minHeight: "60px" }} />
      </div>
      <div>
        <label>Technical implementation</label>
        <textarea value={data.implementation} onInput={(e) => set({ implementation: (e.currentTarget as HTMLTextAreaElement).value })} style={{ minHeight: "60px" }} />
      </div>
      <div>
        <label>Technologies & tools</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: ".4rem", marginBottom: ".4rem" }}>
          {data.tech.map((t, i) => (
            <span key={i} class="badge" style={{ cursor: "pointer" }} onClick={() => removeTech(i)}>{t} ✕</span>
          ))}
        </div>
        <button onClick={addTech}>+ Add</button>
      </div>
      <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
        <label style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
          <input type="checkbox" checked={data.featured} onChange={(e) => set({ featured: (e.currentTarget as HTMLInputElement).checked })} style={{ width: "auto" }} />
          Featured
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
          <input type="checkbox" checked={data.flagship} onChange={(e) => set({ flagship: (e.currentTarget as HTMLInputElement).checked })} style={{ width: "auto" }} />
          Flagship
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
          <input type="checkbox" checked={data.sample} onChange={(e) => set({ sample: (e.currentTarget as HTMLInputElement).checked })} style={{ width: "auto" }} />
          Sample entry
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
          <input type="checkbox" checked={data.placeholder} onChange={(e) => set({ placeholder: (e.currentTarget as HTMLInputElement).checked })} style={{ width: "auto" }} />
          Placeholder
        </label>
      </div>
      <div>
        <label>Date</label>
        <input type="date" value={data.date} onInput={(e) => set({ date: (e.currentTarget as HTMLInputElement).value })} />
      </div>
      <div>
        <label>Cover image</label>
        <select value={data.cover} onChange={(e) => set({ cover: (e.currentTarget as HTMLSelectElement).value })}>
          <option value="">— none —</option>
          {imageMedia.map((m) => { const r = refOf(m.relative_path); return <option value={r}>{m.name} ({r})</option> })}
        </select>
        <button onClick={onImport} style={{ marginTop: ".4rem" }}>Import new image…</button>
        {data.cover && (
          <div style={{ marginTop: ".5rem" }}>
            <img src={data.cover} alt="cover preview" style={{ maxWidth: "240px", borderRadius: "6px" }} onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none" }} />
          </div>
        )}
      </div>
      <div>
        <label>Demo URL</label>
        <input value={data.demo} onInput={(e) => set({ demo: (e.currentTarget as HTMLInputElement).value })} />
      </div>
      <div>
        <label>External links</label>
        {data.links.map((l, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 2fr auto", gap: ".4rem", marginBottom: ".4rem" }}>
            <input placeholder="Label" value={l.label} onInput={(e) => updateLink(i, { label: (e.currentTarget as HTMLInputElement).value })} />
            <input placeholder="URL" value={l.url} onInput={(e) => updateLink(i, { url: (e.currentTarget as HTMLInputElement).value })} />
            <button onClick={() => removeLink(i)}>✕</button>
          </div>
        ))}
        <button onClick={addLink}>+ Add link</button>
      </div>
      <div>
        <label>Project content (Markdown body)</label>
        <textarea value={data.body} onInput={(e) => set({ body: (e.currentTarget as HTMLTextAreaElement).value })} style={{ minHeight: "200px" }} />
      </div>
    </div>
  )
}
