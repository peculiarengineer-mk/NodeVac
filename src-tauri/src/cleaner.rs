use std::ffi::OsStr;
use std::fs;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::scanner::compute_dir_stats;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct CleanItemResult {
    pub path: String,
    pub success: bool,
    pub freed_bytes: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct CleanResult {
    pub results: Vec<CleanItemResult>,
    pub total_freed_bytes: u64,
    pub success_count: usize,
    pub failed_count: usize,
}

/// Validates and deletes each `node_modules` directory in `paths`.
/// When `permanent` is false, moves directories to the OS Trash / Recycle Bin.
/// When `permanent` is true, permanently removes directories with `remove_dir_all`.
pub fn clean_projects(paths: Vec<String>, permanent: bool) -> Result<CleanResult, String> {
    let mut results = Vec::with_capacity(paths.len());
    let mut total_freed_bytes: u64 = 0;
    let mut success_count: usize = 0;
    let mut failed_count: usize = 0;

    for raw_path in paths {
        match clean_single(&raw_path, permanent) {
            Ok(freed) => {
                total_freed_bytes += freed;
                success_count += 1;
                results.push(CleanItemResult {
                    path: raw_path,
                    success: true,
                    freed_bytes: freed,
                    error: None,
                });
            }
            Err(err) => {
                failed_count += 1;
                results.push(CleanItemResult {
                    path: raw_path,
                    success: false,
                    freed_bytes: 0,
                    error: Some(err),
                });
            }
        }
    }

    Ok(CleanResult {
        results,
        total_freed_bytes,
        success_count,
        failed_count,
    })
}

fn clean_single(raw_path: &str, permanent: bool) -> Result<u64, String> {
    let canonical = validate_node_modules_path(raw_path)?;
    let (freed_bytes, _) = compute_dir_stats(&canonical);

    if permanent {
        fs::remove_dir_all(&canonical)
            .map_err(|e| format!("Failed to permanently delete {}: {e}", canonical.display()))?;
    } else {
        trash::delete(&canonical)
            .map_err(|e| format!("Failed to move {} to trash: {e}", canonical.display()))?;
    }

    Ok(freed_bytes)
}

/// Strictly validates that `raw_path` points to an existing, non-symlink `node_modules`
/// directory that is not a critical OS system path.
pub fn validate_node_modules_path(raw_path: &str) -> Result<PathBuf, String> {
    let trimmed = raw_path.trim();
    if trimmed.is_empty() {
        return Err("Path cannot be empty".to_string());
    }

    let raw = Path::new(trimmed);
    if is_critical_system_path(raw) {
        return Err(format!(
            "Refusing to delete critical system path: {trimmed}"
        ));
    }

    let meta = fs::symlink_metadata(raw)
        .map_err(|e| format!("Path does not exist or cannot be accessed ({trimmed}): {e}"))?;

    if meta.file_type().is_symlink() {
        return Err(format!(
            "Refusing to delete symlinked node_modules path: {trimmed}"
        ));
    }

    if !meta.is_dir() {
        return Err(format!("Path is not a directory: {trimmed}"));
    }

    let canonical = fs::canonicalize(raw)
        .map_err(|e| format!("Failed to canonicalize path ({trimmed}): {e}"))?;

    if !canonical.is_dir() {
        return Err(format!(
            "Canonical path is not a directory: {}",
            canonical.display()
        ));
    }

    if canonical.file_name() != Some(OsStr::new("node_modules")) {
        return Err(format!(
            "Refusing to delete directory whose basename is not 'node_modules': {}",
            canonical.display()
        ));
    }

    if is_critical_system_path(&canonical) {
        return Err(format!(
            "Refusing to delete critical system path: {}",
            canonical.display()
        ));
    }

    Ok(canonical)
}

/// Checks whether `path` is a critical OS system path or located inside a protected
/// OS system directory.
pub fn is_critical_system_path(path: &Path) -> bool {
    let raw = path.to_string_lossy();
    let normalized = raw.replace('\\', "/");
    let trimmed = if normalized.len() > 1 {
        normalized.trim_end_matches('/')
    } else {
        normalized.as_str()
    };

    if trimmed.is_empty() || trimmed == "/" {
        return true;
    }

    // Exact Unix top-level system paths
    const EXACT_UNIX_CRITICAL: &[&str] = &[
        "/",
        "/System",
        "/Library",
        "/usr",
        "/bin",
        "/sbin",
        "/etc",
        "/var",
        "/private",
        "/private/etc",
        "/private/var",
        "/proc",
        "/sys",
        "/dev",
        "/boot",
        "/root",
        "/cores",
        "/Applications",
        "/opt",
        "/Volumes",
    ];
    if EXACT_UNIX_CRITICAL.contains(&trimmed) {
        return true;
    }

    // Protected Unix prefixes: reject anything inside these directories
    const UNIX_PROTECTED_PREFIXES: &[&str] = &[
        "/System/",
        "/Library/",
        "/usr/",
        "/bin/",
        "/sbin/",
        "/etc/",
        "/private/etc/",
        "/proc/",
        "/sys/",
        "/dev/",
        "/boot/",
        "/root/",
        "/cores/",
    ];
    if UNIX_PROTECTED_PREFIXES
        .iter()
        .any(|prefix| trimmed.starts_with(prefix))
    {
        return true;
    }

    // Block /var and /private/var except user temp directories (/var/folders, /var/tmp)
    if let Some(rest) = trimmed
        .strip_prefix("/private/var/")
        .or_else(|| trimmed.strip_prefix("/var/"))
    {
        let allowed_temp = rest.starts_with("folders/") || rest.starts_with("tmp/");
        if !allowed_temp {
            return true;
        }
    }

    // Windows critical paths (case-insensitive)
    let lower = trimmed.to_ascii_lowercase();
    const WINDOWS_EXACT_CRITICAL: &[&str] = &[
        "c:",
        "c:/",
        "c:/windows",
        "c:/program files",
        "c:/program files (x86)",
        "c:/programdata",
        "c:/system volume information",
    ];
    if WINDOWS_EXACT_CRITICAL.contains(&lower.as_str()) {
        return true;
    }

    const WINDOWS_PROTECTED_PREFIXES: &[&str] = &[
        "c:/windows/",
        "c:/program files/",
        "c:/program files (x86)/",
        "c:/programdata/",
        "c:/system volume information/",
    ];
    if WINDOWS_PROTECTED_PREFIXES
        .iter()
        .any(|prefix| lower.starts_with(prefix))
    {
        return true;
    }

    false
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
    fn test_rejects_non_node_modules_directory() {
        let dir = tempdir().unwrap();
        let src_dir = dir.path().join("src");
        fs::create_dir_all(&src_dir).unwrap();

        let err = validate_node_modules_path(&src_dir.to_string_lossy()).unwrap_err();
        assert!(err.contains("node_modules"));
    }

    #[test]
    fn test_rejects_critical_system_paths() {
        for critical in [
            "/",
            "/System",
            "/System/Library/node_modules",
            "/Library/node_modules",
            "/usr/local/node_modules",
            "/bin/node_modules",
            "/sbin/node_modules",
            "/etc/node_modules",
            "/var",
            "/var/node_modules",
            "/private/etc/node_modules",
            "/private/var",
            "/private/var/node_modules",
            "C:\\Windows",
            "C:\\Windows\\System32\\node_modules",
            "C:\\Program Files\\node_modules",
        ] {
            assert!(
                is_critical_system_path(Path::new(critical)),
                "Expected critical system path to be rejected: {critical}"
            );
            assert!(validate_node_modules_path(critical).is_err());
        }
    }

    #[cfg(unix)]
    #[test]
    fn test_rejects_symlink_named_node_modules() {
        use std::os::unix::fs::symlink;

        let dir = tempdir().unwrap();
        let real_dir = dir.path().join("important_data");
        write_bytes(&real_dir.join("keep.txt"), b"do not delete");

        let link = dir.path().join("node_modules");
        symlink(&real_dir, &link).unwrap();

        let err = validate_node_modules_path(&link.to_string_lossy()).unwrap_err();
        assert!(err.contains("symlink"));
        assert!(real_dir.join("keep.txt").exists());
    }

    #[test]
    fn test_permanent_delete_on_temp_dir() {
        let dir = tempdir().unwrap();
        let nm = dir.path().join("my-app").join("node_modules");
        write_bytes(&nm.join("pkg/index.js"), &[b'a'; 128]);
        write_bytes(&nm.join("pkg/readme.md"), &[b'b'; 64]);

        let nm_str = nm.to_string_lossy().into_owned();
        let bad_str = dir.path().join("my-app").to_string_lossy().into_owned();

        let res = clean_projects(vec![nm_str.clone(), bad_str.clone()], true).unwrap();

        assert_eq!(res.success_count, 1);
        assert_eq!(res.failed_count, 1);
        assert_eq!(res.total_freed_bytes, 192);
        assert!(!nm.exists());

        assert!(res.results[0].success);
        assert_eq!(res.results[0].freed_bytes, 192);
        assert!(res.results[0].error.is_none());

        assert!(!res.results[1].success);
        assert_eq!(res.results[1].freed_bytes, 0);
        assert!(res.results[1].error.is_some());

        // Verify camelCase serialization and skip_serializing_if on error
        let json = serde_json::to_value(&res).unwrap();
        assert!(json.get("totalFreedBytes").is_some());
        assert!(json.get("successCount").is_some());
        assert!(json.get("failedCount").is_some());
        assert!(json["results"][0].get("freedBytes").is_some());
        assert!(json["results"][0].get("error").is_none());
        assert!(json["results"][1].get("error").is_some());
    }
}
