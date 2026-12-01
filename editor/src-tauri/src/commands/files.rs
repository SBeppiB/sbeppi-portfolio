use crate::AppState;
use std::fs;
use std::path::{Path, PathBuf};
use tauri::State;

fn root(state: &State<AppState>) -> Result<PathBuf, String> {
    let guard = state.portfolio_root.lock().map_err(|e| e.to_string())?;
    let r = guard.as_ref().ok_or("Portfolio root not set")?;
    Ok(PathBuf::from(r))
}

fn safe_join(root: &Path, relative: &str) -> Result<PathBuf, String> {
    if relative.is_empty() {
        return Err("Empty path".into());
    }
    let rel = Path::new(relative);
    if rel.is_absolute() {
        return Err("Absolute paths are not allowed".into());
    }
    for comp in rel.components() {
        match comp {
            std::path::Component::ParentDir => return Err("Path traversal not allowed".into()),
            std::path::Component::RootDir => return Err("Invalid path".into()),
            _ => {}
        }
    }
    let full = root.join(rel);
    // canonicalize existing parent to prevent symlink escape
    if let Some(parent) = full.parent() {
        if parent.exists() {
            let canon_parent = parent.canonicalize().map_err(|e| e.to_string())?;
            let canon_root = root.canonicalize().map_err(|e| e.to_string())?;
            if !canon_parent.starts_with(&canon_root) {
                return Err("Path escapes portfolio root".into());
            }
        }
    }
    Ok(full)
}

#[tauri::command]
pub fn read_text_file(state: State<AppState>, relative: String) -> Result<String, String> {
    let r = root(&state)?;
    let full = safe_join(&r, &relative)?;
    fs::read_to_string(&full).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn write_text_file(state: State<AppState>, relative: String, content: String, backup: bool) -> Result<(), String> {
    let r = root(&state)?;
    let full = safe_join(&r, &relative)?;
    if let Some(parent) = full.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    if backup && full.exists() {
        let backup_dir = r.join(".editor-backups");
        fs::create_dir_all(&backup_dir).map_err(|e| e.to_string())?;
        let ts = chrono::Utc::now().format("%Y%m%dT%H%M%S%.3fZ").to_string();
        let name = full.file_name().unwrap_or_default().to_string_lossy();
        let backup_path = backup_dir.join(format!("{}_{}", ts, name));
        fs::copy(&full, &backup_path).map_err(|e| e.to_string())?;
    }
    fs::write(&full, content).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_file(state: State<AppState>, relative: String) -> Result<(), String> {
    let r = root(&state)?;
    let full = safe_join(&r, &relative)?;
    if full.is_dir() {
        fs::remove_dir_all(&full).map_err(|e| e.to_string())
    } else {
        fs::remove_file(&full).map_err(|e| e.to_string())
    }
}

#[tauri::command]
pub fn list_pages() -> Result<Vec<String>, String> {
    Ok(vec![
        "index".into(),
        "about".into(),
        "writing".into(),
        "game-design".into(),
        "animation-art".into(),
        "skills".into(),
        "contact".into(),
    ])
}
