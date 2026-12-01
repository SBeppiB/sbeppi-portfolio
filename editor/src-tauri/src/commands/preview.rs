use crate::AppState;
use std::process::Stdio;
use tauri::State;
use tokio::process::Command;

fn root(state: &State<AppState>) -> Result<String, String> {
    state
        .portfolio_root
        .lock()
        .map_err(|e| e.to_string())?
        .clone()
        .ok_or("Portfolio root not set".into())
}

#[tauri::command]
pub async fn start_preview(state: State<'_, AppState>, port: Option<u16>) -> Result<String, String> {
    // stop existing
    {
        let mut guard = state.preview_child.lock().await;
        if let Some(mut c) = guard.take() {
            let _ = c.kill().await;
        }
    }
    let root = root(&state)?;
    let port = port.unwrap_or(8080);
    let url = format!("http://localhost:{}", port);
    let mut cmd = if cfg!(target_os = "windows") {
        let mut c = Command::new("cmd");
        c.args(["/C", "npx", "quartz", "build", "--serve", "--port", &port.to_string()]);
        c
    } else {
        let mut c = Command::new("npx");
        c.args(["quartz", "build", "--serve", "--port", &port.to_string()]);
        c
    };
    cmd.current_dir(&root)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    let child = cmd.spawn().map_err(|e| e.to_string())?;
    *state.preview_child.lock().await = Some(child);
    *state.preview_url.lock().map_err(|e| e.to_string())? = Some(url.clone());
    Ok(url)
}

#[tauri::command]
pub async fn stop_preview(state: State<'_, AppState>) -> Result<(), String> {
    let mut guard = state.preview_child.lock().await;
    if let Some(mut c) = guard.take() {
        let _ = c.kill().await;
    }
    *state.preview_url.lock().map_err(|e| e.to_string())? = None;
    Ok(())
}

#[tauri::command]
pub fn preview_status(state: State<AppState>) -> Result<Option<String>, String> {
    Ok(state.preview_url.lock().map_err(|e| e.to_string())?.clone())
}

#[tauri::command]
pub async fn run_build(state: State<'_, AppState>) -> Result<String, String> {
    let root = root(&state)?;
    let output = if cfg!(target_os = "windows") {
        Command::new("cmd")
            .args(["/C", "npx", "quartz", "build"])
            .current_dir(&root)
            .output()
            .await
            .map_err(|e| e.to_string())?
    } else {
        Command::new("npx")
            .args(["quartz", "build"])
            .current_dir(&root)
            .output()
            .await
            .map_err(|e| e.to_string())?
    };
    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();
    if output.status.success() {
        Ok(format!("{}{}", stdout, stderr))
    } else {
        Err(format!("Build failed:\n{}\n{}", stdout, stderr))
    }
}
