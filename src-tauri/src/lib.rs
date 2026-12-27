use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::env;
use std::fs;
use std::hash::{Hash, Hasher};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime};
use tauri::{command, State};

// ---------- shared state ----------

#[derive(Default, Clone)]
struct AppState {
    undo: Arc<Mutex<Vec<Vec<PathBuf>>>>,
}

fn env_path(var: &str) -> Option<PathBuf> {
    env::var_os(var).map(PathBuf::from)
}

fn local_appdata() -> Option<PathBuf> {
    env_path("LOCALAPPDATA")
}

fn user_home() -> Option<PathBuf> {
    env_path("USERPROFILE")
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DiskUsage {
    drive: String,
    total: u64,
    free: u64,
    used: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct CleanResult {
    bytes: u64,
    count: u64,
}

// ---------- disk usage ----------

#[cfg(windows)]
fn disk_space(path: &str) -> (u64, u64) {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::GetDiskFreeSpaceExW;
    let wide: Vec<u16> = std::ffi::OsStr::new(path)
        .encode_wide()
        .chain(std::iter::once(0))
        .collect();
    let mut free_to_caller: u64 = 0;
    let mut total: u64 = 0;
    let mut total_free: u64 = 0;
    unsafe {
        GetDiskFreeSpaceExW(wide.as_ptr(), &mut free_to_caller, &mut total, &mut total_free);
    }
    (total, free_to_caller)
}

fn disk_usage_sync() -> DiskUsage {
    #[cfg(windows)]
    let (total, free) = disk_space("C:\\");
    #[cfg(not(windows))]
    let (total, free) = (0u64, 0u64);
    DiskUsage {
        drive: "Local Disk (C:)".into(),
        total,
        free,
        used: total.saturating_sub(free),
    }
}

#[command]
async fn disk_usage() -> DiskUsage {
    tauri::async_runtime::spawn_blocking(disk_usage_sync)
        .await
        .unwrap_or_else(|_| DiskUsage {
            drive: "Local Disk (C:)".into(),
            total: 0,
            free: 0,
            used: 0,
        })
}

// ---------- directory size ----------

fn dir_size(dir: &Path) -> u64 {
    let mut bytes = 0u64;
    let mut stack = vec![dir.to_path_buf()];
    while let Some(p) = stack.pop() {
        let Ok(rd) = fs::read_dir(&p) else { continue };
        for e in rd.flatten() {
            let Ok(ft) = e.file_type() else { continue };
            if ft.is_symlink() {
                continue;
            }
            if ft.is_dir() {
                stack.push(e.path());
            } else if ft.is_file() {
                if let Ok(md) = e.metadata() {
                    bytes += md.len();
                }
            }
        }
    }
    bytes
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DiskTile {
    name: String,
    bytes: u64,
    kind: String,
}

fn disk_map_sync() -> Vec<DiskTile> {
    let mut tiles = Vec::new();
    let root = Path::new("C:\\");
    let Ok(rd) = fs::read_dir(root) else {
        return tiles;
    };
    let skip = [
        "System Volume Information",
        "$Recycle.Bin",
        "$WinREAgent",
        "Config.Msi",
        "Recovery",
        "$SysReset",
        "Documents and Settings",
    ];
    for e in rd.flatten() {
        let name = e.file_name().to_string_lossy().to_string();
        if skip.contains(&name.as_str()) {
            continue;
        }
        let Ok(ft) = e.file_type() else { continue };
        if ft.is_symlink() {
            continue;
        }
        let path = e.path();
        let (bytes, kind) = if ft.is_dir() {
            (dir_size(&path), "dir")
        } else if ft.is_file() {
            (e.metadata().map(|m| m.len()).unwrap_or(0), "file")
        } else {
            continue;
        };
        if bytes > 0 {
            tiles.push(DiskTile {
                name,
                bytes,
                kind: kind.into(),
            });
        }
    }
    tiles.sort_by(|a, b| b.bytes.cmp(&a.bytes));
    tiles
}

#[command]
async fn disk_map() -> Vec<DiskTile> {
    tauri::async_runtime::spawn_blocking(disk_map_sync)
        .await
        .unwrap_or_default()
}

// ---------- junk scan ----------

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct JunkCategory {
    id: String,
    name: String,
    detail: String,
    bytes: u64,
    file_count: u64,
}

fn older_than(md: &fs::Metadata, days: u64) -> bool {
    if days == 0 {
        return true;
    }
    match md.modified() {
        Ok(t) => SystemTime::now()
            .duration_since(t)
            .map(|d| d >= Duration::from_secs(days * 86_400))
            .unwrap_or(false),
        Err(_) => false,
    }
}

fn collect_dir(
    dir: &Path,
    min_age_days: u64,
    exts: Option<&[&str]>,
    recursive: bool,
) -> (Vec<PathBuf>, u64) {
    let mut out = Vec::new();
    let mut bytes = 0u64;
    let mut stack = vec![dir.to_path_buf()];
    while let Some(p) = stack.pop() {
        let Ok(rd) = fs::read_dir(&p) else { continue };
        for e in rd.flatten() {
            let Ok(ft) = e.file_type() else { continue };
            if ft.is_symlink() {
                continue;
            }
            if ft.is_dir() {
                if recursive {
                    stack.push(e.path());
                }
                continue;
            }
            if !ft.is_file() {
                continue;
            }
            let path = e.path();
            if let Some(exts) = exts {
                let ext = path
                    .extension()
                    .and_then(|s| s.to_str())
                    .map(|s| s.to_ascii_lowercase())
                    .unwrap_or_default();
                if !exts.iter().any(|x| x.eq_ignore_ascii_case(&ext)) {
                    continue;
                }
            }
            let Ok(md) = e.metadata() else { continue };
            if !older_than(&md, min_age_days) {
                continue;
            }
            bytes += md.len();
            out.push(path);
        }
    }
    (out, bytes)
}

fn browser_cache_roots() -> Vec<PathBuf> {
    let Some(base) = local_appdata() else {
        return vec![];
    };
    let rels = [
        "Google\\Chrome\\User Data",
        "Microsoft\\Edge\\User Data",
        "BraveSoftware\\Brave-Browser\\User Data",
        "Vivaldi\\User Data",
        "Opera Software\\Opera Stable",
    ];
    rels.iter().map(|r| base.join(r)).filter(|p| p.is_dir()).collect()
}

fn junk_files(only: Option<&[String]>) -> Vec<(JunkCategory, Vec<PathBuf>)> {
    let want = |id: &str| match only {
        Some(list) => list.iter().any(|x| x == id),
        None => true,
    };
    let mut out: Vec<(JunkCategory, Vec<PathBuf>)> = Vec::new();

    if want("temp") {
        let mut files = Vec::new();
        let mut bytes = 0u64;
        if let Some(temp) = env_path("TEMP") {
            let (f, b) = collect_dir(&temp, 1, None, true);
            files.extend(f);
            bytes += b;
        }
        if bytes > 0 {
            out.push((
                JunkCategory {
                    id: "temp".into(),
                    name: "Temp files".into(),
                    detail: "Leftover files from apps in your Temp folder".into(),
                    bytes,
                    file_count: files.len() as u64,
                },
                files,
            ));
        }
    }

    if want("cache") {
        let mut files = Vec::new();
        let mut bytes = 0u64;
        for root in browser_cache_roots() {
            let Ok(rd) = fs::read_dir(&root) else { continue };
            for e in rd.flatten() {
                let pname = e.file_name().to_string_lossy().to_string();
                if !(pname == "Default" || pname.starts_with("Profile ")) {
                    continue;
                }
                let profile = e.path();
                for sub in ["Cache\\Cache_Data", "Code Cache", "GPUCache"] {
                    let d = profile.join(sub);
                    if d.is_dir() {
                        let (f, b) = collect_dir(&d, 1, None, true);
                        files.extend(f);
                        bytes += b;
                    }
                }
            }
        }
        if bytes > 0 {
            out.push((
                JunkCategory {
                    id: "cache".into(),
                    name: "Browser cache".into(),
                    detail: "Saved site data from Chrome, Edge, Brave and others".into(),
                    bytes,
                    file_count: files.len() as u64,
                },
                files,
            ));
        }
    }

    if want("installers") {
        let mut files = Vec::new();
        let mut bytes = 0u64;
        if let Some(home) = user_home() {
            let dl = home.join("Downloads");
            if dl.is_dir() {
                let (f, b) = collect_dir(&dl, 30, Some(&["exe", "msi", "iso", "msix"]), false);
                files.extend(f);
                bytes += b;
            }
        }
        if bytes > 0 {
            out.push((
                JunkCategory {
                    id: "installers".into(),
                    name: "Old installers".into(),
                    detail: "Setup files in Downloads older than 30 days".into(),
                    bytes,
                    file_count: files.len() as u64,
                },
                files,
            ));
        }
    }

    if want("thumbnails") {
        let mut files = Vec::new();
        let mut bytes = 0u64;
        if let Some(base) = local_appdata() {
            let d = base.join("Microsoft\\Windows\\Explorer");
            let (f, b) = collect_dir(&d, 1, Some(&["db"]), false);
            files.extend(f);
            bytes += b;
        }
        if bytes > 0 {
            out.push((
                JunkCategory {
                    id: "thumbnails".into(),
                    name: "Thumbnail cache".into(),
                    detail: "Windows rebuilds it by itself when needed".into(),
                    bytes,
                    file_count: files.len() as u64,
                },
                files,
            ));
        }
    }

    if want("dumps") {
        let mut files = Vec::new();
        let mut bytes = 0u64;
        if let Some(base) = local_appdata() {
            let d = base.join("CrashDumps");
            if d.is_dir() {
                let (f, b) = collect_dir(&d, 1, Some(&["dmp"]), true);
                files.extend(f);
                bytes += b;
            }
        }
        if bytes > 0 {
            out.push((
                JunkCategory {
                    id: "dumps".into(),
                    name: "Crash dumps".into(),
                    detail: "Memory dumps from apps that crashed".into(),
                    bytes,
                    file_count: files.len() as u64,
                },
                files,
            ));
        }
    }

    out
}

fn scan_junk_sync() -> Vec<JunkCategory> {
    junk_files(None).into_iter().map(|(c, _)| c).collect()
}

#[command]
async fn scan_junk() -> Vec<JunkCategory> {
    tauri::async_runtime::spawn_blocking(scan_junk_sync)
        .await
        .unwrap_or_default()
}

// ---------- Recycle Bin delete with undo ----------

fn move_to_trash(files: &[PathBuf], state: &AppState) -> Result<CleanResult, String> {
    let mut moved: Vec<PathBuf> = Vec::new();
    let mut bytes = 0u64;
    let mut first_err: Option<String> = None;
    for p in files {
        let Ok(md) = fs::symlink_metadata(p) else { continue };
        if !md.is_file() && !md.is_symlink() {
            continue;
        }
        match trash::delete(p) {
            Ok(()) => {
                bytes += md.len();
                moved.push(p.clone());
            }
            Err(e) => {
                if first_err.is_none() {
                    first_err = Some(format!("Could not remove {}: {e}", p.display()));
                }
            }
        }
    }
    let count = moved.len() as u64;
    if !moved.is_empty() {
        state.undo.lock().unwrap().push(moved);
    }
    if let Some(err) = first_err {
        if count == 0 {
            return Err(err);
        }
    }
    Ok(CleanResult { bytes, count })
}

fn clean_junk_sync(ids: Vec<String>, state: &AppState) -> Result<CleanResult, String> {
    let files: Vec<PathBuf> = junk_files(Some(&ids))
        .into_iter()
        .flat_map(|(_, f)| f)
        .collect();
    move_to_trash(&files, state)
}

#[command]
async fn clean_junk(ids: Vec<String>, state: State<'_, AppState>) -> Result<CleanResult, String> {
    let st = state.inner().clone();
    tauri::async_runtime::spawn_blocking(move || clean_junk_sync(ids, &st))
        .await
        .map_err(|e| format!("The cleanup task stopped: {e}"))?
}

fn delete_paths_sync(paths: Vec<String>, state: &AppState) -> Result<CleanResult, String> {
    let files: Vec<PathBuf> = paths.into_iter().map(PathBuf::from).collect();
    move_to_trash(&files, state)
}

#[command]
async fn delete_paths(paths: Vec<String>, state: State<'_, AppState>) -> Result<CleanResult, String> {
    let st = state.inner().clone();
    tauri::async_runtime::spawn_blocking(move || delete_paths_sync(paths, &st))
        .await
        .map_err(|e| format!("The delete task stopped: {e}"))?
}

fn undo_trash_sync(state: &AppState) -> Result<u64, String> {
    let batch = { state.undo.lock().unwrap().pop() };
    let Some(batch) = batch else {
        return Err("Nothing to undo".into());
    };
    let items = trash::os_limited::list().map_err(|e| e.to_string())?;
    let want: HashSet<PathBuf> = batch.into_iter().collect();
    let to_restore: Vec<_> = items
        .into_iter()
        .filter(|i| want.contains(&i.original_path()))
        .collect();
    let n = to_restore.len() as u64;
    trash::os_limited::restore_all(to_restore).map_err(|e| e.to_string())?;
    Ok(n)
}

#[command]
async fn undo_trash(state: State<'_, AppState>) -> Result<u64, String> {
    let st = state.inner().clone();
    tauri::async_runtime::spawn_blocking(move || undo_trash_sync(&st))
        .await
        .map_err(|e| format!("The undo task stopped: {e}"))?
}

// ---------- big files ----------

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct BigFile {
    path: String,
    name: String,
    bytes: u64,
}

fn skip_dir_name(name: &str) -> bool {
    matches!(
        name,
        "node_modules" | ".git" | "target" | "$Recycle.Bin" | "System Volume Information"
    )
}

fn big_files_sync(minbytes: u64) -> Vec<BigFile> {
    let Some(home) = user_home() else {
        return vec![];
    };
    let mut files: Vec<BigFile> = Vec::new();
    let mut stack = vec![home];
    while let Some(dir) = stack.pop() {
        let Ok(rd) = fs::read_dir(&dir) else { continue };
        for e in rd.flatten() {
            let name = e.file_name().to_string_lossy().to_string();
            let Ok(ft) = e.file_type() else { continue };
            if ft.is_symlink() {
                continue;
            }
            if ft.is_dir() {
                if skip_dir_name(&name) {
                    continue;
                }
                stack.push(e.path());
            } else if ft.is_file() {
                if let Ok(md) = e.metadata() {
                    if md.len() >= minbytes {
                        files.push(BigFile {
                            path: e.path().to_string_lossy().to_string(),
                            name,
                            bytes: md.len(),
                        });
                    }
                }
            }
        }
    }
    files.sort_by(|a, b| b.bytes.cmp(&a.bytes));
    files.truncate(200);
    files
}

#[command]
async fn big_files(minbytes: u64) -> Vec<BigFile> {
    tauri::async_runtime::spawn_blocking(move || big_files_sync(minbytes))
        .await
        .unwrap_or_default()
}

// ---------- duplicates ----------

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DupFile {
    path: String,
    bytes: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DupGroup {
    id: String,
    name: String,
    bytes: u64,
    wasted_bytes: u64,
    files: Vec<DupFile>,
}

fn file_hash(path: &Path) -> Option<u64> {
    let mut f = fs::File::open(path).ok()?;
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    let mut buf = [0u8; 65_536];
    loop {
        let n = f.read(&mut buf).ok()?;
        if n == 0 {
            break;
        }
        buf[..n].hash(&mut hasher);
    }
    Some(hasher.finish())
}

fn find_duplicates_sync() -> Vec<DupGroup> {
    let Some(home) = user_home() else {
        return vec![];
    };
    let roots = ["Desktop", "Documents", "Downloads", "Pictures", "Music", "Videos"];
    let mut by_size: HashMap<u64, Vec<PathBuf>> = HashMap::new();

    for root in roots {
        let dir = home.join(root);
        if !dir.is_dir() {
            continue;
        }
        let mut stack = vec![dir];
        while let Some(d) = stack.pop() {
            let Ok(rd) = fs::read_dir(&d) else { continue };
            for e in rd.flatten() {
                let name = e.file_name().to_string_lossy().to_string();
                let Ok(ft) = e.file_type() else { continue };
                if ft.is_symlink() {
                    continue;
                }
                if ft.is_dir() {
                    if skip_dir_name(&name) {
                        continue;
                    }
                    stack.push(e.path());
                } else if ft.is_file() {
                    if let Ok(md) = e.metadata() {
                        if md.len() >= 1_000_000 {
                            by_size.entry(md.len()).or_default().push(e.path());
                        }
                    }
                }
            }
        }
    }

    let mut groups: Vec<DupGroup> = Vec::new();
    for (size, paths) in by_size {
        if paths.len() < 2 {
            continue;
        }
        let mut by_hash: HashMap<u64, Vec<PathBuf>> = HashMap::new();
        for p in paths {
            if let Some(h) = file_hash(&p) {
                by_hash.entry(h).or_default().push(p);
            }
        }
        for (hash, mut paths) in by_hash {
            if paths.len() < 2 {
                continue;
            }
            paths.sort_by_key(|p| p.as_os_str().len());
            let name = paths[0]
                .file_name()
                .map(|s| s.to_string_lossy().to_string())
                .unwrap_or_else(|| "File".into());
            let count = paths.len() as u64;
            groups.push(DupGroup {
                id: format!("{hash:x}-{size}"),
                name,
                bytes: size,
                wasted_bytes: size * (count - 1),
                files: paths
                    .into_iter()
                    .map(|p| DupFile {
                        path: p.to_string_lossy().to_string(),
                        bytes: size,
                    })
                    .collect(),
            });
        }
    }
    groups.sort_by(|a, b| b.wasted_bytes.cmp(&a.wasted_bytes));
    groups
}

#[command]
async fn find_duplicates() -> Vec<DupGroup> {
    tauri::async_runtime::spawn_blocking(find_duplicates_sync)
        .await
        .unwrap_or_default()
}

// ---------- startup apps ----------

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct StartupApp {
    id: String,
    name: String,
    command: String,
    scope: String,
    enabled: bool,
}

#[derive(Serialize, Deserialize, Clone, Default)]
struct DisabledEntry {
    name: String,
    command: String,
}

fn state_file() -> Option<PathBuf> {
    local_appdata().map(|p| p.join("Lumen").join("state.json"))
}

fn read_disabled() -> Vec<DisabledEntry> {
    let Some(path) = state_file() else {
        return vec![];
    };
    let Ok(text) = fs::read_to_string(path) else {
        return vec![];
    };
    serde_json::from_str(&text).unwrap_or_default()
}

fn write_disabled(list: &[DisabledEntry]) {
    let Some(path) = state_file() else { return };
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(text) = serde_json::to_string_pretty(list) {
        let _ = fs::write(path, text);
    }
}

#[cfg(windows)]
const RUN_KEY: &str = "Software\\Microsoft\\Windows\\CurrentVersion\\Run";

#[cfg(windows)]
fn reg_value_to_string(v: &winreg::RegValue) -> String {
    use winreg::enums::RegType;
    match v.vtype {
        RegType::REG_SZ | RegType::REG_EXPAND_SZ => {
            let u16s: Vec<u16> = v
                .bytes
                .chunks_exact(2)
                .map(|c| u16::from_le_bytes([c[0], c[1]]))
                .take_while(|c| *c != 0)
                .collect();
            String::from_utf16_lossy(&u16s)
        }
        _ => v.to_string(),
    }
}

#[cfg(windows)]
fn read_run(hive: winreg::HKEY) -> Vec<(String, String)> {
    use winreg::enums::KEY_READ;
    use winreg::RegKey;
    let mut out = Vec::new();
    if let Ok(key) = RegKey::predef(hive).open_subkey_with_flags(RUN_KEY, KEY_READ) {
        for (name, value) in key.enum_values().flatten() {
            out.push((name, reg_value_to_string(&value)));
        }
    }
    out
}

fn startup_apps_sync() -> Vec<StartupApp> {
    let disabled = read_disabled();
    let mut out: Vec<StartupApp> = Vec::new();
    #[cfg(windows)]
    {
        use winreg::enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE};
        for (name, command) in read_run(HKEY_CURRENT_USER) {
            if disabled.iter().any(|d| d.name == name) {
                continue;
            }
            out.push(StartupApp {
                id: format!("user:{name}"),
                name,
                command,
                scope: "user".into(),
                enabled: true,
            });
        }
        for (name, command) in read_run(HKEY_LOCAL_MACHINE) {
            out.push(StartupApp {
                id: format!("all:{name}"),
                name,
                command,
                scope: "all".into(),
                enabled: true,
            });
        }
    }
    for d in disabled {
        out.push(StartupApp {
            id: format!("user:{}", d.name),
            name: d.name,
            command: d.command,
            scope: "user".into(),
            enabled: false,
        });
    }
    out.sort_by(|a, b| a.scope.cmp(&b.scope).then(a.name.cmp(&b.name)));
    out
}

#[command]
async fn startup_apps() -> Vec<StartupApp> {
    tauri::async_runtime::spawn_blocking(startup_apps_sync)
        .await
        .unwrap_or_default()
}

fn set_startup_sync(
    name: String,
    command: String,
    scope: String,
    enable: bool,
) -> Result<Vec<StartupApp>, String> {
    let mut disabled = read_disabled();
    if !enable {
        if scope != "user" {
            return Err(
                "This entry is for all users of this PC. Run Lumen as administrator to change it.".into(),
            );
        }
        #[cfg(windows)]
        {
            use winreg::enums::{HKEY_CURRENT_USER, KEY_SET_VALUE};
            use winreg::RegKey;
            let key = RegKey::predef(HKEY_CURRENT_USER)
                .open_subkey_with_flags(RUN_KEY, KEY_SET_VALUE)
                .map_err(|e| format!("Could not open your startup list: {e}"))?;
            let _ = key.delete_value(&name);
        }
        if !disabled.iter().any(|d| d.name == name) {
            disabled.push(DisabledEntry {
                name: name.clone(),
                command,
            });
        }
        write_disabled(&disabled);
    } else if let Some(pos) = disabled.iter().position(|d| d.name == name) {
        if scope != "user" {
            return Err("Only your own startup entries can be changed.".into());
        }
        let cmd = disabled[pos].command.clone();
        #[cfg(windows)]
        {
            use winreg::enums::{HKEY_CURRENT_USER, KEY_SET_VALUE};
            use winreg::RegKey;
            let key = RegKey::predef(HKEY_CURRENT_USER)
                .open_subkey_with_flags(RUN_KEY, KEY_SET_VALUE)
                .map_err(|e| format!("Could not open your startup list: {e}"))?;
            key.set_value(&name, &cmd)
                .map_err(|e| format!("Could not restore {}: {e}", name))?;
        }
        disabled.remove(pos);
        write_disabled(&disabled);
    }
    Ok(startup_apps_sync())
}

#[command]
async fn set_startup(
    name: String,
    command: String,
    scope: String,
    enable: bool,
) -> Result<Vec<StartupApp>, String> {
    tauri::async_runtime::spawn_blocking(move || set_startup_sync(name, command, scope, enable))
        .await
        .map_err(|e| format!("The startup task stopped: {e}"))?
}

// ---------- PC tools ----------

fn fmt_bytes(b: u64) -> String {
    const UNITS: [&str; 5] = ["B", "KB", "MB", "GB", "TB"];
    let mut v = b as f64;
    let mut i = 0;
    while v >= 1024.0 && i < UNITS.len() - 1 {
        v /= 1024.0;
        i += 1;
    }
    if i == 0 {
        format!("{b} B")
    } else {
        format!("{v:.2} {}", UNITS[i])
    }
}

#[cfg(windows)]
fn mem_info() -> (u64, u64) {
    use windows_sys::Win32::System::SystemInformation::{GlobalMemoryStatusEx, MEMORYSTATUSEX};
    let mut m: MEMORYSTATUSEX = unsafe { std::mem::zeroed() };
    m.dwLength = std::mem::size_of::<MEMORYSTATUSEX>() as u32;
    unsafe {
        GlobalMemoryStatusEx(&mut m);
    }
    (m.ullTotalPhys, m.ullAvailPhys)
}

#[cfg(not(windows))]
fn mem_info() -> (u64, u64) {
    (0, 0)
}

#[cfg(windows)]
fn uptime_secs() -> u64 {
    use windows_sys::Win32::System::SystemInformation::GetTickCount64;
    unsafe { GetTickCount64() / 1000 }
}

#[cfg(not(windows))]
fn uptime_secs() -> u64 {
    0
}

fn fmt_uptime(secs: u64) -> String {
    let days = secs / 86_400;
    let hours = (secs % 86_400) / 3600;
    let mins = (secs % 3600) / 60;
    let mut parts = Vec::new();
    if days > 0 {
        parts.push(format!("{days} day{}", if days == 1 { "" } else { "s" }));
    }
    if hours > 0 {
        parts.push(format!("{hours} hour{}", if hours == 1 { "" } else { "s" }));
    }
    parts.push(format!("{mins} min"));
    parts.join(", ")
}

#[cfg(windows)]
fn battery_text() -> String {
    use windows_sys::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
    let mut s: SYSTEM_POWER_STATUS = unsafe { std::mem::zeroed() };
    let ok = unsafe { GetSystemPowerStatus(&mut s) };
    if ok == 0 {
        return "Could not read battery status.".into();
    }
    if s.BatteryFlag == 128 || s.BatteryLifePercent == 255 {
        return "No battery found. This looks like a desktop PC.".into();
    }
    let status = match s.ACLineStatus {
        1 => "plugged in",
        0 => "on battery",
        _ => "power status unknown",
    };
    format!("Battery: {}%\nPower: {}", s.BatteryLifePercent, status)
}

#[cfg(not(windows))]
fn battery_text() -> String {
    "Battery status is only available on Windows.".into()
}

#[cfg(windows)]
fn windows_version() -> String {
    use winreg::enums::HKEY_LOCAL_MACHINE;
    use winreg::RegKey;
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    match hklm.open_subkey("SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion") {
        Ok(k) => {
            let name: String = k
                .get_value("ProductName")
                .unwrap_or_else(|_| "Windows".into());
            let disp: String = k.get_value("DisplayVersion").unwrap_or_default();
            let build: String = k.get_value("CurrentBuild").unwrap_or_default();
            let mut s = name;
            if !disp.is_empty() {
                s.push_str(&format!(" {disp}"));
            }
            if !build.is_empty() {
                s.push_str(&format!(" (build {build})"));
            }
            s
        }
        Err(_) => "Windows".into(),
    }
}

#[cfg(not(windows))]
fn windows_version() -> String {
    "Not Windows".into()
}

#[cfg(windows)]
fn cpu_name() -> String {
    use winreg::enums::HKEY_LOCAL_MACHINE;
    use winreg::RegKey;
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    hklm.open_subkey("HARDWARE\\DESCRIPTION\\System\\CentralProcessor\\0")
        .ok()
        .and_then(|k| k.get_value::<String, _>("ProcessorNameString").ok())
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|| "Unknown CPU".into())
}

#[cfg(not(windows))]
fn cpu_name() -> String {
    "Unknown CPU".into()
}

fn local_ip() -> String {
    let mut ips = Vec::new();
    if let Ok(sock) = std::net::UdpSocket::bind("0.0.0.0:0") {
        if sock.connect("8.8.8.8:80").is_ok() {
            if let Ok(addr) = sock.local_addr() {
                ips.push(addr.ip().to_string());
            }
        }
    }
    if ips.is_empty() {
        "Could not read the local IP address.".into()
    } else {
        format!("Local IP address: {}", ips.join(", "))
    }
}

#[cfg(windows)]
fn drives_text() -> String {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::{GetDriveTypeW, GetVolumeInformationW};
    let mut out = Vec::new();
    for letter in b'C'..=b'Z' {
        let root = format!("{}:\\", letter as char);
        let wide: Vec<u16> = std::ffi::OsStr::new(&root)
            .encode_wide()
            .chain(std::iter::once(0))
            .collect();
        let dtype = unsafe { GetDriveTypeW(wide.as_ptr()) };
        if dtype != 2 && dtype != 3 {
            continue;
        }
        let (total, free) = disk_space(&root);
        if total == 0 {
            continue;
        }
        let mut label = [0u16; 128];
        let ok = unsafe {
            GetVolumeInformationW(
                wide.as_ptr(),
                label.as_mut_ptr(),
                128,
                std::ptr::null_mut(),
                std::ptr::null_mut(),
                std::ptr::null_mut(),
                std::ptr::null_mut(),
                0,
            )
        };
        let name = if ok != 0 {
            let end = label.iter().position(|&c| c == 0).unwrap_or(0);
            let s = String::from_utf16_lossy(&label[..end]);
            if s.is_empty() {
                "Local Disk".to_string()
            } else {
                s
            }
        } else {
            "Drive".to_string()
        };
        let pct = if total > 0 { (total - free) * 100 / total } else { 0 };
        out.push(format!(
            "{} {}\n  {} free of {} · {}% used",
            root,
            name,
            fmt_bytes(free),
            fmt_bytes(total),
            pct
        ));
    }
    if out.is_empty() {
        "No drives found.".into()
    } else {
        out.join("\n")
    }
}

#[cfg(not(windows))]
fn drives_text() -> String {
    "Drives are only listed on Windows.".into()
}

#[cfg(windows)]
fn run_hidden(program: &str, args: &[&str]) -> Result<String, String> {
    use std::os::windows::process::CommandExt;
    let out = std::process::Command::new(program)
        .args(args)
        .creation_flags(0x0800_0000)
        .output()
        .map_err(|e| format!("Could not run {program}: {e}"))?;
    Ok(String::from_utf8_lossy(&out.stdout).to_string())
}

#[cfg(windows)]
fn processes_text() -> String {
    let Ok(out) = run_hidden("tasklist", &["/FO", "CSV", "/NH"]) else {
        return "Could not list running processes.".into();
    };
    let mut rows: Vec<(String, u64, String)> = Vec::new();
    for line in out.lines() {
        let cols: Vec<String> = line
            .split("\",\"")
            .map(|c| c.trim_matches('"').to_string())
            .collect();
        if cols.len() < 5 {
            continue;
        }
        let name = cols[0].clone();
        let pid = cols[1].clone();
        let mem: u64 = cols[4]
            .chars()
            .filter(|c| c.is_ascii_digit())
            .collect::<String>()
            .parse()
            .unwrap_or(0);
        rows.push((name, mem, pid));
    }
    rows.sort_by(|a, b| b.1.cmp(&a.1));
    rows.truncate(15);
    let mut lines = vec!["Top 15 processes by memory:".to_string()];
    for (name, mem, pid) in rows {
        lines.push(format!("{}  (PID {})  {}", name, pid, fmt_bytes(mem * 1024)));
    }
    lines.join("\n")
}

#[cfg(not(windows))]
fn processes_text() -> String {
    "Processes are only listed on Windows.".into()
}

#[cfg(windows)]
fn open_target(arg: &str) -> Result<String, String> {
    use std::os::windows::process::CommandExt;
    let home = user_home().unwrap_or_default();
    let folder: Option<PathBuf> = match arg {
        "temp" => env_path("TEMP"),
        "downloads" => Some(home.join("Downloads")),
        "desktop" => Some(home.join("Desktop")),
        "documents" => Some(home.join("Documents")),
        "pictures" => Some(home.join("Pictures")),
        "music" => Some(home.join("Music")),
        "videos" => Some(home.join("Videos")),
        "appdata" => env_path("LOCALAPPDATA"),
        "users" => Some(PathBuf::from("C:\\Users")),
        _ => None,
    };
    if let Some(p) = folder {
        if !p.exists() {
            return Err(format!("{} does not exist.", p.display()));
        }
        std::process::Command::new("explorer.exe")
            .arg(&p)
            .spawn()
            .map_err(|e| format!("Could not open {}: {e}", p.display()))?;
        return Ok(format!("Opened {}", p.display()));
    }
    let target = match arg {
        "recycle" => "shell:RecycleBinFolder",
        "startup" => "shell:startup",
        "startupall" => "shell:common startup",
        "taskmgr" => "taskmgr",
        "control" => "control",
        "settings" => "ms-settings:",
        "devices" => "devmgmt.msc",
        "network" => "ncpa.cpl",
        "disk" => "diskmgmt.msc",
        "services" => "services.msc",
        "programs" => "appwiz.cpl",
        "power" => "powercfg.cpl",
        "display" => "desk.cpl",
        "sound" => "mmsys.cpl",
        "datetime" => "timedate.cpl",
        _ => return Err(format!("Unknown target: {arg}")),
    };
    std::process::Command::new("cmd")
        .args(["/C", "start", "", target])
        .creation_flags(0x0800_0000)
        .spawn()
        .map_err(|e| format!("Could not open {target}: {e}"))?;
    Ok(format!("Opened {target}"))
}

#[cfg(not(windows))]
fn open_target(arg: &str) -> Result<String, String> {
    Err(format!("Cannot open {arg} on this system."))
}

fn sysinfo_text() -> String {
    let name = env::var("COMPUTERNAME").unwrap_or_else(|_| "Unknown".into());
    let user = env::var("USERNAME").unwrap_or_else(|_| "Unknown".into());
    let (total, avail) = mem_info();
    let cores = std::thread::available_parallelism()
        .map(|n| n.get())
        .unwrap_or(0);
    format!(
        "Computer: {name}\nUser: {user}\nSystem: {} ({})\nCPU: {} ({} logical cores)\nMemory: {} total, {} free\nUptime: {}\nLocal IP: {}",
        windows_version(),
        env::consts::ARCH,
        cpu_name(),
        cores,
        fmt_bytes(total),
        fmt_bytes(avail),
        fmt_uptime(uptime_secs()),
        local_ip().replace("Local IP address: ", "")
    )
}

fn pc_tool_sync(action: &str, arg: &str) -> Result<String, String> {
    match action {
        "sysinfo" => Ok(sysinfo_text()),
        "hostname" => Ok(env::var("COMPUTERNAME").unwrap_or_else(|_| "Unknown".into())),
        "username" => Ok(env::var("USERNAME").unwrap_or_else(|_| "Unknown".into())),
        "os" => Ok(format!("{} ({})", windows_version(), env::consts::ARCH)),
        "cpu" => {
            let cores = std::thread::available_parallelism()
                .map(|n| n.get())
                .unwrap_or(0);
            Ok(format!("{}\n{} logical cores", cpu_name(), cores))
        }
        "ram" => {
            let (total, avail) = mem_info();
            let used = total.saturating_sub(avail);
            let pct = if total > 0 { used * 100 / total } else { 0 };
            Ok(format!(
                "Total: {}\nFree: {}\nIn use: {} ({}%)",
                fmt_bytes(total),
                fmt_bytes(avail),
                fmt_bytes(used),
                pct
            ))
        }
        "uptime" => Ok(format!("This PC has been on for {}", fmt_uptime(uptime_secs()))),
        "ip" => Ok(local_ip()),
        "drives" => Ok(drives_text()),
        "env" => {
            let mut vars: Vec<(String, String)> = env::vars().collect();
            vars.sort();
            Ok(vars
                .iter()
                .map(|(k, v)| format!("{k}={v}"))
                .collect::<Vec<_>>()
                .join("\n"))
        }
        "hosts" => fs::read_to_string("C:\\Windows\\System32\\drivers\\etc\\hosts")
            .map_err(|e| format!("Could not read the hosts file: {e}")),
        "battery" => Ok(battery_text()),
        "processes" => Ok(processes_text()),
        "open" => open_target(arg),
        _ => Err(format!("Unknown tool: {action}")),
    }
}

#[command]
async fn pc_tool(action: String, arg: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || pc_tool_sync(&action, &arg))
        .await
        .map_err(|e| format!("The tool task stopped: {e}"))?
}

// ---------- crash log ----------

fn install_panic_logger() {
    let dir = local_appdata().map(|p| p.join("Lumen"));
    std::panic::set_hook(Box::new(move |info| {
        let secs = SystemTime::now()
            .duration_since(SystemTime::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        let line = format!("[{secs}] panic: {info}\n");
        if let Some(d) = &dir {
            let _ = fs::create_dir_all(d);
            if let Ok(mut f) = fs::OpenOptions::new()
                .create(true)
                .append(true)
                .open(d.join("crash.log"))
            {
                use std::io::Write;
                let _ = f.write_all(line.as_bytes());
            }
        }
        eprintln!("{line}");
    }));
}

// ---------- app entry ----------

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Instant;

    #[test]
    fn smoke_real_scans() {
        let u = disk_usage_sync();
        println!("disk: total={} free={} used={}", u.total, u.free, u.used);
        assert!(u.total > 0);

        let junk = scan_junk_sync();
        for c in &junk {
            println!("junk {}: {} files, {} bytes", c.id, c.file_count, c.bytes);
        }

        let st = startup_apps_sync();
        println!("startup entries: {}", st.len());

        let t = Instant::now();
        let bf = big_files_sync(100 * 1024 * 1024);
        println!("big files: {} ({:.2}s)", bf.len(), t.elapsed().as_secs_f64());

        let t = Instant::now();
        let d = find_duplicates_sync();
        println!("dup groups: {} ({:.2}s)", d.len(), t.elapsed().as_secs_f64());

        let info = pc_tool_sync("sysinfo", "").unwrap();
        println!("sysinfo:\n{info}");
        assert!(info.contains("System:"));
        let drives = pc_tool_sync("drives", "").unwrap();
        println!("drives:\n{drives}");
        assert!(drives.contains("C:"));
        let procs = pc_tool_sync("processes", "").unwrap();
        println!("processes:\n{procs}");

        let t = Instant::now();
        let dm = disk_map_sync();
        println!("disk map: {} tiles ({:.2}s)", dm.len(), t.elapsed().as_secs_f64());
        for tile in dm.iter().take(6) {
            println!("  {} {:.2} GB", tile.name, tile.bytes as f64 / 1e9);
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    install_panic_logger();
    tauri::Builder::default()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            disk_usage,
            disk_map,
            scan_junk,
            clean_junk,
            delete_paths,
            undo_trash,
            big_files,
            find_duplicates,
            startup_apps,
            set_startup,
            pc_tool
        ])
        .run(tauri::generate_context!())
        .expect("error while running Lumen");
}
