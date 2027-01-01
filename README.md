# VortexMC

A modern, fast, secure Minecraft launcher for Windows, Linux and Android, vibecoded for your needs ;)

[Website](https://vortexmc.space) · [Downloads](https://github.com/PABLO-EXT0/VortexMC-releases/releases/latest) · [Discord](https://discord.gg/PFhXETJvDB)

## Install

Windows, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/PABLO-EXT0/VortexMC-releases/main/install.ps1 | iex
```

Linux, in a terminal:

```bash
curl -fsSL https://raw.githubusercontent.com/PABLO-EXT0/VortexMC-releases/main/install.sh | bash
```

Android (9+, ARM64): download the [latest Android APK](https://github.com/PABLO-EXT0/VortexMC-releases/releases/download/android-stable/VortexMC-android-arm64-v8a-latest.apk) (or browse [GitHub Releases](https://github.com/PABLO-EXT0/VortexMC-releases/releases)).

You do not need to install Java: VortexMC downloads the right one. macOS is not officially supported yet.

## Features

- **Instances:** vanilla, Fabric, Quilt, Forge, NeoForge and Horizon side by side
- **Discover:** mods, modpacks, shaders, resource packs and data packs from Modrinth and CurseForge in one search, installed with their dependencies
- **Health checks:** flags what will break before you launch, offers one-click fixes and names the likely culprit after a crash
- **Import and export:** bring instances from the official launcher, Prism or MultiMC; export `.mrpack` or CurseForge zips
- **Worlds and servers:** backups, screenshots and a server list with ping
- **Looks:** dark, light, AMOLED and glass themes, a custom theme editor and a 3D skin
- **Native and light:** written in Rust, with no browser engine
- **Safe:** hash-checked downloads, signed updates, tokens in the system keyring and no telemetry. Details: [docs/SECURITY.md](https://github.com/PABLO-EXT0/VortexMC/blob/main/docs/SECURITY.md). To report a vulnerability, see [SECURITY.md](https://github.com/PABLO-EXT0/VortexMC/blob/main/SECURITY.md).

Horizon (the Rust rewrite of Minecraft Java) support is unofficial and experimental, and VortexMC is not affiliated with the Horizon project.

## The website

[vortexmc.space](https://vortexmc.space) is served from this repository's `main` branch by GitHub Pages: a merge to `main` is live within minutes. The first page is a desk at night where each app is a thing; picking one, or "See every island", floats them out over a city onto islands. Each app has its own page (`vortexmc/`, `ledger/` and so on).

Every page is ordinary HTML with its words and download links, over a still picture. Where the browser has WebGL 2, `night/js/float.js` draws the room and the islands behind the same page.

| In `night/` | What it is |
| --- | --- |
| `js/content.js` | Every app's name, words, pictures, downloads and answers |
| `js/main.js` | Chooses the 3D look or the still pictures |
| `js/float.js`, `desk.js`, `lands.js`, `isles.js` | The camera and controls, the room, the islands, VortexMC's block island |
| `js/downloads.js` | Points the download links at the newest release on GitHub |
| `css/site.css` | How it all looks |

- **After any change in `night/css` or `night/js`, run `node tools/build.mjs`.** It writes the first page and the app pages from `content.js`, so don't edit those by hand. `--check` tells you if it was forgotten.
- The still pictures are made with `node tools/stills.mjs` (needs Playwright), then saved as WebP in `night/img/still/`.
- To look at it locally: `python3 -m http.server`, then open `http://localhost:8000`. `?stills` shows the still version, `?3d` keeps 3D on a slow computer.
- Skydock’s page (`orbit/`, its old name) is written from `ORBIT` in `content.js` and is always the still version.
- `flatpak.html` still uses the earlier design in `swarm/`; `tools/stamp.mjs` belongs to it. `universe/`, `hub/`, `shared/`, `cover.*`, `site.js`, `style.css` and `vortex.js` belong to older designs.

## License

GPL-3.0-only, see [LICENSE](https://github.com/PABLO-EXT0/VortexMC/blob/main/LICENSE). Third-party notices: [THIRD_PARTY_LICENSES](https://github.com/PABLO-EXT0/VortexMC/blob/main/THIRD_PARTY_LICENSES/README.md).

VortexMC is an independent project. It is not affiliated with, endorsed by or connected to Mojang AB, Microsoft or Minecraft. "Minecraft" is a trademark of Mojang. Game files are downloaded from Mojang's official servers; you must own Minecraft and accept the [Minecraft EULA](https://www.minecraft.net/eula) to play online.

[![Made with Slint](https://raw.githubusercontent.com/slint-ui/slint/master/logo/MadeWithSlint-logo-whitebg.png)](https://slint.dev)

## Code signing policy

Windows releases are not signed yet. This project is applying to SignPath Foundation. Once accepted: free code
signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

Author, reviewer and approver: [PABLO-EXT0](https://github.com/PABLO-EXT0)

## Privacy

See [VortexMC's privacy notes](https://github.com/PABLO-EXT0/VortexMC#privacy).
