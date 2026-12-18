# Windows desktop app

Nynässkolan Matsedel can be packaged as a native Windows desktop app with Tauri 2.

## Build locally

Requirements: Windows 10/11, Node.js 22, Rust stable, Microsoft C++ Build Tools, and WebView2 Runtime.

```powershell
npm install
npx tauri icon app-icon.svg --output src-tauri/icons
npm run desktop:build
```

The installer files are created in:
- `src-tauri/target/release/bundle/nsis/` (Windows .exe installer)
- `src-tauri/target/release/bundle/msi/` (MSI installer)

## GitHub Actions

The **Build Windows desktop app** workflow builds both installers on pushes to master when app files change, and can also be started manually. Download the `Nynasskolan-Matsedel-Windows` artifact from the completed workflow run.

The desktop app bundles the same local HTML, CSS, JavaScript and menu data as the website. Weather is fetched from Open-Meteo and fonts may load from Google Fonts when online.
