use crate::AppState;
use serde::Serialize;
use std::process::Command;
use tauri::State;

#[derive(Serialize, Clone)]
pub struct ChangedFile {
    pub path: String,
    pub status: String, // "modified", "added", "deleted", "renamed", "untracked"
    pub staged: bool,
}

#[derive(Serialize, Clone)]
pub struct GitStatus {
    pub is_repo: bool,
    pub root: String,
    pub remote_url: Option<String>,
    pub branch: Option<String>,
    pub last_commit: Option<String>,
    pub ahead: i32,
    pub behind: i32,
    pub has_conflicts: bool,
    pub changed_files: Vec<ChangedFile>,
    pub clean: bool,
}

fn root(state: &State<AppState>) -> Result<String, String> {
    state
        .portfolio_root
        .lock()
        .map_err(|e| e.to_string())?
        .clone()
        .ok_or("Portfolio root not set".into())
}

fn run_git(root: &str, args: &[&str]) -> Result<(i32, String, String), String> {
    let out = Command::new("git")
        .args(args)
        .current_dir(root)
        .output()
        .map_err(|e| format!("Failed to run git: {}", e))?;
    let code = out.status.code().unwrap_or(-1);
    let stdout = String::from_utf8_lossy(&out.stdout).to_string();
    let stderr = String::from_utf8_lossy(&out.stderr).to_string();
    Ok((code, stdout, stderr))
}

#[tauri::command]
pub fn git_status(state: State<AppState>) -> Result<GitStatus, String> {
    let _guard = state.git_lock.lock().map_err(|e| e.to_string())?;
    let root = root(&state)?;
    // is repo?
    let (code, _, _) = run_git(&root, &["rev-parse", "--is-inside-work-tree"])?;
    if code != 0 {
        return Ok(GitStatus {
            is_repo: false,
            root,
            remote_url: None,
            branch: None,
            last_commit: None,
            ahead: 0,
            behind: 0,
            has_conflicts: false,
            changed_files: vec![],
            clean: true,
        });
    }
    // remote
    let (_, remote_out, _) = run_git(&root, &["remote", "get-url", "origin"])?;
    let remote_url = if remote_out.trim().is_empty() { None } else { Some(remote_out.trim().to_string()) };
    // branch
    let (_, branch_out, _) = run_git(&root, &["branch", "--show-current"])?;
    let branch = if branch_out.trim().is_empty() { None } else { Some(branch_out.trim().to_string()) };
    // last commit
    let (_, log_out, _) = run_git(&root, &["log", "-1", "--format=%H %s"])?;
    let last_commit = if log_out.trim().is_empty() { None } else { Some(log_out.trim().to_string()) };
    // ahead/behind
    let mut ahead = 0;
    let mut behind = 0;
    if let Ok((code, out, _)) = run_git(&root, &["rev-list", "--left-right", "--count", "HEAD...@{u}"]) {
        if code == 0 {
            let parts: Vec<&str> = out.split_whitespace().collect();
            if parts.len() >= 2 {
                ahead = parts[0].parse().unwrap_or(0);
                behind = parts[1].parse().unwrap_or(0);
            }
        }
    }
    // status porcelain
    let (_, status_out, _) = run_git(&root, &["status", "--porcelain=v1"])?;
    let mut changed = vec![];
    let mut has_conflicts = false;
    for line in status_out.lines() {
        if line.len() < 4 {
            continue;
        }
        let xy = &line[..2];
        let path = line[3..].to_string();
        // conflict?
        if xy == "UU" || xy == "AA" || xy == "DD" {
            has_conflicts = true;
        }
        // staged if first char != ' ' and != '?'
        let staged = !xy.starts_with(' ') && !xy.starts_with('?');
        let status_str = match xy.trim() {
            "M" | " M" => "modified",
            "A" | " A" => "added",
            "D" | " D" => "deleted",
            "R" | " R" => "renamed",
            "??" => "untracked",
            "UU" => "conflict",
            _ => "modified",
        };
        changed.push(ChangedFile {
            path,
            status: status_str.to_string(),
            staged,
        });
    }
    let clean = changed.is_empty();
    Ok(GitStatus {
        is_repo: true,
        root,
        remote_url,
        branch,
        last_commit,
        ahead,
        behind,
        has_conflicts,
        changed_files: changed,
        clean,
    })
}

#[tauri::command]
pub fn git_init(state: State<AppState>) -> Result<String, String> {
    let _guard = state.git_lock.lock().map_err(|e| e.to_string())?;
    let root = root(&state)?;
    let (code, stdout, stderr) = run_git(&root, &["init", "-b", "main"])?;
    if code != 0 {
        // fallback without -b
        let (code2, stdout2, stderr2) = run_git(&root, &["init"])?;
        if code2 != 0 {
            return Err(format!("git init failed:\n{}\n{}", stdout2, stderr2));
        }
        return Ok(format!("{}\n{}", stdout2, stderr2));
    }
    Ok(format!("{}\n{}", stdout, stderr))
}

#[tauri::command]
pub fn git_set_remote(state: State<AppState>, url: String, overwrite: bool) -> Result<String, String> {
    let _guard = state.git_lock.lock().map_err(|e| e.to_string())?;
    let root = root(&state)?;
    // check existing
    let (_, existing, _) = run_git(&root, &["remote", "get-url", "origin"])?;
    let exists = !existing.trim().is_empty();
    if exists && !overwrite {
        return Err("Remote 'origin' already exists. Confirm overwrite.".into());
    }
    let args = if exists {
        vec!["remote", "set-url", "origin", url.as_str()]
    } else {
        vec!["remote", "add", "origin", url.as_str()]
    };
    let (code, stdout, stderr) = run_git(&root, &args)?;
    if code != 0 {
        return Err(format!("Failed to set remote:\n{}\n{}", stdout, stderr));
    }
    Ok(format!("{}\n{}", stdout, stderr))
}

#[tauri::command]
pub fn git_diff(state: State<AppState>, path: String) -> Result<String, String> {
    let _guard = state.git_lock.lock().map_err(|e| e.to_string())?;
    let root = root(&state)?;
    // unstaged + staged
    let (_, d1, _) = run_git(&root, &["diff", "--", path.as_str()])?;
    let (_, d2, _) = run_git(&root, &["diff", "--cached", "--", path.as_str()])?;
    Ok(format!("{}{}", d1, d2))
}

#[tauri::command]
pub fn git_add(state: State<AppState>, files: Vec<String>) -> Result<String, String> {
    let _guard = state.git_lock.lock().map_err(|e| e.to_string())?;
    let root = root(&state)?;
    if files.is_empty() {
        return Err("No files selected".into());
    }
    let mut args = vec!["add", "-A", "--"];
    for f in &files {
        args.push(f.as_str());
    }
    let (code, stdout, stderr) = run_git(&root, &args)?;
    if code != 0 {
        return Err(format!("git add failed:\n{}\n{}", stdout, stderr));
    }
    Ok(format!("{}\n{}", stdout, stderr))
}

#[tauri::command]
pub fn git_commit(state: State<AppState>, message: String, files: Vec<String>) -> Result<String, String> {
    let _guard = state.git_lock.lock().map_err(|e| e.to_string())?;
    let root = root(&state)?;
    if message.trim().is_empty() {
        return Err("Commit message is required".into());
    }
    if !files.is_empty() {
        let mut args = vec!["add", "-A", "--"];
        for f in &files {
            args.push(f.as_str());
        }
        let (code, stdout, stderr) = run_git(&root, &args)?;
        if code != 0 {
            return Err(format!("git add failed:\n{}\n{}", stdout, stderr));
        }
    }
    let commit_args = if files.is_empty() {
        vec!["commit", "-m", message.as_str()]
    } else {
        let mut v = vec!["commit", "-m", message.as_str(), "--"];
        for f in &files {
            v.push(f.as_str());
        }
        v
    };
    let (code, stdout, stderr) = run_git(&root, &commit_args)?;
    if code != 0 {
        return Err(format!("git commit failed:\n{}\n{}", stdout, stderr));
    }
    Ok(format!("{}\n{}", stdout, stderr))
}

#[tauri::command]
pub fn git_pull(state: State<AppState>) -> Result<String, String> {
    let _guard = state.git_lock.lock().map_err(|e| e.to_string())?;
    let root = root(&state)?;
    // check clean
    let (_, status_out, _) = run_git(&root, &["status", "--porcelain"])?;
    if !status_out.trim().is_empty() {
        return Err("Uncommitted changes detected. Commit or stash before pulling.".into());
    }
    let (code, stdout, stderr) = run_git(&root, &["pull", "--ff-only"])?;
    if code != 0 {
        return Err(format!("git pull failed:\n{}\n{}", stdout, stderr));
    }
    Ok(format!("{}\n{}", stdout, stderr))
}

#[tauri::command]
pub fn git_push(state: State<AppState>) -> Result<String, String> {
    let _guard = state.git_lock.lock().map_err(|e| e.to_string())?;
    let root = root(&state)?;
    let (code, stdout, stderr) = run_git(&root, &["push"])?;
    if code != 0 {
        return Err(format!("git push failed:\n{}\n{}", stdout, stderr));
    }
    Ok(format!("{}\n{}", stdout, stderr))
}

#[tauri::command]
pub fn git_fetch(state: State<AppState>) -> Result<String, String> {
    let _guard = state.git_lock.lock().map_err(|e| e.to_string())?;
    let root = root(&state)?;
    let (code, stdout, stderr) = run_git(&root, &["fetch", "--all", "--prune"])?;
    if code != 0 {
        return Err(format!("git fetch failed:\n{}\n{}", stdout, stderr));
    }
    Ok(format!("{}\n{}", stdout, stderr))
}
