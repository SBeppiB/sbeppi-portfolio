import { useEffect, useState } from "preact/hooks"
import { api } from "./api"
import { convertFileSrc } from "@tauri-apps/api/core"
import type { ProjectSummary, ProjectDetail, ProjectData, ProjectLink, MediaItem, View } from "./types"
import "./styles.css"
import { ProjectForm } from "./ProjectForm"

export function App() {
  const [view, setView] = useState<View>("dashboard")
  const [root, setRoot] = useState<string | null>(null)
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [pages, setPages] = useState<string[]>([])
  const [media, setMedia] = useState<MediaItem[]>([])
  const [selectedProject, setSelectedProject] = useState<ProjectDetail | null>(null)
  const [projectData, setProjectData] = useState<ProjectData | null>(null)
  const [projectMode, setProjectMode] = useState<"form" | "advanced">("form")
  const [selectedPage, setSelectedPage] = useState<string | null>(null)
  const [pageContent, setPageContent] = useState<string>("")
  const [dirty, setDirty] = useState(false)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<string>("")
  const [error, setError] = useState<string>("")
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewSize, setPreviewSize] = useState<"desktop" | "tablet" | "mobile">("desktop")
  const [gitStatus, setGitStatus] = useState<any>(null)
  const [gitSelected, setGitSelected] = useState<string[]>([])
  const [gitMessage, setGitMessage] = useState("")
  const [gitDiffText, setGitDiffText] = useState("")
  const [gitDiffFile, setGitDiffFile] = useState<string | null>(null)

  useEffect(() => {
    ;(async () => {
      try {
        const r = await api.detectRoot()
        if (r) setRoot(r)
        else {
          const existing = await api.getRoot()
          if (existing) setRoot(existing)
        }
      } catch (e) {
        setError(String(e))
      }
    })()
  }, [])

  useEffect(() => {
    if (!root) return
    refreshAll()
  }, [root])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && (e.key === "s" || e.key === "S")) {
        e.preventDefault()
        if (selectedProject) saveProject()
        else if (selectedPage) savePage()
      }
      if (e.ctrlKey && e.shiftKey && (e.key === "p" || e.key === "P")) {
        e.preventDefault()
        startPreview()
      }
      if (e.key === "Escape") {
        if (selectedProject) {
          if (dirty && !confirm("Discard unsaved changes?")) return
          setSelectedProject(null)
          setProjectData(null)
          setDirty(false)
        } else if (selectedPage) {
          if (dirty && !confirm("Discard unsaved changes?")) return
          setSelectedPage(null)
          setDirty(false)
        }
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [selectedProject, selectedPage, dirty, projectMode, projectData])

  async function refreshAll() {
    setError("")
    try {
      const [ps, pgs, ms] = await Promise.all([api.listProjects(), api.listPages(), api.listMedia()])
      setProjects(ps as ProjectSummary[])
      setPages(pgs)
      setMedia(ms as MediaItem[])
    } catch (e) {
      setError(String(e))
    }
  }

  async function refreshGit() {
    setError("")
    try {
      const s = await api.gitStatus()
      setGitStatus(s)
      setGitSelected([])
      setGitDiffText("")
      setGitDiffFile(null)
    } catch (e) {
      setError(String(e))
    }
  }

  async function openProject(rel: string) {
    setError("")
    setLoading(true)
    try {
      const d = await api.readProject(rel) as ProjectDetail
      setSelectedProject(d)
      setSelectedPage(null)
      setView("projects")
      setDirty(false)
      const parsed = await api.parseProject(d.content) as ProjectData
      setProjectData(parsed)
      setProjectMode("form")
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }

  async function openPage(name: string) {
    setError("")
    try {
      const rel = name === "index" ? "content/index.md" : `content/${name}.md`
      const c = await api.readFile(rel)
      setSelectedPage(name)
      setPageContent(c)
      setSelectedProject(null)
      setView("pages")
      setDirty(false)
    } catch (e) {
      setError(String(e))
    }
  }

  async function saveProject() {
    if (!selectedProject) return
    setError("")
    setLoading(true)
    try {
      let content = selectedProject.content
      if (projectMode === "form" && projectData) {
        if (!projectData.title.trim()) {
          setError("Title is required.")
          setLoading(false)
          return
        }
        content = await api.serializeProject(projectData) as string
        setSelectedProject({ ...selectedProject, content })
      } else {
        // validate by parsing raw
        await api.parseProject(content)
      }
      await api.writeFile(selectedProject.path, content, true)
      setStatus("Saved (backup created)")
      setDirty(false)
      await refreshAll()
    } catch (e) {
      setError(`Save failed: ${String(e)}`)
    } finally {
      setLoading(false)
    }
  }

  async function savePage() {
    if (!selectedPage) return
    setError("")
    try {
      const rel = selectedPage === "index" ? "content/index.md" : `content/${selectedPage}.md`
      await api.writeFile(rel, pageContent, true)
      setStatus("Saved (backup created)")
      setDirty(false)
    } catch (e) {
      setError(String(e))
    }
  }

  async function createProject() {
    const title = prompt("Project title:")
    if (!title) return
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    if (!slug) return
    const rel = `content/projects/${slug}.md`
    const template = `---\ntitle: ${title}\ndescription: ""\ncategory: ""\nstatus: in-development\ncontribution: ""\nimplementation: ""\ntech: []\nfeatured: false\nsample: false\nplaceholder: false\ndate: ${new Date().toISOString().slice(0, 10)}\n---\n\n## Purpose\n\n\n## My contribution\n\n\n## Implementation\n\n\n## Tools\n\n\n## Status\n\n\n## Media and links\n\n- \n`
    try {
      await api.writeFile(rel, template, false)
      await refreshAll()
      await openProject(rel)
    } catch (e) {
      setError(String(e))
    }
  }

  async function switchProjectMode(next: "form" | "advanced") {
    if (!selectedProject || !projectData) return
    setError("")
    if (next === projectMode) return
    if (next === "advanced") {
      // serialize current form to raw
      try {
        const raw = await api.serializeProject(projectData) as string
        setSelectedProject({ ...selectedProject, content: raw })
        setProjectMode("advanced")
      } catch (e) {
        setError(String(e))
      }
    } else {
      // parse raw into form
      try {
        const parsed = await api.parseProject(selectedProject.content) as ProjectData
        setProjectData(parsed)
        setProjectMode("form")
      } catch (e) {
        setError(`Could not parse Markdown: ${String(e)}`)
      }
    }
  }

  async function deleteProject(p: ProjectSummary) {
    if (!confirm(`Delete project "${p.title}"? This cannot be undone (a backup is created first).`)) return
    try {
      // backup by reading first
      const d = await api.readProject(p.path)
      await api.writeFile(p.path + ".deleted-backup", d.content, false).catch(() => {})
      await api.deleteFile(p.path)
      setStatus(`Deleted ${p.title}`)
      if (selectedProject?.path === p.path) setSelectedProject(null)
      await refreshAll()
    } catch (e) {
      setError(String(e))
    }
  }

  async function startPreview() {
    setError("")
    try {
      const url = await api.startPreview(8080)
      setPreviewUrl(url)
      setView("preview")
      setStatus("Preview started")
    } catch (e) {
      setError(String(e))
    }
  }

  async function stopPreview() {
    try {
      await api.stopPreview()
      setPreviewUrl(null)
      setStatus("Preview stopped")
    } catch (e) {
      setError(String(e))
    }
  }

  async function runBuild() {
    setError("")
    try {
      const out = await api.runBuild()
      setStatus("Build succeeded")
      setError("")
      console.log(out)
    } catch (e) {
      setError(String(e))
    }
  }

  async function initGit() {
    if (!confirm("Initialise a Git repository in this portfolio folder?")) return
    setError("")
    try {
      await api.gitInit()
      await refreshGit()
      setStatus("Git repository initialised")
    } catch (e) { setError(String(e)) }
  }

  async function configureRemote() {
    const url = prompt("Remote URL:", "https://github.com/SBeppiB/sbeppi-portfolio")
    if (!url) return
    setError("")
    try {
      // check existing
      if (gitStatus?.remote_url) {
        if (!confirm("Remote already exists. Overwrite URL?")) return
        await api.gitSetRemote(url, true)
      } else {
        await api.gitSetRemote(url, false)
      }
      await refreshGit()
      setStatus("Remote configured")
    } catch (e) { setError(String(e)) }
  }

  async function viewDiff(path: string) {
    setError("")
    try {
      const d = await api.gitDiff(path)
      setGitDiffFile(path)
      setGitDiffText(d)
    } catch (e) { setError(String(e)) }
  }

  async function doCommit() {
    if (gitSelected.length === 0) { setError("Select at least one file to commit."); return }
    if (!gitMessage.trim()) { setError("Commit message is required."); return }
    if (!confirm(`Commit ${gitSelected.length} file(s)?`)) return
    setError("")
    setLoading(true)
    try {
      await api.gitCommit(gitMessage.trim(), gitSelected)
      setGitMessage("")
      setGitSelected([])
      await refreshGit()
      setStatus("Committed")
    } catch (e) { setError(String(e)) } finally { setLoading(false) }
  }

  async function doPush() {
    if (!confirm("Push commits to GitHub?")) return
    setError("")
    setLoading(true)
    try {
      await api.gitPush()
      await refreshGit()
      setStatus("Pushed to GitHub")
    } catch (e) { setError(String(e)) } finally { setLoading(false) }
  }

  async function doPull() {
    if (!confirm("Pull changes from GitHub? (requires clean working tree)")) return
    setError("")
    setLoading(true)
    try {
      await api.gitPull()
      await refreshAll()
      await refreshGit()
      setStatus("Pulled from GitHub")
    } catch (e) { setError(String(e)) } finally { setLoading(false) }
  }

  async function importMedia() {
    try {
      const rel = await api.importMedia("content/media")
      if (rel) {
        setStatus(`Imported ${rel}`)
        await refreshAll()
      }
    } catch (e) {
      setError(String(e))
    }
  }

  const counts = {
    total: projects.length,
    published: projects.filter((p) => p.status === "completed").length,
    draft: projects.filter((p) => p.status !== "completed").length,
    pages: pages.length,
  }

  return (
    <div class="app">
      <aside class="sidebar">
        <h1>Reministudio</h1>
        <button class={`navbtn ${view === "dashboard" ? "active" : ""}`} onClick={() => { if (dirty && !confirm("Discard unsaved changes?")) return; setView("dashboard") }}>Dashboard</button>
        <button class={`navbtn ${view === "projects" ? "active" : ""}`} onClick={() => { if (dirty && !confirm("Discard unsaved changes?")) return; setView("projects") }}>Projects</button>
        <button class={`navbtn ${view === "pages" ? "active" : ""}`} onClick={() => { if (dirty && !confirm("Discard unsaved changes?")) return; setView("pages") }}>Pages</button>
        <button class={`navbtn ${view === "media" ? "active" : ""}`} onClick={() => { if (dirty && !confirm("Discard unsaved changes?")) return; setView("media") }}>Media</button>
        <button class={`navbtn ${view === "settings" ? "active" : ""}`} onClick={() => { if (dirty && !confirm("Discard unsaved changes?")) return; setView("settings") }}>Site Settings</button>
        <button class={`navbtn ${view === "preview" ? "active" : ""}`} onClick={() => { if (dirty && !confirm("Discard unsaved changes?")) return; setView("preview") }}>Preview</button>
        <button class={`navbtn ${view === "github" ? "active" : ""}`} onClick={() => { if (dirty && !confirm("Discard unsaved changes?")) return; setView("github"); refreshGit() }}>GitHub</button>
        <div style={{ marginTop: "auto", fontSize: ".8rem", color: "var(--gray)" }}>
          Root: {root ?? "not set"}
        </div>
      </aside>
      <main class="main">
        {error && <div class="card error">{error}</div>}
        {status && <div class="status">{status}</div>}

        {view === "dashboard" && (
          <div>
            <h2>Dashboard</h2>
            <div class="card">
              <strong>Total projects:</strong> {counts.total} &nbsp;|&nbsp;
              <strong>Published:</strong> {counts.published} &nbsp;|&nbsp;
              <strong>Draft/other:</strong> {counts.draft} &nbsp;|&nbsp;
              <strong>Pages:</strong> {counts.pages}
            </div>
            <div class="card">
              <h3>Quick actions</h3>
              <button class="primary" onClick={createProject}>Create project</button>{" "}
              <button onClick={() => openPage("index")}>Edit homepage</button>{" "}
              <button onClick={startPreview}>Preview site</button>{" "}
              <button onClick={runBuild}>Build</button>
            </div>
            <div class="card">
              <h3>Recently modified projects</h3>
              <ul>
                {projects.slice(0, 5).map((p) => (
                  <li key={p.slug}>
                    <a href="#" onClick={(e) => { e.preventDefault(); openProject(p.path) }}>{p.title}</a>{" "}
                    <span class="badge">{p.status || "in-development"}</span>
                    {p.sample && <span class="badge sample">example</span>}
                    {p.placeholder && <span class="badge placeholder">placeholder</span>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {view === "projects" && (
          <div>
            <h2>Projects</h2>
            <div style={{ display: "flex", gap: ".5rem", marginBottom: "1rem" }}>
              <button class="primary" onClick={createProject}>New project</button>
              <button onClick={refreshAll}>Refresh</button>
            </div>
            {!selectedProject ? (
              <div class="card">
                <table>
                  <thead>
                    <tr><th>Title</th><th>Category</th><th>Status</th><th>Flags</th><th></th></tr>
                  </thead>
                  <tbody>
                    {projects.map((p) => (
                      <tr key={p.slug}>
                        <td>
                          <a href="#" onClick={(e) => { e.preventDefault(); openProject(p.path) }}>{p.title}</a>
                          {p.sample && <span class="badge sample">example</span>}
                          {p.placeholder && <span class="badge placeholder">placeholder</span>}
                        </td>
                        <td>{p.category || "—"}</td>
                        <td>{p.status || "in-development"}</td>
                        <td>
                          {p.featured && <span class="badge">featured</span>}{" "}
                          {p.flagship && <span class="badge">flagship</span>}
                        </td>
                        <td>
                          <button onClick={() => deleteProject(p)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div class="card">
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem", flexWrap: "wrap", gap: ".5rem" }}>
                  <h3>Edit: {selectedProject.slug}</h3>
                  <div>
                    <button class={projectMode === "form" ? "primary" : ""} onClick={() => switchProjectMode("form")}>Form</button>{" "}
                    <button class={projectMode === "advanced" ? "primary" : ""} onClick={() => switchProjectMode("advanced")}>Advanced (Markdown)</button>{" "}
                    <button class="primary" onClick={saveProject} disabled={loading}>{loading ? "Saving…" : "Save"}</button>{" "}
                    <button onClick={() => {
                      if (dirty && !confirm("Discard unsaved changes?")) return
                      setSelectedProject(null); setProjectData(null); setDirty(false)
                    }}>Close</button>
                  </div>
                </div>

                {projectMode === "advanced" ? (
                  <>
                    <textarea
                      value={selectedProject.content}
                      onInput={(e) => {
                        const v = (e.currentTarget as HTMLTextAreaElement).value
                        setSelectedProject({ ...selectedProject, content: v })
                        setDirty(true)
                      }}
                      style={{ minHeight: "60vh" }}
                    />
                  </>
                ) : projectData ? (
                  <ProjectForm
                    data={projectData}
                    media={media}
                    onChange={(d) => { setProjectData(d); setDirty(true) }}
                    onImport={importMedia}
                  />
                ) : (
                  <p class="status">Loading form…</p>
                )}

                <p class="status">
                  {dirty ? "Unsaved changes" : "No unsaved changes"} — saving creates a backup in .editor-backups.
                </p>
              </div>
            )}
          </div>
        )}

        {view === "pages" && (
          <div>
            <h2>Pages</h2>
            <div style={{ display: "flex", gap: ".5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
              {pages.map((pg) => (
                <button key={pg} onClick={() => openPage(pg)}>{pg}</button>
              ))}
            </div>
            {selectedPage && (
              <div class="card">
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem" }}>
                  <h3>{selectedPage}</h3>
                  <div>
                    <button class="primary" onClick={savePage}>Save</button>{" "}
                    <button onClick={() => { setSelectedPage(null); setDirty(false) }}>Close</button>
                  </div>
                </div>
                <textarea
                  value={pageContent}
                  onInput={(e) => {
                    setPageContent((e.currentTarget as HTMLTextAreaElement).value)
                    setDirty(true)
                  }}
                  style={{ minHeight: "60vh" }}
                />
                <p class="status">{dirty ? "Unsaved changes" : "No unsaved changes"}</p>
              </div>
            )}
            {!selectedPage && <p class="status">Select a page to edit.</p>}
          </div>
        )}

        {view === "media" && (
          <div>
            <h2>Media</h2>
            <div style={{ marginBottom: "1rem" }}>
              <button class="primary" onClick={importMedia}>Import image</button>{" "}
              <button onClick={refreshAll}>Refresh</button>
            </div>
            <div class="card">
              {media.length === 0 && <p class="status">No media found. Import an image to get started.</p>}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: "1rem" }}>
                {media.map((m) => {
                  const src = root ? convertFileSrc(`${root}/${m.relative_path}`) : ""
                  const ref = m.relative_path.replace("content/", "").replace("public/", "")
                  return (
                    <div key={m.relative_path} class="card" style={{ padding: ".5rem" }}>
                      {src && <img src={src} alt={m.name} style={{ width: "100%", height: "120px", objectFit: "cover", borderRadius: "6px" }} />}
                      <div style={{ fontSize: ".8rem", marginTop: ".4rem", wordBreak: "break-all" }}>{m.name}</div>
                      <code style={{ fontSize: ".7rem" }}>{ref}</code>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {view === "settings" && (
          <div>
            <h2>Site Settings</h2>
            <div class="card">
              <p class="status">
                Settings editor operates on the actual Quartz files. Use the Pages editor to edit
                <code> quartz.config.yaml</code> is not auto-rewritten here to avoid corrupting
                configuration; edit it directly with care. Hero/sections copy can be edited via the
                Homepage page.
              </p>
              <label>Portfolio root</label>
              <input value={root ?? ""} onInput={(e) => setRoot((e.currentTarget as HTMLInputElement).value)} />
              <button onClick={async () => { if (root) { await api.setRoot(root); setStatus("Root set"); await refreshAll() } }}>Apply root</button>
            </div>
          </div>
        )}

        {view === "preview" && (
          <div>
            <h2>Live Preview (Quartz)</h2>
            <div class="preview-controls">
              <button class="primary" onClick={startPreview}>Start preview</button>
              <button onClick={stopPreview}>Stop</button>
              <button onClick={runBuild}>Build</button>
              <button onClick={() => { const f = document.querySelector(".preview-frame") as HTMLIFrameElement; if (f) f.src = f.src }}>Refresh</button>
              <select value={previewSize} onChange={(e) => setPreviewSize((e.currentTarget as HTMLSelectElement).value as any)}>
                <option value="desktop">Desktop</option>
                <option value="tablet">Tablet</option>
                <option value="mobile">Mobile</option>
              </select>
              {previewUrl && <span class="status">{previewUrl}</span>}
            </div>
            {previewUrl ? (
              <iframe
                class="preview-frame"
                src={previewUrl}
                style={{
                  width: previewSize === "mobile" ? "390px" : previewSize === "tablet" ? "768px" : "100%",
                  margin: "0 auto",
                  display: "block",
                }}
              />
            ) : (
              <p class="status">Start the preview to load the Quartz site.</p>
            )}
          </div>
        )}
        {view === "github" && (
          <div>
            <h2>GitHub</h2>
            {!gitStatus ? (
              <p class="status">Loading…</p>
            ) : !gitStatus.is_repo ? (
              <div class="card">
                <p class="status">This folder is not a Git repository.</p>
                <button class="primary" onClick={initGit}>Initialise Git</button>
              </div>
            ) : (
              <>
                <div class="card">
                  <p><strong>Repository:</strong> {gitStatus.remote_url || "no remote configured"}</p>
                  <p><strong>Branch:</strong> {gitStatus.branch || "detached/unknown"}</p>
                  <p><strong>Last commit:</strong> {gitStatus.last_commit || "none"}</p>
                  <p><strong>Status:</strong> {gitStatus.clean ? "Clean (up to date local)" : "Uncommitted changes"}{" "}
                    {gitStatus.ahead > 0 && <span class="badge">push required ({gitStatus.ahead})</span>}{" "}
                    {gitStatus.behind > 0 && <span class="badge">pull required ({gitStatus.behind})</span>}{" "}
                    {gitStatus.has_conflicts && <span class="badge placeholder">conflict</span>}
                  </p>
                  <div style={{ display: "flex", gap: ".5rem", flexWrap: "wrap" }}>
                    <button onClick={configureRemote}>Configure remote</button>
                    <button onClick={refreshGit}>Refresh</button>
                    <button onClick={() => api.gitFetch().then(refreshGit).catch((e) => setError(String(e)))}>Fetch</button>
                    <button onClick={doPull} disabled={loading}>Pull</button>
                    <button class="primary" onClick={doPush} disabled={loading || gitStatus.ahead === 0}>Push</button>
                  </div>
                </div>

                <div class="card">
                  <h3>Changed files</h3>
                  {gitStatus.changed_files.length === 0 ? (
                    <p class="status">No changes.</p>
                  ) : (
                    <table>
                      <thead><tr><th></th><th>Status</th><th>File</th><th></th></tr></thead>
                      <tbody>
                        {gitStatus.changed_files.map((f: any) => (
                          <tr key={f.path}>
                            <td>
                              <input type="checkbox" checked={gitSelected.includes(f.path)}
                                onChange={(e) => {
                                  const checked = (e.currentTarget as HTMLInputElement).checked
                                  setGitSelected(checked ? [...gitSelected, f.path] : gitSelected.filter((x) => x !== f.path))
                                }} style={{ width: "auto" }} />
                            </td>
                            <td>{f.status}{f.staged ? " (staged)" : ""}</td>
                            <td><code>{f.path}</code></td>
                            <td><button onClick={() => viewDiff(f.path)}>Diff</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <div style={{ marginTop: "1rem" }}>
                    <label>Commit message</label>
                    <input value={gitMessage} onInput={(e) => setGitMessage((e.currentTarget as HTMLInputElement).value)} placeholder="Describe your changes" />
                    <div style={{ marginTop: ".5rem" }}>
                      <button class="primary" onClick={doCommit} disabled={loading || gitSelected.length === 0}>Commit selected</button>{" "}
                      <button onClick={() => setGitSelected(gitStatus.changed_files.map((f: any) => f.path))}>Select all</button>{" "}
                      <button onClick={() => setGitSelected([])}>Clear</button>
                    </div>
                  </div>
                </div>

                {gitDiffFile && (
                  <div class="card">
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <h3>Diff: {gitDiffFile}</h3>
                      <button onClick={() => { setGitDiffFile(null); setGitDiffText("") }}>Close</button>
                    </div>
                    <pre style={{ whiteSpace: "pre-wrap", fontFamily: "var(--font-code)", fontSize: ".8rem", maxHeight: "50vh", overflow: "auto" }}>{gitDiffText || "(no diff)"}</pre>
                  </div>
                )}
              </>
            )}
          </div>
        )}

      </main>
    </div>
  )
}

export default App
