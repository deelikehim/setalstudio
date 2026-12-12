# SETAL Studio immersive motion redesign

## What will change
- Rework the site-wide identity into a polished blue, white, and yellow system, replacing the current violet/cyan/gold look while retaining SETAL's premium character.
- Match the supplied type reference with expressive, heavy display lettering paired with a flowing handwritten italic accent.
- Create a signature homepage scroll story: layers of a design project unfold from a brief into a structured composition, visual identity, and finished live website. Make the scene explorable with clear stage controls and meaningful motion—not a generic product animation.
- Add coordinated scroll progress, dimensional section reveals, layered image depth, and restrained perspective to the homepage, work, services, studio, contact, and service-detail pages.
- Keep the effects smooth, usable by touch, and accessible through reduced-motion and mobile fallbacks without changing business content.

## Technical details
- Use CSS transforms, IntersectionObserver, and a small shared scroll-progress system; avoid heavy 3D libraries and new dependencies.
- Apply the new colors and type through shared design tokens and the existing root font-loading pattern; preserve static rendering and Cloudflare Worker compatibility.
- Repair the portfolio-ordering test with the project's built-in Node test pattern so the current preview typecheck can pass.
- Verify the scene and scroll behavior at desktop and mobile sizes, including reduced-motion behavior, preview logs, and the project's existing tests.
