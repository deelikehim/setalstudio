# SETAL Studio motion redesign

## What will change
- Add a cinematic scroll progress indicator and restrained 3D movement to the existing dark, chromatic SETAL experience.
- Upgrade shared section reveals so content rises, unfolds, and gains depth as it enters view across the homepage, work, services, studio, contact, and service-detail pages.
- Give project and service tiles subtle perspective motion, layered image depth, and staggered entrances without changing their content or palette.
- Add a lightweight scroll-responsive treatment to the homepage opening so its imagery and typography shift at different depths.
- Keep motion reduced for visitors who request reduced motion and toned down on small screens.

## Technical details
- Use CSS transforms, IntersectionObserver, and a shared scroll-progress element; no heavy 3D library or new dependency.
- Preserve the existing semantic design tokens and static/Cloudflare-compatible rendering.
- Repair the current portfolio-ordering test import that prevents the preview typecheck from passing, using the built-in Node test pattern already used in this project.
- Verify the live preview at desktop and mobile sizes, including visible scroll/reveal states and console/build logs.
