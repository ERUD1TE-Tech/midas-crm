---
name: hyperframes
description: Generate real, rendered MP4 video from an HTML/CSS/GSAP composition -- promos, demos, explainers, social clips. Use when the user asks for a video to be made, a promotional clip, an animated explainer, or a Discord request that includes "make a video". Not for editing an existing video file someone hands you (see the tool's own `transcribe`/`remove-background` commands for that) and not for full songs with vocals (see the Known Gaps section -- no clean local option exists on this project's AMD hardware yet).
---

# hyperframes — real video generation from HTML

> Built 2026-08-30. The tool lives at `Z:\Projects\Tools\hyperframes` (moved
> there from a scavenge-scout evaluation clone the same day, per direct user
> instruction: "I want this built as a tool inside tools folder and a Skill
> linked to it"). Real capability, not aspirational — every claim below was
> verified live this session with an actual rendered file, not assumed from
> the tool's own docs.

## MANDATORY ROUTING — read this before writing any index.html by hand

**Real methodology finding, 2026-08-30 (via a TSB consult that investigated the
actual filesystem instead of web-searching, and found this by grepping local
disk, not by guessing).** Every composition built by this project before this
date was hand-authored from scratch — raw GSAP timelines, hand-picked colors,
improvised motion — without ever routing through the real Skill layer already
installed alongside the CLI. That layer exists specifically so agents don't
reinvent palettes and motion recipes per render. **Hand-authoring raw HTML is
now the fallback, not the default** — always check the real routing table
below first.

**Entry point: invoke the `/hyperframes` skill itself first**, not
`/hyperframes-core` or a blank `init`. It runs a real state check (existing
`BRIEF.md`? existing project? fresh creation?) and then routes to one of these
workflows by matching the requested *deliverable*:

| Priority | Deliverable | Workflow |
|---|---|---|
| 1 | Port of existing Remotion source | `/remotion-to-hyperframes` |
| 2 | Pitch deck / navigable interactive deck | `/slideshow` |
| 3 | Plain captions on existing talking-head footage | `/embedded-captions` |
| 4 | Designed overlays on existing talking-head/interview footage | `/talking-head-recut` |
| 5 | Beat-synced video from a music track, no narration/site capture | `/music-to-video` |
| 6 | Short, unnarrated, motion-first unit (usually <10s) | `/motion-graphics` |
| 7 | Explain a GitHub PR from a reference | `/pr-to-video` |
| 8 | Market/showcase a website, product, or company from a URL/brief | `/product-launch-video` |
| 9 | Explain a topic/article/notes with invented visuals, no product capture | `/faceless-explainer` |
| 10 | Hand-drawn/illustrated story: 7-9 illustrations, line-art-reveal + color-fill animation | `/handdraw-story-video` |
| 11 | Anything else | `/general-video` |

This covers the real use case this project actually has (agent-driven promo/
explainer/social videos for its own tools) — `/product-launch-video` is very
likely the right route for a "make a promo for X tool" request, not
`/general-video`, and definitely not a hand-written `index.html`.

**Once routed, load domain skills on demand — never hand-roll what one of
these already owns:**

| Need | Skill |
|---|---|
| Design spec: concept, **palette**, typography, narration, beat planning | `/hyperframes-creative` |
| Motion: named rules, scene blueprints, transitions, runtime adapters | `/hyperframes-animation` |
| Composition structure, timing attributes, tracks, variables, determinism | `/hyperframes-core` |
| Seek-safe camera moves, punch-ins, SVG/3D keyframes | `/hyperframes-keyframes` |
| Registry blocks and components (see "Registry templates" below) | `/hyperframes-registry` |
| Images, icons, logos, audio, captions, grades, LUTs | `/media-use` |
| Audio mixing chains, ducking, submix buses | `/hyperframes-audio` |
| init/lint/check/snapshot/compare/batch/render/publish | `/hyperframes-cli` |

**`/hyperframes-creative` ships real, curated content — use it instead of
picking colors by eye:** 9 named palette sets with real hex values
(`dark-premium`, `neon-electric`, `jewel-rich`, `warm-editorial`,
`bold-energetic`, `clean-corporate`, `monochrome`, `nature-earth`,
`pastel-soft`) plus 12+ full frame-presets (`cobalt-grid`, `editorial-forest`,
`biennale-yellow`, and more).

**`/hyperframes-animation` ships 40+ named, production-grade motion rules**
(`rules-index.md` catalogs them by category — Text & Typography, Data &
Stats, Camera & Viewport, and more) — each already engineered to this
project's own determinism contract (single paused GSAP timeline, seek-safe
both directions, no `Math.random`/`Date.now`, transform/paint-only
properties, capped stagger). Pick 2-4 named rules per scene and compose them
— e.g. `kinetic-beat-slam` for punchy taglines, `chromatic-glitch` for a
tech/hacker beat, `chart-scrub-readout` for a data reveal, `stat-bars-and-fills`
for a growth/progress visual — rather than writing the equivalent GSAP by
hand and re-deriving the same seek-safety rules every time.

**Before the first render-affecting command on an existing project**, check
the CLI version pin:
```bash
npx hyperframes@latest upgrade --project . --check
```
Apply (`npx hyperframes@latest upgrade --project .`) and re-verify with
`npx hyperframes check` if it reports the project behind; report the old and
new version either way.

## Cost-efficient iteration & verification (mandatory, 2026-08-31)

**Real finding, 2026-08-31, from a direct usage-cost investigation after a
single long session burned a large share of the user's usage limits.** Every
video built before this date iterated and verified at full production cost
every single time — no draft passes, no downscaled QA frames, no composite
strips. None of the individual findings below are new tooling; every one is
capability that already existed in this CLI or this project's own
CLAUDE.md and was simply never used. Apply all four as the default workflow,
not just for expensive/large jobs:

**Real fix upgrade, 2026-09-01 (a TSB/consult-second-brain audit of token
usage found that all 4 points below were still prose rules — the exact
failure mode CLAUDE.md §6 calls a "deterministic violation," whose correct
remedy is a hook/script, not another sentence the model can silently skip
under time pressure). Points 1-3 are now enforced by two real, tested
wrapper scripts instead of relying on remembering a flag or a filter
string:**

1. **Iterate in draft quality; render full quality exactly once, on the
   version actually being delivered.** Use
   `Z:\Projects\Tools\hyperframes\hf-draft-render.sh` in place of calling
   `hyperframes render` directly — it defaults to `--quality draft`
   automatically unless you either pass `--quality` explicitly yourself or
   use its `--final` flag for the one deliberate full-quality pass. Only the
   final, user-approved cut should ever use `--final`. Run
   `npx hyperframes benchmark` once per machine/project to confirm
   worker/setting defaults are actually tuned, rather than assuming them.
2. **Downscale extracted verification frames — do not Read them at native
   render resolution.** Use
   `Z:\Projects\Tools\hyperframes\hf-qa-frame.sh <video> <t> <out.png>` for a
   single frame — produces a real 960px-wide PNG with no way to accidentally
   skip the downscale. Reserve full native resolution (a plain
   `ffmpeg -frames:v 1`, no wrapper) for the final pre-delivery spot-check
   only.
3. **Prefer one composite frame-strip over N separate single-frame Reads.**
   Same script, strip form:
   `hf-qa-frame.sh <video> <out.png> <t1> <t2> <t3> ...` — composites however
   many timestamps you give it into one downscaled, horizontally-stacked PNG.
   Use this whenever checking more than 1-2 timestamps in a single
   verification pass. This is
   the direct video-equivalent of CLAUDE.md §14's "targeted reads over
   whole-file dumps" rule — that rule was written for text files and was
   never being applied to image verification; treat it as covering both.
4. **Actually run the version-pin check on every resume of an existing
   project, not just once per session.** The check below already existed in
   this file — the gap was never running it, not the check being missing:
   it already caused one real incident on a sibling project (a skill-layer
   copy drifted stale mid-session, caught only by accident). Treat "resuming
   a pinned hyperframes project after any gap" as the trigger, not just
   "first render command of a fresh session":
   ```bash
   npx hyperframes@latest upgrade --project . --check
   ```

## What this actually does

Write a normal HTML page (CSS, GSAP/Three.js/Lottie animation, real timing
metadata), then this tool drives headless Chrome + FFmpeg to capture and
encode it into a real MP4/WebM/MOV/GIF. It was built explicitly for AI
agents to operate directly — no video-editing software involved.

## Trigger

- The user asks for a promo, demo, explainer, or any video to be made.
- A Discord message requests a video, optionally with screenshots/context
  attached (see "Discord-driven video requests" below).
- Upgrading or evaluating this project's own video-generation capability.

## The real, fast/clean recipe (default — use this unless told otherwise)

Verified live, repeatedly, this session:

```bash
node Z:\Projects\Tools\hyperframes\packages\cli\dist\cli.js init <name> --example <template> --non-interactive
# write real index.html content -- see "Writing the composition" below
node Z:\Projects\Tools\hyperframes\packages\cli\dist\cli.js render --quality standard
```

- **Native 1080p + `--quality standard`** renders a ~18-20s clip in
  **~25-30 seconds** on this machine. This is the default — do not reach
  for `--resolution 4k --fps 60` unless the user explicitly asks for
  broadcast-grade output; that combination measured **~1m53s** for the same
  clip, a real ~4x cost, for quality most viewers (especially on a phone)
  won't be able to tell apart from 1080p.
- **For a phone-sized file**, downscale the rendered 1080p output with
  FFmpeg rather than asking the renderer for a smaller size directly — the
  tool's own `--resolution` presets only scale *up* (integer multiples of
  the composition's native size), never down:
  ```bash
  ffmpeg -y -i input.mp4 -vf scale=1280:720 -c:v libx264 -crf 20 -preset fast output-720p.mp4
  ```
- **Rough duration-to-render-time scaling** (measured, not estimated): at
  1080p/standard, a 20s clip took ~27s → roughly **1.25s of render time per
  1s of video** for GSAP/CSS-level content. A 5-minute video is a real
  ~6-minute render; 10 minutes is a real ~12-13 minutes. No software-imposed
  duration cap exists.

## Writing the composition

Real HTML, not a black box: `id="root"` with `data-composition-id`,
`data-start`, `data-duration`, `data-width`, `data-height`; GSAP timeline
driving element animation, registered as `window.__timelines["main"]`. The
bundled `--example` templates (`blank`, `product-promo`, `kinetic-type`,
`motion-blur`, `vignelli`, `startup-pitch`, and others under
`registry/examples/`) are real starting points — **`blank` is a genuinely
empty black canvas by design**, not a bug; pick a content template for
anything meant to show actual content (a real user confusion this session:
a "blank screen" report turned out to be exactly the literal blank
template used by mistake).

## Real GPU shader transitions (real cinematic upgrade, verified live)

`@hyperframes/shader-transitions` — 14 real GPU-accelerated scene
transitions (`light-leak`, `cinematic-zoom`, `sdf-iris`, `glitch`,
`domain-warp`, `whip-pan`, and more; see the package's own README for the
full table). Load via CDN and wrap your scene timeline:

```html
<script src="https://cdn.jsdelivr.net/npm/@hyperframes/shader-transitions/dist/index.global.js"></script>
```

```js
HyperShader.init({
  bgColor: "#0a0b0d",
  accentColor: "#5b8cff",
  scenes: ["scene-1", "scene-2", "scene-3"],  // each MUST also carry class="scene"
  transitions: [{ time: 3, shader: "light-leak", duration: 0.8 }],
  timeline: tl,  // your existing GSAP timeline
});
```

**Real gotcha, verified live**: every element listed in `scenes` must carry
the literal CSS class `scene`, not just a matching `id` — a scene div
missing that class fails silently in the browser console
(`[HyperShader] init(): elements found but missing .scene class: <id>`)
and the render otherwise "succeeds" without the transition ever applying.
Always check the render log for this line before trusting a shader-heavy
render. Also real: shader transitions roughly **triple the per-frame
capture cost** and the tool automatically reduces worker count to
compensate (`Reduced auto worker count ... to avoid Chrome compositor
starvation`) — budget render time accordingly, not the plain 1.25x/second
rule above.

## Run TTS and rendering concurrently, not sequentially (real fix, 2026-08-30)

**Real bottleneck found from a direct user question about slow Discord
delivery:** narration generation and video rendering don't depend on each
other -- only the final combine step needs both -- but every version built
earlier this session ran them one after another anyway. Use
`Z:\Projects\Tools\hyperframes\render_with_narration.py` instead of doing
this by hand:

```bash
python Z:\Projects\Tools\hyperframes\render_with_narration.py <project_dir> <narration_text_or_.txt_file> \
  --voice en-US-AvaNeural --resolution 1280x720 -o renders/final.mp4
```

It launches `edge-tts` and `hyperframes render` as two real concurrent
subprocesses, waits for both, then combines with FFmpeg. Verified live:
total wall time (30.0s) came out only marginally higher than the render
alone (28.6s) -- narration generation fully overlapped and added
effectively zero extra time, versus ~35-37s doing the same two steps
sequentially. The saving scales with however long the narration step takes
relative to the render, so it matters more on longer narration/shorter
renders than the reverse.

Real remaining bottleneck this does NOT fix: shader transitions still
roughly triple render cost (confirmed: worker count drops from 6 to 3 automatically),
and there's a real one-time ~50s Chrome calibration cost sometimes seen on
the first shader-enabled render of a session. Neither is a defect to
silently work around -- they're the real cost of that specific feature;
skip shader transitions for a genuinely fast turnaround if speed matters
more than the transition polish for a given request.

## Real local audio (no accounts, no tokens — verified live)

### Narration — default voice is MS Ava (`en-US-AvaNeural`)

**Standing default, set 2026-08-30 by direct user instruction ("Make MS AVA
the default voice. I will ask for Kokoro on demand"):** use `edge-tts`
(free, no account/API key — wraps Microsoft Edge's own Read Aloud service)
with voice `en-US-AvaNeural` for every narration unless the user explicitly
asks for Kokoro or another voice. This is not an arbitrary pick — it's the
exact real voice ARIA Supervisor's own config already uses
(`TTS_VOICE = "en-US-AvaNeural"` in `vendor/aria/variants/personal/src/config.py`),
confirmed live by reading that file directly.

```bash
pip install edge-tts   # one-time, free, no account
edge-tts --voice en-US-AvaNeural --text "..." --write-media narration.mp3
```

Verified live: produced a real 5.16s MP3, confirmed with `ffprobe`. Convert
to WAV first if a downstream step needs it (`ffmpeg -i narration.mp3 narration.wav`).

**Kokoro TTS remains available on request** (`kokoro-onnx` + `soundfile`,
also fully local/free) via the shared audio engine below — use it only
when the user asks for it by name, not as the default.

### Background music

The shared audio engine: `node <hyperframes>/skills/media-use/audio/scripts/audio.mjs --request ./audio_request.json --out ./audio_meta.json`

Request schema (the *real* one — do not guess): `{ provider?, lang?, speed?, lines: [{ id, text }], bgm: { mode, query?, prompt? } }`. A `voice: {...}` key does **not** exist and silently produces zero voices — this was hit live this session. This engine is the right path for Kokoro narration (`provider: "kokoro"`) and/or MusicGen; for the default Ava narration, use `edge-tts` directly as shown above instead.

- **Background music**: MusicGen (`facebook/musicgen-small` via `transformers`+`torch`) — fully local, free, no key. Verified live: generated real background tracks via the detached `bgm` pipeline (`bgm_pending: true` until `wait-bgm.mjs` confirms).
- Both TTS and BGM in this engine default to a HeyGen-account retrieval path first unless `mode`/`provider` explicitly force local generation — **always set `bgm.mode: "generate"` (or `"none"`)** if the user has said they don't want to pay or make an account.
- Combine narration + video with FFmpeg: `ffmpeg -i video.mp4 -i narration.wav -c:v libx264 -c:a aac -shortest -vf scale=1280:720 final.mp4`.

## Real layout and pronunciation gotchas (found live, 2026-08-30)

- **Never mix flex-centered elements with absolutely-positioned siblings
  using hardcoded pixel offsets in the same scene.** A real clipping bug:
  a flex-centered number element and an absolutely-positioned label above
  it (fixed `top: 340px`) overlapped because the flex-centered element's
  actual vertical position depended on viewport height, not the label's
  assumption. Fix: within one scene, either lay out everything with
  explicit absolute coordinates, or everything via flex — never mix the
  two positioning models for elements meant to relate to each other.
- **TTS mispronounces acronym-style names read from their literal
  spelling.** "A.R.I.A." was read as separate letters instead of the
  intended word. Fix: keep the on-screen text as the correct visual
  spelling, but phonetically respell the name in the *narration script
  text* sent to the TTS engine (e.g. "Ah-ree-ah") — this is the standard,
  reliable workaround; do not expect a TTS engine to infer intended
  pronunciation from a stylized acronym.
- **"Text centered on a background with a fade" is not real design, even
  with shader transitions between scenes.** Real upgrade applied (see
  `frontend-god-mode`'s own principles, ported from web UI to video
  composition): a canvas-based animated background element (a real,
  seeded particle-network in this case, not a static CSS grid),
  glassmorphic panels for depth (`backdrop-filter: blur`, layered
  shadows, subtle gradient borders), a real 3-way type pairing (a display
  face, a body/sans face, a mono face for data — not just one font doing
  everything), word-by-word staggered reveals instead of single-block
  opacity fades, and asymmetric per-scene layouts (content anchored left,
  right, or off-center) instead of every scene being centered text.

## New visual capabilities, verified live (2026-08-30)

Wired in and verified per direct user instruction ("New visual capabilities"
— Three.js/3D, batch/templated rendering, automated visual QA). Do not treat
these as untested bundled features anymore; every claim below has a real
rendered artifact behind it.

### Three.js / WebGL

Real, documented `hf-seek`-driven contract (see the bundled
`skills/hyperframes-animation/adapters/three.md`) — not `requestAnimationFrame`,
which would drift out of sync with capture:

```js
function renderAt(time) {
  mesh.rotation.y = time * 0.7;
  renderer.render(scene, camera);
}
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
renderAt(window.__hfThreeTime || 0);
```

**Two required attributes on the root composition div, both real, both
caught by `npx hyperframes lint` before ever wasting render time:**
- `data-duration="<seconds>"` — required because Three.js content has no
  auto-inferable duration (no GSAP timeline/CSS/WAAPI signal for the runtime
  to read).
- `data-no-timeline` — required whenever there's no `window.__timelines`
  registration at all (true for a pure-Three.js scene). Without it, the
  render engine polls for a timeline registration for up to **45 seconds
  per render** before giving up — a pure waste on a composition that will
  never register one. Confirmed live: a 5s clip rendered in 11.1s with the
  attribute present; lint flags `missing_data_no_timeline` immediately if
  it's missing. Always run `npx hyperframes lint` before rendering any new
  composition — this exact gotcha is cheap to catch and expensive to hit at
  render time.

### Batch / templated rendering (`render --batch`)

One composition, many outputs, driven by declared variables — confirmed
live with two genuinely distinct rendered MP4s (different headline text,
different accent color) from one template:

```bash
npx hyperframes render --batch rows.json \
  --output "renders/{name}.mp4" --batch-concurrency 1 --strict-variables
```

`rows.json`: `{"rows":[{"name":"alpha","headline":"...","accent":"#..."}]}`.
Real rules confirmed:
- Every key referenced in `--output`'s `{...}` placeholders — including one
  used only for the output filename, like `name` — must ALSO be declared in
  the composition's `data-composition-variables`, or `--strict-variables`
  aborts the whole batch with `Variable "X" is not declared`. Declare a
  cosmetic `name` variable even if nothing in the HTML binds to it.
- `--strict-variables` validates every row before any rendering starts —
  worth always using in an agent-driven pipeline so a typo in row 5 doesn't
  waste time rendering rows 1-4 first.
- Output is a real `manifest.json` per row (variables, status, timing,
  output path) — check `completed`/`failed` counts there, not just the
  CLI's own exit code, before declaring a batch run trustworthy.
- Same `data-no-timeline` rule applies if the template has no GSAP timeline.

### Automated visual QA (`compare` / `grade-compare`)

Two different tools for two different questions — confirmed live, both:

- **`compare`** takes composition *sources* (project directories or `.html`
  files), not rendered videos — `compare renders/a.mp4 renders/b.mp4` fails
  with `is not a composition input`. Use it to diff variants of a
  composition (e.g. two candidate designs, or the same project against
  itself with different `--variables`) at a shared timestamp into one
  labeled contact sheet.
- **`grade-compare`** takes an actual reference frame (image or first frame
  of a video) and renders labeled color-grade candidates from
  `--grades <json>` or `--luts <a.cube,b.cube>` next to a baseline. Two real
  path gotchas: `--for` and `--grades` both resolve **relative to
  `--project`** (default cwd), not to each other — copy/reference files
  accordingly rather than assuming cwd-relative paths just work.
- **Real bug found and worked around, confirmed via source read
  (`packages/cli/src/capture/captureCompositionFrame.ts`):**
  `grade-compare`'s `--timeout` flag only controls the *render-ready* wait,
  not the initial page navigation, which has its own hardcoded 10-second
  timeout unrelated to `--timeout`. On this machine the first navigation
  consistently exceeded that 10s and failed with `Navigation timeout of
  10000 ms exceeded` regardless of `--timeout`'s value. Fix, confirmed
  live: set the env var the CLI actually reads for this
  (`PRODUCER_PAGE_NAVIGATION_TIMEOUT_MS=30000`), e.g.
  `PRODUCER_PAGE_NAVIGATION_TIMEOUT_MS=30000 npx hyperframes grade-compare ...`.
  If a `compare`/`grade-compare`/`snapshot` call times out on navigation
  specifically (not render-ready), reach for this env var before assuming
  the machine or the composition is broken.
- Both tools cap at 16 candidate variants per sheet (17 with grade-compare's
  default baseline cell) — split larger comparisons into multiple runs.
- Treat both as **review surfaces, not quality gates**: command success
  means the sheet was generated, not that the result looks right — inspect
  the actual PNG (Read tool) before trusting either.

## Cinematic finishing pass (`cinematic_grade.py`, verified 2026-08-30)

`Z:\Projects\Tools\hyperframes\cinematic_grade.py` — a real, project-agnostic
FFmpeg-only color-grade pass (bloom, chromatic aberration, vignette, film
grain, filmic tone curve) that applies to **any** hyperframes render,
regardless of runtime (CSS/GSAP/Three.js/whatever). Chosen over a Three.js-
only postprocessing package specifically because it upgrades every
composition uniformly and adds zero new dependencies (FFmpeg is already
required). Run it as a last step after combining video+narration:

```bash
python Z:\Projects\Tools\hyperframes\cinematic_grade.py input.mp4 -o output_graded.mp4 --preset standard
```

Presets: `subtle` / `standard` / `heavy`. It's a plain absolute-path Python
script — works from any project directory, no per-project install needed.

**Two real bugs already found and fixed in it — do not reintroduce either:**
- **Color-cast bug**: piping the raw 5-stage filter chain straight to
  libx264 produced a strong magenta/purple cast (confirmed: identical graph
  rendered clean to PNG, cast appeared only once encoded to MP4) — root
  cause was an implicit full-range/limited-range RGB↔YUV renegotiation
  across the filter graph. Fixed by pinning `format=rgb24` immediately after
  decode so the whole chain shares one consistent working space. Already
  fixed in the script — don't strip that `format=rgb24` if editing the
  filter graph.
- **Filesize bug**: the film-grain `noise` filter is wildly nonlinear in
  cost on this content — `c0s=5` alone inflated a 78.9s 1080p clip from
  18.5MB to 300MB (confirmed: isolating just the grain filter measured
  ~17Mb/s vs ~1.17Mb/s with no grain). Grain values of 1-3 cost almost
  nothing extra and look visually identical to 5+. The presets are
  deliberately capped low (`{1,2,3}`) — never raise grain above ~4 without
  re-checking output file size. Also uses `-tune grain` (x264's purpose-
  built mode for exactly this) and `crf 21` (visually indistinguishable
  from 18 for delivery, much cheaper).

## WebGPU is real on this machine (fixed 2026-08-30) — unlocks liquid-glass + TypeGPU

**Real, verified fix, not a workaround.** WebGPU device creation was failing
with `dxil.dll ... Windows Error: 87` inside Dawn (Chrome's WebGPU backend)
when using the bundled Playwright-managed `chrome-headless-shell`. Copying
`dxil.dll`/`dxcompiler.dll` from a real installed Chrome into that
headless-shell's own directory did **not** fix it (same error) — the real
fix is simpler: **point the renderer at the machine's real, full Chrome
install instead of the bundled headless-shell.**

```bash
PRODUCER_HEADLESS_SHELL_PATH='C:\Program Files\Google\Chrome\Application\chrome.exe' npx hyperframes render ...
```

**Two real gotchas that cost real time finding, both path-format issues, not
capability issues:**
- The env var's value must be a **native Windows path** (backslashes). A
  git-bash-style `/c/Program Files/...` path is silently not translated for
  environment variable values the way it is for command-line arguments —
  the render fails with a generic "browser not found," not an obvious
  path-format error.
- Modern Chrome's actual `chrome.exe` launcher lives directly in
  `...\Google\Chrome\Application\`, **not** inside the versioned subfolder
  (`...\Application\<version>\`) — that subfolder holds the DLLs/resources
  only. Pointing at the versioned subfolder produces the same generic
  "browser not found" error.
- The tool caches its resolved browser choice — a build showing `◇ Browser:
  cache` in its own render log is not honoring a same-run env var override;
  this is expected, not a bug, but easy to mistake for the override
  silently failing.

**Confirmed live** with a minimal WGSL compute+render composition:
`adapter.info` reported `amd / rdna-2` and a real animated WGSL fragment
shader rendered correctly — genuine GPU-accelerated WebGPU, not a software
fallback. This unlocks, with zero new vendoring: the whole `typegpu` runtime
adapter (see `hyperframes-animation/adapters/typegpu.md`) and the
liquid-glass registry blocks (`ios26-liquid-glass`, `macos-tahoe-liquid-glass`,
`vfx-liquid-glass`, `liquid-glass-*`) that were vendored but previously
unusable on this machine. Do **not** re-attempt the DLL-copy approach if this
regresses — go straight to the `PRODUCER_HEADLESS_SHELL_PATH` override above.

## Registry templates — `hyperframes add` (verified 2026-08-30)

The tool ships with a real, large template/component registry (150+ items:
social-app mockups, liquid-glass UI, transitions, VFX, lower-thirds, maps,
code-snippet themes) — this is what hyperframes.dev's public gallery
(Notification Cascade, Share-Sheet Carousel, AI Chat Reveal, Message Thread
Reveal, Notes Reveal, **ChatGPT Exchange**, **Claude Exchange**, Slack
Notification Ad) is built from, and the full set already lives locally at
`Z:\Projects\Tools\hyperframes\registry\blocks\` — no scavenging needed, it's
already vendored. **Use the real, dedicated `hyperframes-registry` skill**
for the actual install/wiring workflow rather than guessing syntax.

Quick reference, confirmed live end-to-end (installed, wired, rendered,
verified via extracted frames):

```bash
npx hyperframes init <name> --example blank --resolution portrait --non-interactive
cd <name>
npx hyperframes add chatgpt-exchange --no-clipboard --json   # writes compositions/<name>.html + assets + TEMPLATE.md
```

The printed snippet needs manual completion before it works — add
`data-composition-id` (must match the block's own internal ID, `grep` the
installed file for it), `data-start`, and `data-track-index`:

```html
<div
  data-composition-id="chatgpt-exchange"
  data-composition-src="compositions/chatgpt-exchange.html"
  data-start="0" data-duration="14.9" data-track-index="1"
  data-width="1080" data-height="1920"
></div>
```

Also update the root `#root` div's own `data-duration` to match. Each
block's `TEMPLATE.md` (installed alongside it) is a real editing contract —
read it before changing any variable; some fields are length-locked or
protected (e.g. the ChatGPT Exchange block will not let its own app-shell
UI take on the video's brand colors/fonts).

**Real pre-existing bug found in a vendored block, not something we
introduced**: `code-snippet-dark-2026` fails `subcomposition_root_styled_by_class`
lint (root styled by its own CSS class instead of `#root`) — confirmed
non-blocking (the renderer's own #1886 mitigation still renders it
correctly), but expect that lint warning specifically on this block.

## Global npm install vs. the vendored copy — a real gotcha (found 2026-08-30)

If `npx hyperframes` fails with an `npx` lock-file error on this machine
(seen on a network-mapped `Z:\` drive — coarse filesystem timestamps trip
npx's lock check), the fix that was reached for was `npm install -g
hyperframes`. **That creates a second, separate installation** — it does
NOT share telemetry settings or anything else with the vendored
`Z:\Projects\Tools\hyperframes` copy this Skill is built around, and it has
no access to `cinematic_grade.py` (which lives only in the Tools folder,
not inside the npm package). Confirmed live: a fresh global install had
telemetry still enabled.

If you hit the npx lock issue and reach for a global install as the
workaround: **run `hyperframes telemetry disable` on it too** (telemetry
disable is per-installation, not machine-wide), and still reach for
`Z:\Projects\Tools\hyperframes\cinematic_grade.py` by its absolute path for
the finishing pass — don't skip it just because the render itself came from
a different `hyperframes` binary.

## Anti-repetition fingerprint check (adapted from `scrollcraft`, 2026-09-01)

**Real, repeated problem this fixes**: a video getting explicitly rejected
for "feeling too similar to a prior video" and needing a full restart — a
rule to not repeat past work existed, but nothing deterministic ever caught
the overlap before delivery. Ported from the `scrollcraft` Claude Code
skill's own `FINGERPRINTS.md` mechanism (MIT, `nateherkai/scroll-craft`) —
same idea, adapted from scroll-driven websites to video compositions.

**Before finalizing any composition's creative direction** (palette,
type-pairing, motion-rule selection, structural shape) and definitely before
a final-quality render: check the planned choices against
`Z:\Projects\Tools\hyperframes\FINGERPRINTS.md` — a shared registry across
every project using this tooling. **A new build must differ from EVERY row
in that table on at least 3 of its 5 named dimensions** (palette,
type-pairing, motion-rule set, structural shape, signature element — the
last one free by definition). If a planned build fails against any single
row, change the plan before rendering, don't discover it after the user
watches it.

**After shipping**, append one row to that file — this only works if it's
actually kept up to date; an unpopulated or stale registry has zero real
constraining power.

## Known gaps (real, checked, not guessed)

- **No verified path to full songs with singing vocals on this project's
  hardware.** `ACE-Step`, `YuE`, and `DiffRhythm` (all Apache-2.0, all
  real) were investigated live — none document AMD GPU support, and
  ACE-Step's own dependencies (`diffusers` vs. the `torch==2.4.1` pin
  `torch-directml` requires) hard-conflict at import time on this exact
  hardware, confirmed by real execution, not assumed. A DirectML patch was
  attempted and added (see `Z:\Projects\Tools\scavenge-scout\EXTERNAL_SOURCES\ACE-Step`'s
  `pipeline_ace_step.py`) but the dependency conflict blocks it before the
  GPU question is even reached. Do not re-attempt without first resolving
  that conflict (pin an older `diffusers` compatible with `torch==2.4.1`,
  verify ACE-Step's own code doesn't need newer `diffusers` features) or a
  genuinely AMD-tested alternative surfacing.
- **`gcui-art/suno-api` and similar "Suno API" wrappers are deliberately
  excluded.** Confirmed live: it automates Suno's private web app with
  browser automation + a paid CAPTCHA-solving service to bypass their bot
  protection, not a real API. Its own docs admit this could violate Suno's
  ToS. Do not vendor this regardless of how convenient it looks.
- **Heavy academic video-generation research** (camera-controlled video
  diffusion models like `GEN3C`, `SymphoMotion`, `VERTIGO`) surfaced in a
  scavenge-scout hunt but need serious NVIDIA compute clusters — not a
  practical fit for this machine. Revisit only if cloud GPU becomes
  acceptable or a lightweight equivalent surfaces.
- **Docker and `whisper-cpp` are optional and not installed** — only
  needed for `--docker` deterministic rendering and audio transcription
  respectively; neither blocks the real, verified capability above.

## Discord-driven video requests

The two real building blocks already exist and were confirmed by reading
the code directly, not assumed:

- `Z:\Projects\Tools\discord-bridge\src\discord_bridge.py`'s `poll_new()` /
  `check_for_new()` return raw Discord message dicts, which natively carry
  an `attachments` array (each with a real download `url`) — screenshots
  a user attaches are already reachable, no new code needed to receive them.
- `discord_bridge.send_file(file_path, content=...)` already uploads a
  real file (multipart/form-data) back to the channel with an optional
  caption — already the exact mechanism needed to deliver a rendered video.

**The workflow, when a live Discord message requests a video:**
1. Download any attached images via their `url` (real HTTP GET).
2. Read the message text for context (topic, tone, what to highlight).
3. Design and write a real HTML composition addressing the request — this
   is genuine creative/reasoning work, not a template fill-in; use real,
   accurate facts about whatever is being promoted (see `VISION.md`/
   `ADAPTERS.md`/`README.md` of the relevant project for ground truth,
   the same discipline used for the real ARIA Supervisor promo built this
   session — never invent marketing claims).
4. Render using the fast/clean recipe above.
5. `discord_bridge.send_file(rendered_mp4_path, content="<short caption>")`.

This is intentionally **not** a separate standalone bot service — it's a
capability of whatever session is already listening to Discord (the
steward loop / `discord-listen-then-steward`), since designing a genuinely
good composition needs real reasoning about the request, not a fixed
script. Treat a Discord video request exactly like any other live
instruction per `autonomous-project-steward`'s own Discord-reporting rules.

## Frontend design quality — route through the real skills, don't freehand

For anything beyond a quick internal test render, invoke `frontend-god-mode`
or `awwwards` (already installed in this project) for the actual visual/
motion design before writing the composition HTML — this project's own
frontend rule bans generic AI-tells (default Inter font, purple-to-blue
gradients, filler copy) and this applies to video compositions exactly the
same as any other UI surface. A hyperframes composition is still a real
piece of visual design; don't skip the craft discipline just because the
output is a video file instead of a webpage.

## Boundaries

- Real telemetry exists (PostHog, disclosed, opt-out) — run
  `hyperframes telemetry disable` once per machine/checkout before real use
  (already done on this machine).
- Verify any new example/template's actual content before using it in a
  user-facing render — `blank` genuinely is empty; check others too rather
  than assuming from the name.
- Promoting/integrating this into another live product (e.g. wiring it
  into ARIA Supervisor's own avatar pipeline) needs that product's own
  explicit go-ahead per this project's supplier-only relationship with
  ARIA — building and verifying the capability standalone here does not.

## Completion

Complete when: a real MP4 exists on disk, independently verified with
`ffprobe` (not just trusted from the tool's own "Render complete" message),
and — if requested — delivered to the user (`SendUserFile` in-session, or
`discord_bridge.send_file` for a Discord-originated request).
