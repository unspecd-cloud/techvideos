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
| `PhoneLookDev` | Still image for tuning the 3D phone materials | still |
| `xiaomi18promax-vs-iphone18promax` | Xiaomi 18 Pro Max vs iPhone 18 Pro Max (Blender + Remotion) | 77 s |

**1. Install once** (Node 18+):

```bash
npm install
```

**2. Render a video.** Use a ready-made script:

```bash
npm run render          # Demo                → out/demo.mp4
npm run render:iphone   # iphone-16-17-18-pro → out/iphone-16-17-18-pro.mp4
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

Rendered files go to `out/`, which is git-ignored.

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
  lib/motion.ts            ← springAt / easeBetween / drift helpers (no linear motion anywhere)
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
  transitions/
    index.tsx              ← whipPan / zoomBlur / slide presentations + bezierTiming
    MotionBlurWindows.tsx  ← @remotion/motion-blur, switched on only while things move fast
    DirectionalBlur.tsx    ← speed-based streak blur between motion-blur samples
  three/
    PhoneModel.tsx         ← procedural phone (no logos, no images)
    Studio.tsx             ← environment reflections, 3-point lights, shadow floor, FloatingDevice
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

## Xiaomi 18 Pro Max vs iPhone 18 Pro Max (Blender + Remotion)

The phones are photoreal Blender renders (Cycles for hook and outro, EEVEE for the rest). Remotion adds all text, numbers, lines, tables and the edit.

| Path | What it is |
| --- | --- |
| `data/xiaomi18promax-vs-iphone18promax.json` | Every spec and price with its source (mi.com, apple.com; user-supplied values are marked) |
| `references/` | Photos used only as modeling references (never as textures) |
| `blender/phones.py`, `geo.py`, `materials.py` | Procedural 1:1 models built from the measurements in `MEASUREMENTS` |
| `blender/verify.py` | Orthographic renders overlaid on the reference photos → `review/overlays/` |
| `blender/shots.py` | Every camera / phone move as a function of time (one shared easing curve) |
| `blender/render.py` | Renders all shots → `public/renders/<mode>/<shot>/` |
| `src/videos/xiaomi18promax-vs-iphone18promax/timeline.json` | Section timing shared by Blender and Remotion |
| `public/screens/` | Rear-display and charging screen textures (rendered by Remotion, used by Blender) |

**Re-render everything** (Blender 5.3, NVIDIA GPU with OptiX):

```bash
# 1. screen textures (only after changing screens.tsx)
npx remotion still xvi-rear-clock public/screens/rear_clock.png
npx remotion still xvi-rear-wallpaper public/screens/rear_wallpaper.png
npx remotion render xvi-rear-charge public/screens/rear_charge.mp4 --crf=10
npx remotion render xvi-charge-xiaomi public/screens/charge_xiaomi.mp4 --crf=10
npx remotion render xvi-charge-iphone public/screens/charge_iphone.mp4 --crf=10

# 2. phones: preview = 50 % size, 32 samples, every 2nd frame (~8 min); final ≈ 2 h on an RTX 3060
blender -b --factory-startup -P blender/render.py -- --mode preview
blender -b --factory-startup -P blender/render.py -- --mode final
blender -b --factory-startup -P blender/render.py -- --mode final --shots hook,outro   # single shots

# 3. edit
npx remotion render xiaomi18promax-vs-iphone18promax out/xiaomi18promax-vs-iphone18promax.mp4 --props='{"mode":"final"}' --concurrency=12
```

Use `--props='{"mode":"preview"}'` to edit with the preview renders. `--frames 3` on `render.py` renders only 3 frames per shot as a timing probe.
