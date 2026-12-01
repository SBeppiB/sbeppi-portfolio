mod commands;

use commands::{files, git, media, preview, projects, settings};
use serde::Serialize;
use std::sync::Mutex;
use tauri::Manager;

pub struct AppState {
    pub portfolio_root: Mutex<Option<String>>,
    pub preview_child: std::sync::Arc<tokio::sync::Mutex<Option<tokio::process::Child>>>,
    pub preview_url: Mutex<Option<String>>,
    pub git_lock: Mutex<()>,
}

#[derive(Serialize, Clone)]
pub struct ProjectSummary {
    pub slug: String,
    pub title: String,
    pub path: String,
    pub category: String,
    pub status: String,
    pub description: String,
    pub featured: bool,
    pub flagship: bool,
    pub sample: bool,
    pub placeholder: bool,
    pub date: String,
}

#[derive(Serialize, Clone)]
pub struct MediaItem {
    pub relative_path: String,
    pub name: String,
    pub size: u64,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            portfolio_root: Mutex::new(None),
            preview_child: std::sync::Arc::new(tokio::sync::Mutex::new(None)),
            preview_url: Mutex::new(None),
            git_lock: Mutex::new(()),
        }
    }
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            settings::set_portfolio_root,
            settings::get_portfolio_root,
            settings::detect_portfolio_root,
            projects::list_projects,
            projects::read_project,
            projects::parse_project_content,
            projects::serialize_project_content,
            files::read_text_file,
            files::write_text_file,
            files::delete_file,
            files::list_pages,
            git::git_status,
            git::git_init,
            git::git_set_remote,
            git::git_diff,
            git::git_add,
            git::git_commit,
            git::git_pull,
            git::git_push,
            git::git_fetch,
            media::list_media,
            media::import_media,
            preview::start_preview,
            preview::stop_preview,
            preview::preview_status,
            preview::run_build,
        ])
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Destroyed = event {
                let state = window.state::<AppState>();
                let child = state.preview_child.clone();
                tauri::async_runtime::spawn(async move {
                    if let Some(mut c) = child.lock().await.take() {
                        let _ = c.kill().await;
                    }
                });
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
