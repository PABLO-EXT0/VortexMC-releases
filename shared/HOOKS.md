# Hooks left for phases 4 and 5

The site is static and vanilla. Nothing here needs a build step.

- `Gilt.isCalm()` and the `motionchange` event (shared/shell.js): every effect must check calm mode and stop on the event. Calm is set by the visitor's own switch or by `prefers-reduced-motion`.
- `html.calm` / `html.full`: `calm` means no motion; `full` means the visitor chose "Motion on" explicitly and overrides the OS setting.
- `[data-hero-fx]` (VortexMC hero, `<div data-hero-fx aria-hidden="true">`): empty layer behind the headline for the animated vortex (4.3) or a lazy WebGL canvas (5.1). Keep a static fallback inside it.
- `[data-reveal]` + `.in` (style.css, site.js): current scroll reveals, driven by IntersectionObserver. Phase 4.1 can replace them with CSS scroll timelines behind `@supports (animation-timeline: view())`.
- `.seq` slot: VortexMC `#story` section is a plain three-card list ("Check, Organise, Launch"). Phase 4.2 can pin it with `position: sticky`; the markup already has one `<li>` per stage and one screenshot each.
- `data-scene` sections and `.slot[data-shape]`: the existing block-vortex WebGL (vortex.js) already follows slots. It has a flat 2D fallback.
- Hub sky: `hub/hub.js` exposes `window.Gilt.sky` with `pause()` and `resume()`. It already pauses when the tab is hidden or the sky is off screen.
- Fonts are Fraunces and Inter from `shared/fonts/` on every page. No sound anywhere, by decision.
