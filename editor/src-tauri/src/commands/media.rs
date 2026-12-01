use crate::{AppState, MediaItem};
use std::fs;
use std::path::PathBuf;
use tauri::State;
use tauri_plugin_dialog::DialogExt;

const IMAGE_EXTS: &[&str] = &["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"];

fn root(state: &State<AppState>) -> Result<PathBuf, String> {
    let guard = state.portfolio_root.lock().map_err(|e| e.to_string())?;
    guard.as_ref().map(PathBuf::from).ok_or("Portfolio root not set".into())
}

#[tauri::command]
pub fn list_media(state: State<AppState>) -> Result<Vec<MediaItem>, String> {
    let r = root(&state)?;
    let mut out = vec![];
    // scan content/ and public/ for images
    for base_rel in ["content", "public"] {
        let base = r.join(base_rel);
        if !base.exists() {
            continue;
        }
        for entry in walkdir::WalkDir::new(&base).into_iter().filter_map(|e| e.ok()) {
            if !entry.file_type().is_file() {
                continue;
            }
            let ext = entry
                .path()
                .extension()
                .and_then(|s| s.to_str())
                .unwrap_or("")
                .to_lowercase();
            if !IMAGE_EXTS.contains(&ext.as_str()) {
                continue;
            }
            let rel = entry
                .path()
                .strip_prefix(&r)
                .map_err(|e| e.to_string())?
                .to_string_lossy()
                .replace('\\', "/");
            let meta = fs::metadata(entry.path()).map_err(|e| e.to_string())?;
            out.push(MediaItem {
                relative_path: rel.clone(),
                name: entry.file_name().to_string_lossy().to_string(),
                size: meta.len(),
            });
        }
    }
    out.sort_by(|a, b| a.relative_path.cmp(&b.relative_path));
    out.dedup_by(|a, b| a.relative_path == b.relative_path);
    Ok(out)
}

#[tauri::command]
pub async fn import_media(state: State<'_, AppState>, app: tauri::AppHandle, target_dir: Option<String>) -> Result<Option<String>, String> {
    let r = root(&state)?;
    let file = app.dialog().file().add_filter("Images", IMAGE_EXTS).blocking_pick_file();
    let Some(fp) = file else { return Ok(None) };
    let src = fp.into_path().map_err(|e| e.to_string())?;
    let dir_rel = target_dir.unwrap_or_else(|| "content/media".to_string());
    // validate target dir
    let full_dir = r.join(&dir_rel);
    // ensure within root
    if !full_dir.starts_with(&r) {
        return Err("Invalid target directory".into());
    }
    fs::create_dir_all(&full_dir).map_err(|e| e.to_string())?;
    let name = src.file_name().ok_or("No file name")?.to_string_lossy().to_string();
    let dest = full_dir.join(&name);
    fs::copy(&src, &dest).map_err(|e| e.to_string())?;
    let rel = dest.strip_prefix(&r).map_err(|e| e.to_string())?.to_string_lossy().replace('\\', "/");
    Ok(Some(rel))
}
