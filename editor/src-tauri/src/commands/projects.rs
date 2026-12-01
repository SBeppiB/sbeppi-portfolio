use crate::{AppState, ProjectSummary};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::State;

#[derive(Serialize, Clone)]
pub struct ProjectDetail {
    pub slug: String,
    pub path: String,
    pub frontmatter_raw: String,
    pub body: String,
    pub content: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct ProjectLink {
    pub label: String,
    pub url: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct ProjectData {
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub category: String,
    #[serde(default)]
    pub status: String,
    #[serde(default)]
    pub contribution: String,
    #[serde(default)]
    pub implementation: String,
    #[serde(default)]
    pub tech: Vec<String>,
    #[serde(default)]
    pub featured: bool,
    #[serde(default)]
    pub flagship: bool,
    #[serde(default)]
    pub sample: bool,
    #[serde(default)]
    pub placeholder: bool,
    #[serde(default)]
    pub date: String,
    #[serde(default)]
    pub cover: String,
    #[serde(default)]
    pub demo: String,
    #[serde(default)]
    pub links: Vec<ProjectLink>,
    #[serde(flatten, default)]
    pub extra: serde_yaml::Mapping,
    #[serde(default, skip_serializing, skip_deserializing)]
    pub body: String,
}



fn split_frontmatter(content: &str) -> (String, String) {
    let trimmed = content.trim_start_matches('\u{feff}');
    if !trimmed.starts_with("---") {
        return (String::new(), content.to_string());
    }
    // find closing ---
    let rest = &trimmed[3..];
    // skip newline after opening
    let rest = rest.trim_start_matches(['\r', '\n']);
    if let Some(idx) = rest.find("\n---") {
        let fm = rest[..idx].to_string();
        let body = rest[idx + 4..].to_string();
        let body = body.trim_start_matches(['\r', '\n']).to_string();
        return (fm, body);
    }
    (String::new(), content.to_string())
}

fn yaml_str(v: &serde_yaml::Value, key: &str) -> String {
    v.get(key)
        .map(|x| match x {
            serde_yaml::Value::String(s) => s.clone(),
            serde_yaml::Value::Bool(b) => b.to_string(),
            serde_yaml::Value::Number(n) => n.to_string(),
            _ => String::new(),
        })
        .unwrap_or_default()
}

fn yaml_bool(v: &serde_yaml::Value, key: &str) -> bool {
    v.get(key).and_then(|x| x.as_bool()).unwrap_or(false)
}



#[tauri::command]
pub fn list_projects(state: State<AppState>) -> Result<Vec<ProjectSummary>, String> {
    let root = state
        .portfolio_root
        .lock()
        .map_err(|e| e.to_string())?
        .clone()
        .ok_or("Portfolio root not set")?;
    let dir = PathBuf::from(root).join("content").join("projects");
    if !dir.exists() {
        return Ok(vec![]);
    }
    let mut out = vec![];
    for entry in fs::read_dir(&dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path.extension().and_then(|s| s.to_str()) != Some("md") {
            continue;
        }
        let slug_name = path.file_stem().unwrap_or_default().to_string_lossy().to_string();
        if slug_name == "index" {
            continue;
        }
        let content = fs::read_to_string(&path).map_err(|e| e.to_string())?;
        let (fm_raw, _body) = split_frontmatter(&content);
        let fm: serde_yaml::Value = if fm_raw.trim().is_empty() {
            serde_yaml::Value::Null
        } else {
            serde_yaml::from_str(&fm_raw).unwrap_or(serde_yaml::Value::Null)
        };
        let title = {
            let t = yaml_str(&fm, "title");
            if t.is_empty() { slug_name.clone() } else { t }
        };
        let category = yaml_str(&fm, "category");
        let status = yaml_str(&fm, "status");
        let description = yaml_str(&fm, "description");
        let date = {
            let d = yaml_str(&fm, "date");
            if d.is_empty() { yaml_str(&fm, "published") } else { d }
        };
        let featured = yaml_bool(&fm, "featured");
        let flagship = yaml_bool(&fm, "flagship");
        let sample = yaml_bool(&fm, "sample");
        let placeholder = yaml_bool(&fm, "placeholder");
        let slug = format!("projects/{}", slug_name);
        let rel_path = format!("content/projects/{}.md", slug_name);
        out.push(ProjectSummary {
            slug,
            title,
            path: rel_path,
            category,
            status,
            description,
            featured,
            flagship,
            sample,
            placeholder,
            date,
        });
    }
    out.sort_by(|a, b| b.date.cmp(&a.date));
    Ok(out)
}

fn yaml_to_string(v: &serde_yaml::Value) -> String {
    match v {
        serde_yaml::Value::String(s) => s.clone(),
        serde_yaml::Value::Bool(b) => b.to_string(),
        serde_yaml::Value::Number(n) => n.to_string(),
        serde_yaml::Value::Null => String::new(),
        _ => String::new(),
    }
}

fn to_links_value(v: Option<&serde_yaml::Value>) -> Vec<ProjectLink> {
    let Some(v) = v else { return vec![] };
    if let Some(seq) = v.as_sequence() {
        return seq
            .iter()
            .filter_map(|item| {
                if let Some(s) = item.as_str() {
                    return Some(ProjectLink { label: s.to_string(), url: s.to_string() });
                }
                if let Some(m) = item.as_mapping() {
                    let label = m
                        .get(serde_yaml::Value::String("label".into()))
                        .or_else(|| m.get(serde_yaml::Value::String("name".into())))
                        .map(yaml_to_string)
                        .unwrap_or_else(|| "Link".to_string());
                    let url = m
                        .get(serde_yaml::Value::String("url".into()))
                        .or_else(|| m.get(serde_yaml::Value::String("href".into())))
                        .map(yaml_to_string)
                        .unwrap_or_default();
                    if url.is_empty() {
                        None
                    } else {
                        Some(ProjectLink { label, url })
                    }
                } else {
                    None
                }
            })
            .collect();
    }
    if let Some(m) = v.as_mapping() {
        return m
            .iter()
            .map(|(k, val)| ProjectLink {
                label: yaml_to_string(k),
                url: yaml_to_string(val),
            })
            .filter(|l| !l.url.is_empty())
            .collect();
    }
    vec![]
}

#[tauri::command]
pub fn parse_project_content(content: String) -> Result<ProjectData, String> {
    let (fm_raw, body) = split_frontmatter(&content);
    let mut data = ProjectData::default();
    data.body = body;
    if fm_raw.trim().is_empty() {
        return Ok(data);
    }
    let fm: serde_yaml::Value = serde_yaml::from_str(&fm_raw).map_err(|e| e.to_string())?;
    let Some(map) = fm.as_mapping() else {
        return Ok(data);
    };
    for (k, v) in map {
        let key = yaml_to_string(k);
        match key.as_str() {
            "title" => data.title = yaml_to_string(v),
            "description" => data.description = yaml_to_string(v),
            "category" => data.category = yaml_to_string(v),
            "status" => data.status = yaml_to_string(v),
            "contribution" => data.contribution = yaml_to_string(v),
            "implementation" => data.implementation = yaml_to_string(v),
            "tech" => {
                if let Some(seq) = v.as_sequence() {
                    data.tech = seq.iter().map(yaml_to_string).collect();
                }
            }
            "featured" => data.featured = v.as_bool().unwrap_or(false),
            "flagship" => data.flagship = v.as_bool().unwrap_or(false),
            "sample" => data.sample = v.as_bool().unwrap_or(false),
            "placeholder" => data.placeholder = v.as_bool().unwrap_or(false),
            "date" => data.date = yaml_to_string(v),
            "cover" => data.cover = yaml_to_string(v),
            "socialImage" => {
                if data.cover.is_empty() {
                    data.cover = yaml_to_string(v);
                }
            }
            "demo" => data.demo = yaml_to_string(v),
            "links" => data.links = to_links_value(Some(v)),
            _ => {
                data.extra.insert(k.clone(), v.clone());
            }
        }
    }
    Ok(data)
}

#[tauri::command]
pub fn serialize_project_content(data: ProjectData) -> Result<String, String> {
    let mut map = serde_yaml::Mapping::new();
    // Preserve a sensible, stable order of known fields.
    if !data.title.is_empty() { map.insert(serde_yaml::Value::String("title".into()), serde_yaml::Value::String(data.title.clone())); }
    if !data.description.is_empty() { map.insert(serde_yaml::Value::String("description".into()), serde_yaml::Value::String(data.description.clone())); }
    if !data.category.is_empty() { map.insert(serde_yaml::Value::String("category".into()), serde_yaml::Value::String(data.category.clone())); }
    if !data.status.is_empty() { map.insert(serde_yaml::Value::String("status".into()), serde_yaml::Value::String(data.status.clone())); }
    if !data.contribution.is_empty() { map.insert(serde_yaml::Value::String("contribution".into()), serde_yaml::Value::String(data.contribution.clone())); }
    if !data.implementation.is_empty() { map.insert(serde_yaml::Value::String("implementation".into()), serde_yaml::Value::String(data.implementation.clone())); }
    if !data.tech.is_empty() {
        let seq: Vec<serde_yaml::Value> = data.tech.iter().map(|t| serde_yaml::Value::String(t.clone())).collect();
        map.insert(serde_yaml::Value::String("tech".into()), serde_yaml::Value::Sequence(seq));
    }
    map.insert(serde_yaml::Value::String("featured".into()), serde_yaml::Value::Bool(data.featured));
    map.insert(serde_yaml::Value::String("flagship".into()), serde_yaml::Value::Bool(data.flagship));
    map.insert(serde_yaml::Value::String("sample".into()), serde_yaml::Value::Bool(data.sample));
    map.insert(serde_yaml::Value::String("placeholder".into()), serde_yaml::Value::Bool(data.placeholder));
    if !data.date.is_empty() { map.insert(serde_yaml::Value::String("date".into()), serde_yaml::Value::String(data.date.clone())); }
    if !data.cover.is_empty() { map.insert(serde_yaml::Value::String("cover".into()), serde_yaml::Value::String(data.cover.clone())); }
    if !data.demo.is_empty() { map.insert(serde_yaml::Value::String("demo".into()), serde_yaml::Value::String(data.demo.clone())); }
    if !data.links.is_empty() {
        let seq: Vec<serde_yaml::Value> = data
            .links
            .iter()
            .map(|l| {
                let mut m = serde_yaml::Mapping::new();
                m.insert(serde_yaml::Value::String("label".into()), serde_yaml::Value::String(l.label.clone()));
                m.insert(serde_yaml::Value::String("url".into()), serde_yaml::Value::String(l.url.clone()));
                serde_yaml::Value::Mapping(m)
            })
            .collect();
        map.insert(serde_yaml::Value::String("links".into()), serde_yaml::Value::Sequence(seq));
    }
    // merge unknown fields
    for (k, v) in &data.extra {
        map.insert(k.clone(), v.clone());
    }
    let yaml = serde_yaml::to_string(&serde_yaml::Value::Mapping(map)).map_err(|e| e.to_string())?;
    let yaml = yaml.trim_end_matches('\n').to_string();
    let body = data.body.trim_start_matches('\n').to_string();
    Ok(format!("---\n{}\n---\n\n{}\n", yaml, body))
}

#[tauri::command]
pub fn read_project(state: State<AppState>, relative: String) -> Result<ProjectDetail, String> {
    let root = state
        .portfolio_root
        .lock()
        .map_err(|e| e.to_string())?
        .clone()
        .ok_or("Portfolio root not set")?;
    let full = std::path::PathBuf::from(&root).join(&relative);
    // validate within root
    let canon_root = std::path::PathBuf::from(&root).canonicalize().map_err(|e| e.to_string())?;
    let canon_full = full.canonicalize().map_err(|e| e.to_string())?;
    if !canon_full.starts_with(&canon_root) {
        return Err("Path escapes portfolio root".into());
    }
    let content = fs::read_to_string(&full).map_err(|e| e.to_string())?;
    let (fm, body) = split_frontmatter(&content);
    let slug = relative
        .trim_start_matches("content/projects/")
        .trim_end_matches(".md")
        .to_string();
    let slug = format!("projects/{}", slug);
    Ok(ProjectDetail {
        slug,
        path: relative,
        frontmatter_raw: fm,
        body,
        content,
    })
}
