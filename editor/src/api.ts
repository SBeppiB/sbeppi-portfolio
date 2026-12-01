import { invoke } from "@tauri-apps/api/core"

export const api = {
  setRoot: (path: string) => invoke<void>("set_portfolio_root", { path }),
  getRoot: () => invoke<string | null>("get_portfolio_root"),
  detectRoot: () => invoke<string | null>("detect_portfolio_root"),
  listProjects: () => invoke<any[]>("list_projects"),
  readProject: (relative: string) => invoke<any>("read_project", { relative }),
  parseProject: (content: string) => invoke<any>("parse_project_content", { content }),
  serializeProject: (data: any) => invoke<string>("serialize_project_content", { data }),
  readFile: (relative: string) => invoke<string>("read_text_file", { relative }),
  writeFile: (relative: string, content: string, backup = true) =>
    invoke<void>("write_text_file", { relative, content, backup }),
  deleteFile: (relative: string) => invoke<void>("delete_file", { relative }),
  listPages: () => invoke<string[]>("list_pages"),
  listMedia: () => invoke<any[]>("list_media"),
  importMedia: (targetDir?: string) =>
    invoke<string | null>("import_media", { targetDir }),
  startPreview: (port?: number) => invoke<string>("start_preview", { port }),
  stopPreview: () => invoke<void>("stop_preview"),
  previewStatus: () => invoke<string | null>("preview_status"),
  runBuild: () => invoke<string>("run_build"),
  gitStatus: () => invoke<any>("git_status"),
  gitInit: () => invoke<string>("git_init"),
  gitSetRemote: (url: string, overwrite: boolean) => invoke<string>("git_set_remote", { url, overwrite }),
  gitDiff: (path: string) => invoke<string>("git_diff", { path }),
  gitCommit: (message: string, files: string[]) => invoke<string>("git_commit", { message, files }),
  gitPull: () => invoke<string>("git_pull"),
  gitPush: () => invoke<string>("git_push"),
  gitFetch: () => invoke<string>("git_fetch"),
}
