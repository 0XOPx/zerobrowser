# Zero Browser

A dark-themed Chromium browser built with Electron. Zero Browser includes a horizontal tab strip and a vertical tab sidebar at the same time.

## Requirements

- Windows 10 or later
- Node.js 22
- npm

## Run

```powershell
npm install
npm start
```

## Run tests

```powershell
npm test
```

## Build locally

```powershell
npm run build -- --win nsis
npm run build -- --mac dmg
npm run build -- --linux AppImage deb
```

Builds are written to the `dist` directory. Build each platform on its matching operating system.

## Automated builds and releases

GitHub Actions runs the test suite on pushes to `main` and pull requests targeting `main`.

To publish a release:

1. Update the `version` field in `package.json`.
2. Commit and push that version change to `main`.
3. Create and push a matching version tag with the `v` prefix.

For example, if `package.json` contains `"version": "1.2.0"`, create the tag `v1.2.0`.

The tag workflow verifies that the tag matches the package version, runs the tests, then builds:

- Windows: NSIS installer `.exe`
- macOS: `.dmg`
- Linux: `.AppImage` and `.deb`

After all three platform builds succeed, GitHub Actions creates a GitHub Release named from the package version and attaches all build artifacts.

## Features

- Chromium-powered browsing
- Horizontal tabs and vertical sidebar tabs
- Address and search bar powered by DuckDuckGo
- Back, forward, reload, stop, and home controls
- Bookmarks and browsing history
- Keyboard shortcuts
- Dark interface
- Windows NSIS installer
