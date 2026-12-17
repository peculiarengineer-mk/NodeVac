use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{Instant, SystemTime, UNIX_EPOCH};

use jwalk::WalkDir;
use rayon::prelude::*;
use serde::{Deserialize, Serialize};

const DEFAULT_ROOT_CANDIDATES: &[&str] = &[
    "projects",
    "Projects",
    "Developer",
    "dev",
    "code",
    "workspace",
];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ProjectItem {
    pub id: String,
    pub name: String,
    pub project_path: String,
    pub node_modules_path: String,
    pub size_bytes: u64,
    pub file_count: u64,
    pub last_modified_ms: u64,
    pub age_days: u64,
    pub package_manager: String,
    pub has_lockfile: bool,
    pub is_worktree: bool,
    pub agent_active: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub agent_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub git_branch: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ScanSummary {
    pub root_path: String,
    pub projects: Vec<ProjectItem>,
    pub total_size_bytes: u64,
    pub scan_duration_ms: u64,
}

/// Returns existing default development directories under the user's home directory,
/// deduplicated by canonical path (important on case-insensitive filesystems).
/// Falls back to the home directory itself if none of the candidates exist.
pub fn get_default_roots() -> Vec<String> {
    let Some(home) = dirs::home_dir() else {
        return Vec::new();
    };

    let mut seen_canonical = HashSet::new();
    let mut roots = Vec::new();

    for candidate in DEFAULT_ROOT_CANDIDATES {
        let path = home.join(candidate);
        if path.is_dir() {
            let key = fs::canonicalize(&path).unwrap_or_else(|_| path.clone());
            if seen_canonical.insert(key) {
                roots.push(path.to_string_lossy().into_owned());
            }
        }
    }

    if roots.is_empty() && home.is_dir() {
        roots.push(home.to_string_lossy().into_owned());
    }

    roots
}

/// Scans `root_path` in parallel for `node_modules` directories without following symlinks,
/// pruning `.git` and nested `node_modules` directories.
pub fn scan_projects(root_path: String) -> Result<ScanSummary, String> {
    let started = Instant::now();
    let root = PathBuf::from(&root_path);

    if !root.exists() {
        return Err(format!("Root path does not exist: {root_path}"));
    }
    if !root.is_dir() {
        return Err(format!("Root path is not a directory: {root_path}"));
    }

    let mut node_modules_dirs: Vec<PathBuf> = Vec::new();

    let walker = WalkDir::new(&root)
        .follow_links(false)
        .skip_hidden(false)
        .process_read_dir(|_depth, _path, _read_dir_state, children| {
            for entry_res in children.iter_mut() {
                if let Ok(entry) = entry_res {
                    if entry.file_type.is_symlink() {
                        entry.read_children_path = None;
                    } else if entry.file_type.is_dir() {
                        let name = entry.file_name.to_string_lossy();
                        if name == ".git" || name == "node_modules" {
                            entry.read_children_path = None;
                        }
                    }
                }
            }
        });

    for entry in walker.into_iter().flatten() {
        if entry.depth() == 0 {
            continue;
        }
        if !entry.file_type.is_symlink()
            && entry.file_type.is_dir()
            && entry.file_name == "node_modules"
        {
            node_modules_dirs.push(entry.path());
        }
    }

    let now_ms = current_time_ms();

    let mut projects: Vec<ProjectItem> = node_modules_dirs
        .par_iter()
        .map(|nm_path| build_project_item(nm_path, now_ms))
        .collect();

    projects.sort_by(|a, b| {
        b.size_bytes
            .cmp(&a.size_bytes)
            .then_with(|| a.name.cmp(&b.name))
    });

    let total_size_bytes = projects.iter().map(|p| p.size_bytes).sum();
    let scan_duration_ms = started.elapsed().as_millis() as u64;

    Ok(ScanSummary {
        root_path,
        projects,
        total_size_bytes,
        scan_duration_ms,
    })
}

fn build_project_item(nm_path: &Path, now_ms: u64) -> ProjectItem {
    let (size_bytes, file_count) = compute_dir_stats(nm_path);
    let project_path = nm_path.parent().unwrap_or(nm_path);
    let name = project_path
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .filter(|n| !n.is_empty())
        .unwrap_or_else(|| "unknown".to_string());

    let (package_manager, has_lockfile) = detect_package_manager(project_path);
    let (last_modified_ms, age_days) = detect_last_modified(project_path, nm_path, now_ms);
    let (is_worktree, agent_active, agent_name, git_branch) =
        detect_git_and_agent_info(project_path, now_ms);

    let nm_str = nm_path.to_string_lossy().into_owned();
    let project_str = project_path.to_string_lossy().into_owned();

    ProjectItem {
        id: nm_str.clone(),
        name,
        project_path: project_str,
        node_modules_path: nm_str,
        size_bytes,
        file_count,
        last_modified_ms,
        age_days,
        package_manager: package_manager.to_string(),
        has_lockfile,
        is_worktree,
        agent_active,
        agent_name,
        git_branch,
    }
}

/// Computes `(size_bytes, file_count)` for a directory in parallel using `symlink_metadata`,
/// strictly avoiding following symlinks.
pub fn compute_dir_stats(dir: &Path) -> (u64, u64) {
    let Ok(read_dir) = fs::read_dir(dir) else {
        return (0, 0);
    };

    let entries: Vec<PathBuf> = read_dir.flatten().map(|e| e.path()).collect();

    entries
        .par_iter()
        .map(|path| {
            let Ok(meta) = fs::symlink_metadata(path) else {
                return (0u64, 0u64);
            };
            let ft = meta.file_type();
            if ft.is_symlink() {
                (0, 0)
            } else if ft.is_file() {
                (meta.len(), 1)
            } else if ft.is_dir() {
                compute_dir_stats(path)
            } else {
                (0, 0)
            }
        })
        .reduce(|| (0u64, 0u64), |a, b| (a.0 + b.0, a.1 + b.1))
}

/// Detects the package manager and lockfile presence for a project directory.
pub fn detect_package_manager(project_path: &Path) -> (&'static str, bool) {
    if project_path.join("pnpm-lock.yaml").is_file() {
        ("pnpm", true)
    } else if project_path.join("yarn.lock").is_file() {
        ("yarn", true)
    } else if project_path.join("package-lock.json").is_file() {
        ("npm", true)
    } else if project_path.join("bun.lockb").is_file() || project_path.join("bun.lock").is_file() {
        ("bun", true)
    } else {
        ("none", false)
    }
}

const SOURCE_DIR_CANDIDATES: &[&str] = &["src", "app", "pages", "lib"];
const AGENT_ACTIVE_WINDOW_MS: u64 = 15 * 60 * 1000;

fn resolve_git_dir(project_path: &Path) -> Option<PathBuf> {
    let dot_git = project_path.join(".git");
    if dot_git.is_dir() {
        return Some(dot_git);
    }
    if dot_git.is_file() {
        let content = fs::read_to_string(&dot_git).ok()?;
        for line in content.lines() {
            if let Some(rest) = line.trim().strip_prefix("gitdir:") {
                let raw = rest.trim();
                if !raw.is_empty() {
                    let git_path = PathBuf::from(raw);
                    return Some(if git_path.is_absolute() {
                        git_path
                    } else {
                        project_path.join(git_path)
                    });
                }
            }
        }
    }
    None
}

fn dir_or_children_max_mtime_ms(dir: &Path) -> Option<u64> {
    let mut max_ms = file_mtime_ms(dir);
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            if let Some(ms) = file_mtime_ms(&entry.path()) {
                max_ms = Some(max_ms.map_or(ms, |cur| cur.max(ms)));
            }
        }
    }
    max_ms
}

fn is_recently_modified(path: &Path, now_ms: u64) -> bool {
    let mtime_ms = if path.is_dir() {
        dir_or_children_max_mtime_ms(path)
    } else {
        file_mtime_ms(path)
    };
    mtime_ms.is_some_and(|ms| now_ms.saturating_sub(ms) <= AGENT_ACTIVE_WINDOW_MS)
}

/// Detects git worktree status, current branch, and active AI agent / git lock indicators.
pub fn detect_git_and_agent_info(
    project_path: &Path,
    now_ms: u64,
) -> (bool, bool, Option<String>, Option<String>) {
    let dot_git = project_path.join(".git");
    let is_worktree = dot_git.is_file();
    let git_dir = resolve_git_dir(project_path);

    let git_branch = git_dir.as_ref().and_then(|dir| {
        let head_content = fs::read_to_string(dir.join("HEAD")).ok()?;
        let branch = head_content.trim().strip_prefix("ref: refs/heads/")?;
        if branch.is_empty() {
            None
        } else {
            Some(branch.to_string())
        }
    });

    let has_index_lock = git_dir
        .as_ref()
        .is_some_and(|dir| dir.join("index.lock").exists());

    let (agent_active, agent_name) = if has_index_lock {
        (true, Some("Git / Agent lock".to_string()))
    } else if project_path.join(".herdr").exists()
        && is_recently_modified(&project_path.join(".herdr"), now_ms)
    {
        (true, Some("Herdr".to_string()))
    } else if project_path.join(".claude").exists()
        && is_recently_modified(&project_path.join(".claude"), now_ms)
    {
        (true, Some("Claude Code".to_string()))
    } else if project_path.join(".codex").exists()
        && is_recently_modified(&project_path.join(".codex"), now_ms)
    {
        (true, Some("Codex".to_string()))
    } else if project_path.join(".cursor").exists()
        && is_recently_modified(&project_path.join(".cursor"), now_ms)
    {
        (true, Some("Cursor".to_string()))
    } else {
        (false, None)
    };

    (is_worktree, agent_active, agent_name, git_branch)
}

fn detect_last_modified(project_path: &Path, nm_path: &Path, now_ms: u64) -> (u64, u64) {
    let mut freshest: Option<u64> = file_mtime_ms(&project_path.join("package.json"));

    if let Some(git_dir) = resolve_git_dir(project_path) {
        for rel in ["HEAD", "index", "logs/HEAD"] {
            if let Some(ms) = file_mtime_ms(&git_dir.join(rel)) {
                freshest = Some(freshest.map_or(ms, |cur| cur.max(ms)));
            }
        }
    }

    for dir_name in SOURCE_DIR_CANDIDATES {
        let src_dir = project_path.join(dir_name);
        if src_dir.is_dir() {
            if let Some(ms) = dir_or_children_max_mtime_ms(&src_dir) {
                freshest = Some(freshest.map_or(ms, |cur| cur.max(ms)));
            }
        }
    }

    let mtime_ms = freshest
        .or_else(|| {
            let p_ms = file_mtime_ms(project_path);
            let nm_ms = file_mtime_ms(nm_path);
            match (p_ms, nm_ms) {
                (Some(a), Some(b)) => Some(a.max(b)),
                (Some(a), None) => Some(a),
                (None, Some(b)) => Some(b),
                (None, None) => None,
            }
        })
        .unwrap_or(0);

    let age_days = if mtime_ms == 0 {
        0
    } else {
        now_ms.saturating_sub(mtime_ms) / 86_400_000
    };

    (mtime_ms, age_days)
}

fn file_mtime_ms(path: &Path) -> Option<u64> {
    let meta = fs::symlink_metadata(path).ok()?;
    let modified = meta.modified().ok()?;
    let duration = modified.duration_since(UNIX_EPOCH).ok()?;
    Some(duration.as_millis() as u64)
}

fn current_time_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs::File;
    use std::io::Write;
    use tempfile::tempdir;

    fn write_bytes(path: &Path, bytes: &[u8]) {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).unwrap();
        }
        let mut f = File::create(path).unwrap();
        f.write_all(bytes).unwrap();
    }

    #[test]
    fn test_detect_package_manager_lockfiles() {
        let dir = tempdir().unwrap();

        let p_pnpm = dir.path().join("app-pnpm");
        write_bytes(&p_pnpm.join("pnpm-lock.yaml"), b"lockfileVersion: 9");
        assert_eq!(detect_package_manager(&p_pnpm), ("pnpm", true));

        let p_yarn = dir.path().join("app-yarn");
        write_bytes(&p_yarn.join("yarn.lock"), b"# yarn lockfile");
        assert_eq!(detect_package_manager(&p_yarn), ("yarn", true));

        let p_npm = dir.path().join("app-npm");
        write_bytes(&p_npm.join("package-lock.json"), b"{}");
        assert_eq!(detect_package_manager(&p_npm), ("npm", true));

        let p_bun_bin = dir.path().join("app-bun-bin");
        write_bytes(&p_bun_bin.join("bun.lockb"), b"bun");
        assert_eq!(detect_package_manager(&p_bun_bin), ("bun", true));

        let p_bun_txt = dir.path().join("app-bun-txt");
        write_bytes(&p_bun_txt.join("bun.lock"), b"{}");
        assert_eq!(detect_package_manager(&p_bun_txt), ("bun", true));

        let p_none = dir.path().join("app-none");
        fs::create_dir_all(&p_none).unwrap();
        assert_eq!(detect_package_manager(&p_none), ("none", false));
    }

    #[test]
    fn test_scan_prunes_nested_node_modules_and_skips_git() {
        let root = tempdir().unwrap();

        // Project A with nested node_modules inside node_modules
        let proj_a = root.path().join("alpha");
        write_bytes(&proj_a.join("package.json"), br#"{"name":"alpha"}"#);
        write_bytes(&proj_a.join("package-lock.json"), b"{}");
        write_bytes(&proj_a.join("node_modules/pkg/index.js"), &[b'a'; 100]);
        write_bytes(
            &proj_a.join("node_modules/pkg/node_modules/nested/index.js"),
            &[b'b'; 50],
        );

        // .git directory containing a fake node_modules that must be skipped
        write_bytes(
            &root.path().join(".git/node_modules/ignored.js"),
            &[b'x'; 200],
        );

        // Project B (larger)
        let proj_b = root.path().join("beta");
        write_bytes(&proj_b.join("yarn.lock"), b"");
        write_bytes(&proj_b.join("node_modules/big/data.bin"), &[b'z'; 500]);

        let summary = scan_projects(root.path().to_string_lossy().into_owned()).unwrap();

        assert_eq!(summary.projects.len(), 2);
        // Sorted by size_bytes descending
        assert_eq!(summary.projects[0].name, "beta");
        assert_eq!(summary.projects[0].size_bytes, 500);
        assert_eq!(summary.projects[0].file_count, 1);
        assert_eq!(summary.projects[0].package_manager, "yarn");
        assert!(summary.projects[0].has_lockfile);

        assert_eq!(summary.projects[1].name, "alpha");
        assert_eq!(summary.projects[1].size_bytes, 150);
        assert_eq!(summary.projects[1].file_count, 2);
        assert_eq!(summary.projects[1].package_manager, "npm");
        assert!(summary.projects[1].has_lockfile);

        assert_eq!(summary.total_size_bytes, 650);

        // Verify camelCase serialization
        let json = serde_json::to_value(&summary).unwrap();
        assert!(json.get("rootPath").is_some());
        assert!(json.get("totalSizeBytes").is_some());
        assert!(json.get("scanDurationMs").is_some());
        let first = &json["projects"][0];
        assert!(first.get("projectPath").is_some());
        assert!(first.get("nodeModulesPath").is_some());
        assert!(first.get("sizeBytes").is_some());
        assert!(first.get("fileCount").is_some());
        assert!(first.get("lastModifiedMs").is_some());
        assert!(first.get("ageDays").is_some());
        assert!(first.get("packageManager").is_some());
        assert!(first.get("hasLockfile").is_some());
        assert!(first.get("isWorktree").is_some());
        assert!(first.get("agentActive").is_some());
        assert!(first.get("agentName").is_none());
        assert!(first.get("gitBranch").is_none());
    }

    #[cfg(unix)]
    #[test]
    fn test_symlink_safety_does_not_follow_symlinks() {
        use std::os::unix::fs::symlink;

        let root = tempdir().unwrap();
        let outside = tempdir().unwrap();

        // Large external file outside the scanned project
        let external_file = outside.path().join("huge.bin");
        write_bytes(&external_file, &[0u8; 4096]);

        let proj = root.path().join("sym-app");
        let nm = proj.join("node_modules");
        write_bytes(&nm.join("real.js"), &[b'1'; 42]);

        // Symlink to external file + cyclic symlink to parent directory
        symlink(&external_file, nm.join("linked.bin")).unwrap();
        symlink(&proj, nm.join("cycle")).unwrap();

        // Symlinked directory named node_modules should NOT be reported as a project
        let fake_proj = root.path().join("linked-proj");
        fs::create_dir_all(&fake_proj).unwrap();
        symlink(&nm, fake_proj.join("node_modules")).unwrap();

        let summary = scan_projects(root.path().to_string_lossy().into_owned()).unwrap();

        assert_eq!(summary.projects.len(), 1);
        assert_eq!(summary.projects[0].name, "sym-app");
        assert_eq!(summary.projects[0].size_bytes, 42);
        assert_eq!(summary.projects[0].file_count, 1);
    }

    #[test]
    fn test_scan_nonexistent_root_returns_err() {
        let res = scan_projects("/nonexistent/path/for/nodevac/test".to_string());
        assert!(res.is_err());
    }

    #[test]
    fn test_freshest_mtime_prevents_false_staleness() {
        use std::time::Duration;

        let dir = tempdir().unwrap();
        let proj = dir.path().join("active-app");
        let nm = proj.join("node_modules");
        fs::create_dir_all(&nm).unwrap();

        // Create an old package.json (60 days ago)
        let pkg_path = proj.join("package.json");
        write_bytes(&pkg_path, br#"{"name":"active-app"}"#);
        let old_time = SystemTime::now() - Duration::from_secs(60 * 86_400);
        File::options()
            .write(true)
            .open(&pkg_path)
            .unwrap()
            .set_modified(old_time)
            .unwrap();

        let now_ms = current_time_ms();
        let (_, age_only_pkg) = detect_last_modified(&proj, &nm, now_ms);
        assert!(
            age_only_pkg >= 59,
            "expected old package.json alone to look stale, got {age_only_pkg} days"
        );

        // Touching src/ should make the project fresh (0 days old)
        write_bytes(&proj.join("src/index.ts"), b"export const x = 1;");
        let (_, age_with_src) = detect_last_modified(&proj, &nm, now_ms);
        assert_eq!(age_with_src, 0);

        // Remove src/ and touch .git/index instead -> still fresh
        fs::remove_dir_all(proj.join("src")).unwrap();
        write_bytes(&proj.join(".git/index"), b"DIRC");
        let (_, age_with_git_index) = detect_last_modified(&proj, &nm, now_ms);
        assert_eq!(age_with_git_index, 0);
    }

    #[test]
    fn test_worktree_detection_and_branch_parsing() {
        let dir = tempdir().unwrap();
        let real_git_dir = dir.path().join("main-repo/.git/worktrees/feat-x");
        write_bytes(&real_git_dir.join("HEAD"), b"ref: refs/heads/feat/worktree-ui\n");

        let wt = dir.path().join("wt-app");
        fs::create_dir_all(&wt).unwrap();
        write_bytes(
            &wt.join(".git"),
            format!("gitdir: {}\n", real_git_dir.display()).as_bytes(),
        );

        let now_ms = current_time_ms();
        let (is_worktree, agent_active, agent_name, git_branch) =
            detect_git_and_agent_info(&wt, now_ms);

        assert!(is_worktree);
        assert!(!agent_active);
        assert_eq!(agent_name, None);
        assert_eq!(git_branch.as_deref(), Some("feat/worktree-ui"));
    }

    #[test]
    fn test_git_index_lock_and_agent_indicators_and_serialization() {
        let root = tempdir().unwrap();
        let proj = root.path().join("locked-app");
        write_bytes(&proj.join("package.json"), br#"{"name":"locked-app"}"#);
        write_bytes(&proj.join("node_modules/pkg/index.js"), b"module.exports={};");
        write_bytes(&proj.join(".git/HEAD"), b"ref: refs/heads/main\n");
        write_bytes(&proj.join(".git/index.lock"), b"");

        let summary = scan_projects(root.path().to_string_lossy().into_owned()).unwrap();
        assert_eq!(summary.projects.len(), 1);
        let item = &summary.projects[0];
        assert!(!item.is_worktree);
        assert!(item.agent_active);
        assert_eq!(item.agent_name.as_deref(), Some("Git / Agent lock"));
        assert_eq!(item.git_branch.as_deref(), Some("main"));

        let json = serde_json::to_value(item).unwrap();
        assert_eq!(json["isWorktree"], serde_json::json!(false));
        assert_eq!(json["agentActive"], serde_json::json!(true));
        assert_eq!(json["agentName"], serde_json::json!("Git / Agent lock"));
        assert_eq!(json["gitBranch"], serde_json::json!("main"));

        // Verify .herdr indicator when index.lock is removed
        fs::remove_file(proj.join(".git/index.lock")).unwrap();
        write_bytes(&proj.join(".herdr/session"), b"active");
        let now_ms = current_time_ms();
        let (_, agent_active, agent_name, _) = detect_git_and_agent_info(&proj, now_ms);
        assert!(agent_active);
        assert_eq!(agent_name.as_deref(), Some("Herdr"));
    }
}
