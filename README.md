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

[vortexmc.space](https://vortexmc.space) is served from this repository's `main` branch by GitHub Pages: a merge to `main` is live within minutes. `index.html` is a map of every app on one screen, and each app has its own page (`orbit/`, `vortexmc/`, `ledger/` and so on). They share the scripts, fonts and pictures in `swarm/`.

Every page is ordinary HTML that works by itself. Where the browser can, 64,000 little pieces (42,000 on a phone) draw the planets and the screenshots on top of it:

| File in `swarm/js` | What it does |
| --- | --- |
| `apps.js` | The list of apps: name, one line, colors, and what the map says about it |
| `map.js` | The home page: where each app sits, the filters and the search |
| `main.js` | An app's page: scrolling, links between pages, and what the pieces should show |
| `swarm.js`, `shaders.js`, `gl.js` | The pieces: how they move, react and are drawn |
| `planets.js` | Each app's planet, and how its parts move |
| `shapes.js` | What each planet turns into under the pointer or a resting finger |
| `downloads.js` | Points the download buttons at the newest release on GitHub |

The map is styled by `swarm/css/map.css`, the app pages by `swarm/css/style.css`.

- **After any change in `swarm/css` or `swarm/js`, run `node tools/stamp.mjs`.** It gives every CSS and JS address a new version, so browsers never mix old and new files, and it rewrites the lists of apps in every page. `node tools/stamp.mjs --check` tells you if it was forgotten.
- To look at it locally: `python3 -m http.server`, then open `http://localhost:8000`. Add `?stills` to an address to see the site without the pieces, or `?3d` to keep them on a slow computer.
- `universe/`, `hub/`, `shared/`, `site.js`, `style.css` and `vortex.js` belong to the earlier designs. No page uses them any more.

### Adding an app

1. Add it to `swarm/js/apps.js`, up to 16 apps. Then give it a place in `WIDE`, `TALL` and `DROP` in `swarm/js/map.js`; until then the map shows all apps in plain rows.
2. Copy an app's folder and change the words, the links and `data-repo`. Put its screenshots in `swarm/img` and name them in the page, with their sizes. The site is dark only, so every picture must show the app's dark look. A `<source>` holds the picture for phones.
3. Add its colors and lettering to the list at the top of `swarm/css/style.css`. `--wide` is the width of the name at a letter size of 1.
4. Give it a planet in `planets.js`. Until then it gets a plain one. Save a 480 by 480 picture of it as `swarm/img/<app>-planet.webp`, for browsers without the pieces.
5. Run `node tools/stamp.mjs` and add the page to `sitemap.xml`.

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
