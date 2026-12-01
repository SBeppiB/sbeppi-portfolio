use crate::AppState;
use std::path::PathBuf;
use tauri::State;

fn validate_root(path: &str) -> Result<PathBuf, String> {
    let p = PathBuf::from(path);
    if !p.exists() || !p.is_dir() {
        return Err("Portfolio folder does not exist".into());
    }
    // Require a Quartz portfolio layout.
    if !p.join("content").is_dir() || !p.join("quartz.config.yaml").is_file() {
        return Err("Folder does not look like an SBeppi Quartz portfolio (missing content/ or quartz.config.yaml)".into());
    }
    Ok(p)
}

#[tauri::command]
pub fn set_portfolio_root(state: State<AppState>, path: String) -> Result<(), String> {
    let p = validate_root(&path)?;
    let canonical = p.canonicalize().map_err(|e| e.to_string())?;
    *state.portfolio_root.lock().map_err(|e| e.to_string())? = Some(canonical.to_string_lossy().to_string());
    Ok(())
}

#[tauri::command]
pub fn get_portfolio_root(state: State<AppState>) -> Result<Option<String>, String> {
    Ok(state.portfolio_root.lock().map_err(|e| e.to_string())?.clone())
}

#[tauri::command]
pub fn detect_portfolio_root(state: State<AppState>) -> Result<Option<String>, String> {
    // Default: parent of the editor executable's working directory? Use current dir parent.
    let cwd = std::env::current_dir().map_err(|e| e.to_string())?;
    // editor lives in <portfolio>/editor, so parent is portfolio root candidate
    if let Some(parent) = cwd.parent() {
        if validate_root(parent.to_string_lossy().as_ref()).is_ok() {
            let canonical = parent.canonicalize().map_err(|e| e.to_string())?;
            *state.portfolio_root.lock().map_err(|e| e.to_string())? = Some(canonical.to_string_lossy().to_string());
            return Ok(Some(canonical.to_string_lossy().to_string()));
        }
    }
    Ok(None)
}
