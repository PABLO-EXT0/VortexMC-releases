# VortexMC

A modern, fast, secure Minecraft launcher for Windows and Linux, vibecoded for your needs ;)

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

[vortexmc.space](https://vortexmc.space) is served from this repository's `main` branch by GitHub Pages: a merge to `main` is live within minutes. Each app has its own page (`orbit/`, `vortexmc/`, `ledger/`, `cueform/`, `grabbit/`, `vidsize/`, `lastgig/`, `boxcar/`), and `index.html` is the hub. They share the styles, scripts, fonts and 3D library in `universe/`.

- **After any change in `universe/css` or `universe/js`, run `node tools/stamp.mjs`.** It gives every CSS and JS address a new version, so browsers never mix old and new files. `node tools/stamp.mjs --check` tells you if it was forgotten.
- The header and the rows of apps at the bottom (Orbit, the sun of the map, and the seven around it) are repeated in each page, so change them in all of them.
- To look at it locally: `python3 -m http.server`, then open `http://localhost:8000`. Add `?stills` to an address to see the version without 3D, or `?3d` to keep the 3D on a slow computer.
- The planets of VidSize, Grabbit and Ledger are built once, in `universe/js/newworlds.js`, and used by the map (`universe.js`) and the Orbit page (`planets.js`). After changing one, render its `universe/img/world-*.webp` picture again.
- `universe/stills` holds one picture of each scene, for browsers without WebGL. Render them again when a scene changes.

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
