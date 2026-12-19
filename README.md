# SpecDrop – Remotion

Faceless TikTok comparison videos (phones, tablets, laptops). 1080×1920, 60 fps, Remotion 4 + TypeScript.

## Quick start

```bash
npm install
npm run studio          # opens Remotion Studio at http://localhost:3000
npm run render          # → out/demo.mp4 (H.264, CRF 18, yuv420p)
```

In Studio, pick **Demo** or **iphone-16-17-18-pro** in the left sidebar. Press space to play. To see the TikTok UI zones, set `showSafeZones` to `true` in the props panel on the right.
**PhoneLookDev** is a still for tuning the 3D phone materials.

## Rendering a composition

Every video is a Remotion *composition*, registered in `src/Root.tsx`:

| Composition ID | What it is | Length |
| --- | --- | --- |
| `Demo` | Showcase of every component (fictional devices) | 27.5 s |
| `iphone-16-17-18-pro` | iPhone 16 Pro vs 17 Pro vs 18 Pro comparison | 47 s |
| `s26ultra-vs-iphone18promax` | Galaxy S26 Ultra vs iPhone 18 Pro Max (differences, no winner) | 49.8 s |
| `PhoneLookDev` | Still image for tuning the 3D phone materials | still |
| `ModelLab` | Still: one blueprint phone from a reference-photo angle (props `phone`, `view`, `light`) | still |

**1. Install once** (Node 18+):

```bash
npm install
```

**2. Render a video.** Use a ready-made script:

```bash
npm run render          # Demo                → out/demo.mp4
npm run render:iphone   # iphone-16-17-18-pro → out/iphone-16-17-18-pro.mp4
npm run render:s26      # s26ultra-vs-iphone18promax → out/s26ultra-vs-iphone18promax.mp4
```

Or render any composition by ID:

```bash
npx remotion render <composition-id> out/<name>.mp4 \
  --codec=h264 --crf=18 --pixel-format=yuv420p --image-format=png --color-space=bt709
```

The codec, CRF, pixel format, PNG frames, colour space and ANGLE OpenGL are also set in `remotion.config.ts`, so `npx remotion render <id>` alone produces the same output.

**3. Render a single frame** (to check a layout):

```bash
npx remotion still iphone-16-17-18-pro out/frame.png --frame=600
```

**Useful flags**

- `--frames=0-299`: render only part of the video.
- `--concurrency=3`: fewer parallel tabs. Use this if a render times out (each frame mounts a WebGL canvas).
- `--props='{"showSafeZones":true}'`: overlay the TikTok UI zones.
- `--browser-executable=/path/to/chrome`: use a specific Chrome/Chromium if Remotion can't download its own.
- `--gl=swangle`: on a machine without a GPU (cloud server, CI), render WebGL in software. Slower, same picture.

Rendered files go to `out/`, which is git-ignored. Finished videos meant for download are copied to `videos/` and committed.

The Inter font is self-hosted in `public/fonts/` (official Google Fonts file), so renders work offline and behind proxies.

## Render settings (TikTok)

These are set in `remotion.config.ts` and repeated in the `render` script:

| Setting | Value |
| --- | --- |
| Codec | H.264 |
| CRF | 18 |
| Pixel format | yuv420p |
| x264 preset | slow |
| Frames | PNG (lossless, avoids banding and full-range `yuvj420p`) |
| Colour space | BT.709, limited range |
| OpenGL | ANGLE (needed for Three.js in headless Chrome) |

## Structure

```
src/
  theme.ts                 ← brand system: colours, Inter, easings, springs, timings, spacing, safe zones, 3D look
  lib/motion.ts            ← springAt / easeBetween / drift helpers; progress / presence for keynote entrances and exits
  lib/demoData.ts          ← fictional devices + round data (edit this to make a new video)
  components/
    Background.tsx         ← #0A0A0A + animated gradient + floating particles
    Hook.tsx               ← word-by-word pop-in headline
    RoundTitle.tsx         ← "ROUND 1/6" slide-in with rolling number
    SpecBar.tsx            ← spring bars; the winner glows in the accent colour
    CountUp.tsx            ← smooth number count-up (tabular digits)
    ScoreBoard.tsx         ← live score tally, pops when a point is awarded
    WinnerReveal.tsx       ← suspense → light burst → winner zoom
    SafeZoneGuide.tsx      ← debug overlay for the TikTok UI zones
    SpecColumns.tsx        ← keynote: 2 or 3 columns of values; identical values turn grey ("· Same")
    Tag.tsx                ← keynote: small outlined "ONLY" / "NEW" tag
    RangeBar.tsx           ← keynote: thin bar or range bar (e.g. zoom range on a log scale)
    PriceTable.tsx         ← keynote: storage options as rows, prices per device, ONLY highlight
    Outro.tsx              ← keynote: question, then follow + source line
  transitions/
    index.tsx              ← whipPan / zoomBlur / slide presentations + bezierTiming
    MotionBlurWindows.tsx  ← @remotion/motion-blur, switched on only while things move fast
    DirectionalBlur.tsx    ← speed-based streak blur between motion-blur samples
  three/
    PhoneModel.tsx         ← procedural phone (no logos, no images); with `blueprint` an exact model
    BlueprintPhone.tsx     ← millimetre-accurate phone from a PhoneBlueprint (lenses, buttons, stylus, cable, display stack)
    screen.ts              ← screen content system: wallpaper images, per-frame canvas textures
    ScreenSpill.tsx        ← light a bright screen throws onto the floor in front of it
    Studio.tsx             ← environment reflections, 3-point lights, shadow floor, FloatingDevice; ProductStudio (mirror-symmetric soft boxes)
    DeviceStage.tsx        ← transparent ThreeCanvas + slowly drifting camera
    DeviceModel.tsx        ← dispatcher: phone today; tablet and laptop to add
    geometry.ts / materials.ts / textures.ts / types.ts
  scenes/                  ← HookScene, RoundScene, PhoneShowcase
  Demo.tsx                 ← builds the timeline (scenes, transitions, score events, blur windows)
```

## `<PhoneModel>` props

| Prop | Type | Notes |
| --- | --- | --- |
| `color` | CSS colour | back glass colour |
| `size` | number | scale (1 ≈ 2 world units tall) |
| `camera` | `{ lenses: 2 \| 3, layout?: "vertical" \| "triangle" \| "row", positions?: [x,y][], bumpPosition?: "top-left" \| "top-center" \| "top-right", lensRadius? }` | set `positions` (−0.5…0.5 inside the bump) to override the preset layout |
| `frameMaterial` | `"titanium" \| "aluminum" \| "glass"` | PBR presets in `materials.ts` |
| `cornerRadius` | 0–0.5 | fraction of the body width |
| `screenGlow`, `wallpaper`, `highlight` | | screen emission, two wallpaper colours, highlight pulse |

### Exact models: `blueprint`

`<PhoneModel blueprint={...} color frameColor screenGlow stylusOut />` renders a specific phone from a
`PhoneBlueprint` (`three/types.ts`): official height/width/thickness in mm, corner and edge radius,
frame material, back finish (matte glass or anodized aluminum with glass window), camera layout
(`plateau` or individual `rings`, optionally on an island) with every lens, flash and sensor measured in mm
on the back, front camera (punch hole or island), optional stylus and the official finishes.
See `src/videos/s26ultra-vs-iphone18promax/phones.ts` for two examples. Light it with `<ProductStudio />`.

### Adding tablets and laptops

1. Create `three/TabletModel.tsx` / `three/LaptopModel.tsx`. Reuse `roundedSlabGeometry`, `roundedPlaneGeometry`, the material presets and `wallpaperTexture` / `screenGlowTexture`.
2. The prop types `TabletConfig` and `LaptopConfig` already exist in `three/types.ts`.
3. Turn on the matching `case` in `three/DeviceModel.tsx`. Wrap the model in `<FloatingDevice>` inside a `<DeviceStage>`, and it gets the same idle motion, shadow and lighting.

## House rules (built into the components)

- Movement uses `spring()` (presets in `SPRING`) or a bezier from `EASE`. Idle motion uses sine drift. Nothing moves linearly.
- Something is always moving: gradient glows, particles, device sway and bob, camera drift, text breathing.
- Every scene change is a `TransitionSeries` transition (whip, zoom or slide, in rotation) with motion blur. There are no hard cuts.
- Text stays inside `SAFE_RECT`: 150 px clear at the top, 400 px at the bottom, 120 px on the right.

## Making a new video

Edit `src/lib/demoData.ts`: contenders (name and `PhoneConfig`) and rounds (category, unit, values, `lowerIsBetter`). Round count, scores, the winner and all timings follow from that data.

## iPhone 16 Pro vs 17 Pro vs 18 Pro

- `data/iphone-16-17-18-pro.json`: every spec and price, each with its source URL (specs from apple.com). The 16 Pro and 17 Pro prices were supplied manually and are marked as unverified.
- `src/videos/iphone-16-17-18-pro/`
  - `data.ts`: turns the JSON into per-generation values and 3D model configs.
  - `timeline.ts`: beat lengths (seconds) and the keyframe helper, with one shared easing that wraps around the loop point.
  - `Stage.tsx`: the 3D scene, with camera keyframes, phone rotations and the camera drift.
  - `Overlay.tsx`: all text, using the three-column grid and the keynote typography from `theme.ts` (`KEYNOTE`).
  - `index.tsx`: the composition.

To change a timing, edit the beat lengths in `timeline.ts`; everything else follows.

## Galaxy S26 Ultra vs iPhone 18 Pro Max

- `data/s26ultra-vs-iphone18promax.json`: specs (samsung.com, apple.com), storage options, USD/EUR regular
  prices with discounts noted separately, source URL and check date for every value. Two values were added
  on request without an official source and are marked `user-provided`.
- `src/videos/s26ultra-vs-iphone18promax/`
  - `phones.ts`: the two blueprints (dimensions from the JSON, lens layouts, official colour names).
  - `timeline.ts`: every beat in order; a beat's text is gone exactly when the next one enters.
  - `Scene3D.tsx`: camera and phone keyframes (mm), one easing; the last 0.4 s replay the hook's start so the video loops.
  - `colors.ts`, `content.ts`: finish cycle; on-screen values and prices formatted from the JSON.
  - `index.tsx`: the composition (two-column `GRID2` layout, Samsung left, iPhone right).
  - `screens.ts`: everything the screens do over time (brightness ramp, charging, cable). The 3D screens and
    the `<CountUp>` numbers read the same curves, so they are always in sync.
  - `ModelLab.tsx`: comparison stills against the reference photos.
- `references/`: the reference photos the models were built from (modelling only, never used as textures),
  and `references/comparison/` with reference-vs-render sheets.
- `public/wallpapers/`: the official default wallpapers shown on the screens.
- Final file: `videos/s26ultra-vs-iphone18promax.mp4`.

### Screens

A blueprint phone takes `screen={{ texture, level }}`. `texture` is any `THREE.Texture` (use
`useScreenSurface()` from `src/three/screen.ts` for a canvas you redraw every frame), `level` is the
brightness (0 = off, ~0.9 = normal, up to ~2.5 = peak). The display is layered as content → camera cutouts
(punch-hole / Dynamic Island, always black) → a clear glass layer that only adds reflections.

Comparison stills: `npx remotion still ModelLab out/lab.png --props='{"phone":"iphone","view":"closeup","light":true}' --gl=swangle`
(views: `back`, `front`, `side`, `closeup`, `pen`).

