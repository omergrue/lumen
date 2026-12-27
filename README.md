<p align="center">
  <img src="docs/banner.png" alt="Lumen — Your PC, lighter. A free, honest PC toolkit for Windows." width="100%" />
</p>

<p align="center">
  <a href="https://github.com/omergrue/lumen/releases/latest"><img alt="Download" src="https://img.shields.io/github/v/release/omergrue/lumen?style=for-the-badge&label=download&color=000000" /></a>
  <img alt="Windows 10 / 11" src="https://img.shields.io/badge/Windows-10%20%7C%2011-000000?style=for-the-badge&logo=windows&logoColor=white" />
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-000000?style=for-the-badge" />
  <img alt="No telemetry" src="https://img.shields.io/badge/telemetry-0%20bytes-000000?style=for-the-badge" />
</p>

<p align="center">
  <b>Lumen</b> is a free desktop toolkit for Windows.<br/>
  Clean your PC, see what fills your drive, and use 400 everyday tools — all in one window.<br/>
  No ads. No upsells. No tracking. Every change can be undone.
</p>

<p align="center">
  <a href="https://github.com/omergrue/lumen/releases/latest"><b>⬇ Download for Windows</b></a>
</p>

---

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/tools-dark.png" alt="Lumen tools catalog in dark mode" /><br/>
      <sub><b>400 tools, one window.</b> Converters, text tools, calculators and PC shortcuts.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/tools-light.png" alt="Lumen tools catalog in light mode" /><br/>
      <sub><b>Dark and light.</b> A strict black-and-white theme that stays out of your way.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/tool-hash-dark.png" alt="SHA-256 hash tool in Lumen" /><br/>
      <sub><b>Real tools.</b> Type, press Run, get the result. Works fully offline.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/tool-converter-light.png" alt="cm to inches converter in Lumen" /><br/>
      <sub><b>No sign-up, no cloud.</b> Nothing you type leaves your PC.</sub>
    </td>
  </tr>
</table>

## What Lumen does

| | |
|---|---|
| **Smart Cleanup** | Finds known junk: temp files, browser caches, old installers, thumbnails and crash dumps. You see every file before you remove it. Removed files go to the Recycle Bin, and **Undo** puts them back. |
| **Disk Map** | Shows what fills your drive, folder by folder, so you can see the real space hogs at a glance. |
| **Startup Apps** | Lists what starts with Windows and lets you turn entries off. Lumen saves a backup first, so you can turn them back on. |
| **Big Files** | Finds files over 100 MB so you know where your space went. |
| **Duplicates** | Finds identical files by content, not by name. The first copy always stays. |
| **Tools** | 400 tools in 9 groups: Converters, Text, Developer, Date & Time, Math, Finance, Health, Everyday and PC. Search by name or by task, like `cm to inches` or `json`. |

## What Lumen never does

- ❌ No fake "errors found" numbers
- ❌ No registry cleaning — it does not make your PC faster
- ❌ No ads, no upsells, no telemetry
- ❌ No account, no cloud, no network calls
- ❌ No change you cannot undo

Lumen is small on purpose. It measures real things on your PC and tells you the plain truth.

## Download

1. Open the [latest release](https://github.com/omergrue/lumen/releases/latest).
2. Download **`lumen.exe`** under **Assets**.
3. Run it. That is all.

Lumen is a single portable `.exe` for 64-bit Windows 10 and 11. It needs no installer. Startup Apps edits only your own Windows startup entries.

> Lumen is new software and the download is not code-signed yet. Windows SmartScreen may show a warning. Click **More info → Run anyway**, or build it yourself from source.

## Build from source

You need [Node.js](https://nodejs.org) 20+ and the [Rust toolchain](https://rustup.rs) (stable, MSVC on Windows). Also install the C++ Build Tools and WebView2 if you do not have them.

```bash
git clone https://github.com/omergrue/lumen.git
cd lumen
npm install
npm run tauri build -- --no-bundle
```

The app is written to `src-tauri/target/release/lumen.exe`.

For live development:

```bash
npm run tauri dev
```

To see only the interface in a browser (no PC scans, no Rust backend):

```bash
npm run dev
# then open http://127.0.0.1:5173/?preview
```

Run the checks:

```bash
npm run build                 # type-check + front-end build
cargo test --manifest-path src-tauri/Cargo.toml --lib
```

## How it is built

- **Shell:** [Tauri 2](https://tauri.app) — a native window with a small Rust core.
- **Interface:** React 18 + TypeScript + Vite. One CSS file. Hand-drawn monochrome icons, no icon font, no UI kit.
- **Backend:** Rust. All scans run off the UI thread, so the window never freezes.
- **Footprint:** about 9 MB for the app. No bundled browser, no Electron.

```
src/                 React interface, 400 tools, icons, styles
src-tauri/           Rust core and Tauri config
src-tauri/src/       File scans, cleanup, startup control, PC info, tool runner
docs/                README images and banner source
```

If the app ever hits an unexpected error, it writes a short note to `%LOCALAPPDATA%\Lumen\crash.log`. Nothing is sent anywhere.

## Privacy

Lumen collects nothing. It has no analytics, no crash reporting and no update pings. Your files, your text and your tool inputs stay on your computer. The only network traffic is the one you start yourself, such as clicking a link in the README.

## License

[MIT](LICENSE) © omergrue

<p align="center"><sub>Your PC, lighter.</sub></p>
