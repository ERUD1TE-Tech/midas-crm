# Frontend Design Rule

Apply to any task touching visual UI, layout, motion, typography, color, or
component design.

- Route through the strongest applicable installed skill/tool rather than
  hand-rolling a plainer version from base model knowledge: `awwwards`,
  `frontend-god-mode`, or the narrower design skills (`ui-designer`, `ux-designer`,
  `design-system`, `creative-coding`, `ux-research`, `frontend-design-audit`). Do
  not default to a plain, un-audited implementation when a real capability upgrade
  is sitting there unused.
- Extends past skills to the installed tooling itself: prefer a real animation
  library (e.g. GSAP, Motion) over hand-rolled CSS transitions when the work calls
  for genuine motion craft, a real scroll-behavior library for scroll effects, a
  real 3D/WebGL library for anything 3D, and any installed color/typography tools
  over guessing a palette or reaching for default system fonts. Treat whatever this
  project's actual installed dependency set is as the live capability list, not a
  fixed one — keep it current as new tools are added, not stale documentation of a
  past state.
- "Best available" also means real craft discipline, not just tool selection: the
  installed skills' own bans on generic AI tells apply regardless of which specific
  skill fires — default Inter font, purple-to-blue gradients, three-card feature
  rows, filler "elevate/seamless/unleash" copy, placeholder "John Doe" data. A
  frontend result that reads as templated/generic has not met this bar even if a
  skill was technically invoked.
- "Where appropriate" is a real qualifier, not an escape hatch: a one-line CSS fix
  or a utilitarian internal admin toggle doesn't need the full orchestrator
  treatment, but genuine UI/landing/showcase/component work does. Do not skip the
  upgraded path merely because the default path is faster to type.
