# SJSU Campus 3D — Design & System Document

An unofficial, 1:1, walkable 3D browser world of **San José State University (SJSU)** built with plain ES modules, Three.js, OpenStreetMap footprints, and open elevation data.

> **Unofficial Status:** This is an independent, unofficial student-style project. It does not use the official SJSU seal or trademarked logos.

---

## 1. Campus Scope, Origin & Bounds

The world covers **Main Campus**, surrounding **Downtown San José** blocks, and the full **1.5-mile South Campus corridor** across I-280.

| Setting | Value |
|---|---|
| **Campus** | San José State University (Main Campus + Downtown buffer + South Campus) |
| **Origin `(0, 0, 0)`** | `37.3352° N, -121.8812° W` (7th Street Plaza / Tower Lawn heart). The ground there is at about `y = -0.29` since the 3 m LiDAR heights |
| **Bounding Box `(S, W, N, E)`** | `37.3145, -121.8940, 37.3430, -121.8580` |
| **Area Size** | ~3.15 km (North–South) × ~3.19 km (East–West) |
| **Coordinate System** | Equirectangular local metres (`+x` east, `+z` south, `+y` up) |

### Areas Inside the Bounds
- **Main Campus:** Bounded by E San Fernando St, S 10th St, E San Salvador St, and S 4th St, as on the campus map PDF (including all 4 quadrants divided by Paseo de San Carlos and 7th Street Paseo).
- **Downtown SJSU & City Buffer:** San José City Hall, Plaza de César Chávez, Hammer Theatre Center (`HT`), Spartan Village on the Paseo (`SVP`), Alquist Building (`ALQ`), AS Childhood Development Center (`CDC`), AS Community Garden (`CG`), International House (`IH`), and the Naglee Park edge.
- **South Campus Corridor (1.5 miles south across I-280):** SJSU Art Foundry (1036 S 5th St), CEFCU Stadium, Spartan Athletics Center, Simpkins Stadium Center, Alan B. Simpkins Intercollegiate Athletics Building, Koret Center & Lot 9, East Fieldhouse, South Campus Parking Garage, Recreation/Soccer/Football/Baseball/Softball/Tennis/Beach Volleyball fields, and Spartan Golf Complex.

---

## 2. Signature Landmarks & Building Directory

Every building inside the bounds appears in 3D from OpenStreetMap footprints with realistic heights, campus-matched facade styles, and top-bar location info. The **Top 8 Signature Landmarks** below get hand-built architectural models researched from real ground-level photos.

### Priority Landmark List (Most Recognizable First)
1. **Tower Hall (`TH`)** — Historic Spanish Colonial Revival landmark (1910) and symbol of SJSU.
2. **Morris Dailey Auditorium (`MDA`)** — Historic auditorium attached to Tower Hall (modeled as a cohesive heritage cluster with `TH`).
3. **Washington Square Hall (`WSQ`)** — Classic cream stucco & terracotta-accented quad hall bordering Tower Lawn.
4. **Dr. Martin Luther King, Jr. Library (`KING`)** — Eight-story joint SJSU + City of San José library on 4th & San Fernando.
5. **Charles W. Davidson College of Engineering (`ENG`)** — Prominent multi-wing glass, concrete, and louver engineering complex.
6. **Diaz Compean Student Union (`SU`)** — Modern student hub along 7th St Paseo (houses the Welcome Center `WC`, Student Union Theater `SUT`, and Ballrooms A–C).
7. **Interdisciplinary Science Building (`ISB`)** — New eight-story modern glass-and-panel science tower on the southwest side.
8. **Spartan Recreation and Aquatic Center (`SRAC`)** — Modern athletic and aquatics complex with curved roofline and outdoor pool area.

*(Future expansion candidates after Phase 4: CEFCU Stadium, Provident Credit Union Event Center, Tommie Smith & John Carlos Statue Plaza, and Campus Village.)*

### Clarified Campus Map Abbreviations
The project building metadata table incorporates all official SJSU Location Key entries plus these clarified labels:
- `FOB` — Faculty Offices Building (between Spartan Memorial and Uchida Hall)
- `M-A`, `M-B`, `M-F` — Modular A, Modular B, Modular F (restricted staff/utility buildings). `M-F` is the Service Building, `w411543435`
- `CRC` — Career Center (north wing of Administration, `w25774774`)
- `MDA` — Morris Dailey Auditorium (at Tower Hall)
- `HTT` — Hal Todd Theater (studio theater inside Hugh Gillis Hall)
- `SUT` & `SU Ballrooms` — Student Union Theater (basement) & Student Union Ballrooms A–C (upper level)
- `MT` — Music Concert Hall / Music Theater (on the Music Building)
- `WSH` — Washburn Hall (residence hall; distinct from `SH` Sweeney Hall)
- `WC` — Welcome Center (ground floor, north side of Student Union)
- `9` (South Campus) — Marker next to Koret Center (likely Lot 9 parking/tailgate lot)

---

## 3. Look & Feel (Art Direction)

### User Direction (Verbatim)
> "normal day type of vibes, normal nature vibes and colors."

### Visual Interpretation for SJSU
The world uses clean, stylized low-poly geometry with flat colors, soft vertical gradients, two-tone sunlight with hue-keeping shade, and smooth aerial horizon fog. No photo textures, no PBR/normal maps, and no imported third-party 3D models.

- **Mood & Light:** Bright, natural Silicon Valley daylight — clear California blue sky, crisp warm sunlight, cool natural open shade (shade keeps the surface hue, never flat grey or purple), and soft haze in the distance. The clock and the light follow the real time in San José (`America/Los_Angeles`), from morning through golden hour to night with warm lit windows.
- **Architectural Palette (Derived from SJSU Campus):**

| Surface / Role | Primary Hex | Secondary / Shade / Trim | Where Used |
|---|---|---|---|
| **Sky (Daytime)** | `#5b9de0` (top) → `#9dc9f0` (mid) | `#d9ebfa` (horizon) / `#f5efe0` (sun horizon) | Sky dome & matching directional fog |
| **Heritage Stucco** | `#e8dfd0` | `#d4c7b2` (base/plinth) | Tower Hall, Washington Square Hall, Dwight Bentel |
| **Terracotta Roof / Trim** | `#b85a3a` | `#8f4027` (shadow edge) | Historic Spanish Revival roofs and accents |
| **Campus Brick** | `#a4553f` | `#7e3f2e` | Classic mid-century halls (e.g., Hugh Gillis, Sweeney) |
| **Modern Concrete / Panels** | `#d8d9d6` | `#b3b6b2` (recesses) | MLK Library, Engineering, Student Union, Garages |
| **Modern Glass** | `#3d5364` | `#2b3c4a` (deep recess) | ISB, SRAC, Student Union, Engineering curtain walls |
| **Lawn & Grass** | `#639948` | `#4d7d38` (clumps / patches) | Tower Lawn, Paseo lawns, South Campus fields |
| **Tree Foliage** | `#4c7e3b` (oaks) / `#3b6935` (redwoods) | `#6f9d4c` (sunlit tips / palms) | Campus groves, avenues, plazas |
| **Paseo & Paving** | `#cfc8bc` (paseo concrete) | `#9c968b` (sidewalks) / `#5a5e63` (asphalt roads) | 7th St Paseo, San Carlos Paseo, downtown streets |
| **SJSU Accent (UI & Props)** | `#0055A2` (Spartan Blue) | `#E5A823` (Spartan Gold) | Banners, bike/scooter trim, UI highlights, player outfits |

---

## 4. Gameplay, Controls & SJSU Culture

### Core Player Loop (GTA / Roblox-Style Campus Roam)
- **On Foot:** Walk (`WASD` / arrows), Sprint (`Shift`), Jump (`Space`), smooth third-person orbit camera (`Mouse` with pointer lock). Distance-driven walk/run cycle so feet do not slide.
- **Vehicles (Bicycle & E-Scooter):** Pick up or toggle a campus bicycle or e-scooter (`E` near racks/docks or quick-mount hotkey). Faster travel (essential for riding the 1.5-mile path to South Campus), leaning turns, wider camera pull-back, and speed FOV boost.
- **Top Building Info Notification Bar:** As the player walks or rides past a named building or plaza, a clean banner slides in at the top of the screen showing:
  - Building / place name and code (e.g., `Dr. Martin Luther King, Jr. Library (KING)`)
  - Short campus note, fun fact, or history (e.g., 1857 West Coast founding, joint city-university library, Silicon Valley talent pipeline, or commuter garage lore).
  - Checked on a lightweight uniform spatial grid (at most 4 checks/sec, zero per-frame allocation).
- **Minimap & Full Map:** Pre-painted campus canvas minimap showing player heading and nearby landmarks, plus a toggleable full map (`M`) with fast-travel points (e.g., Main Campus ↔ South Campus Shuttle).
- **Interiors:** Most halls stay closed. The Event Center arena and the campus parking garages can be walked.

### SJSU Signature Mechanics (Campus Culture)
1. **Fearless Campus Squirrels:** Noticeably bold, oversized squirrels roam near Student Union, Tower Lawn, and the Paseo. When the player walks close (especially on foot), nearby squirrels turn, scamper closer, and stare the player down for lunch.
2. **Dodging Clipboard Petitioners:** Animated petitioners stationed along 7th Street Plaza and Paseo de San Carlos step forward and wave clipboards when the player passes nearby—weaving past them without getting stopped is an optional campus mini-game/counter.
3. **Commuter & Campus Lore:** Passing North, South, West, and 10th Street parking garages surfaces "Parking Garage Hunger Games" campus humor in the top bar; academic buildings highlight SJSU's 1857 heritage and Silicon Valley engineering/CS/business pipeline.

### Target Devices
- **Desktop & Laptop (Primary):** 60 fps target (`~10 ms/frame` at `dpr 2` on High), keyboard + mouse controls.
- **Phones & Tablets (Yes):** Supported via touch-first detection:
  - Floating virtual thumbstick on the left (deflection controls walk/sprint), touch drag to orbit camera on the right, and large action buttons (Jump, Bike/Scooter, Map) on the bottom right.
  - Portrait FOV automatically widens (`55° → ~75°`).
  - Mobile-safe presets (max `2048` shadow map, capped render pixels `~2.0 M`, half-size painted ground canvases to keep memory safe on iOS Safari).

---

## 5. System Design & Infrastructure

### Architecture

```text
[Offline Bake Pipeline (Python)]
  Overpass API (OSM) ──┐
  Elevation (DEM)    ──┼─> tools/fetch_campus.py ─> data/sjsu.json
  SJSU Metadata/Lore ──┘   tools/pack.py         ─> data/pack/*.gz + manifest.json
  USGS 3DEP LiDAR    ────> tools/lidar_enrich.py ─> heights, trees and ground in data/sjsu.json
  OSM tags + LiDAR   ────> tools/fetch_streets.py + tools/measure_curbs.py ─> data/streets.json
  Tags + street photos ──> by hand               ─> data/street_marks.json (every marking and sign with its source)

[Static Web Client (Cloudflare Pages)]
  index.html (inline loader + HUD + building banner + touch controls)
  src/
    main.js          — boot, streaming data load, render loop, Auto quality scaler
    look.js          — shared palette, lighting uniforms, time-of-day keyframes, fog
    terrain.js       — heightmap mesh + CPU/GPU matched bilinear heightAt(x, z)
    ground.js        — painted land-cover canvas + roads/paseos + tree-free mask
    paths_geom.js    — crisp walks, roads and plaza edges as real geometry over the painted ground
    walks.js         — the foot walks as one joined concrete floor, with slabs and joints near the camera
    lawn_life.js     — students on the lawns: picnics, naps, a guitar, and the blankets under them
    pool_life.js     — swimmers, a ball game, loungers and two lifeguards at the pools
    activities.js    — things to do with G: the hint, the key and the button on the phone
    dog.js           — a student plays with a dog on the lawn by the library; a visitor can throw the ball or pet the dog
    soccer.js        — two students pass long balls on the lawn; a visitor can join and pass too
    volleyball.js    — two against two on the lawn west of Tower Hall; a visitor can take the place of one student
    volley_match.js  — the rules and the players of that game, as numbers only
    ball.js          — how a ball flies, bounces and rolls, for the games
    chat.js          — the chat panel: messages, mute, and why the server refused something
    meet.js          — one other visitor: the menu after a click, and the invitation to a private talk
    moves.js         — the wheel with waves and other moves, and the hint near other visitors
    photo_spot.js    — graduation photos at the arch of Tower Hall; a visitor can pose in cap and gown
    nature.js        — bees at the flower beds and falling leaves, near the camera
    street_edges.js  — campus streets at their measured width: curbs, sidewalks, crosswalks
    street_markings.js — lane lines, stop lines, bike lanes, arrows and red curbs on those streets
    street_signs.js  — static signals, signs and flexible posts (instanced)
    grass.js         — instanced grass tufts on the lawns near the camera
    buildings.js     — 250 m spatial chunks, shared procedural facade shader, pads
    landmarks/       — hand-built landmark builders registered by OSM ID
    trees.js         — instanced species prototypes + LOD tiers (mesh / impostor / blob)
    player.js        — walk, sprint, jump, swim, sit, 2D footprint collision, bike, e-scooter and Superman modes
    view.js          — how far the camera can go back before something is in the way
    avatar.js, avatar_design.js, avatar_shapes.js — the student character: poses, look, body shapes
    crowd.js         — draws many people with few draw calls
    students.js, student_routes.js — students on campus; the routes are written by tools/plan_student_routes.mjs
    seats.js         — every place to sit
    sky.js           — sky dome with moving clouds, stars, a moon and shooting stars
    san_jose.js      — the time in San José, for the clock and the light
    lamps.js, shadows.js, above.js — night lamps, soft shadows, shade seen from above
    ambience.js      — sounds: steps, birds, wind, fountains, soft music
    live.js, live_format.js, live_motion.js, others.js — the connection to other visitors, and how they are drawn
    greeter_talk.js, greeter_lines.js — what the people with a clipboard say
    landing.js, place_search.js — where a map click lands, and the search
    place_banner.js  — spatial grid lookup + top building notification bar + SJSU lore data
    campus_life.js   — fearless squirrels + 7th St clipboard petitioners
    street_props.js  — instanced benches, lamps, and blue/gold banners
    minimap.js       — pre-rendered minimap + full map overlay + shuttle fast-travel
    mobile.js        — pointer-event virtual joystick, drag-look, portrait FOV
    customizer.js    — name, hair, clothes and colors
    ui.js            — title flyover, settings panel
    debug.js         — dev-only window.toolkit handles (stripped from production build)
```

### Live visitors
Campus geometry, elevation, building notes, and lore ship as static gzipped files. Character customization and settings save locally in `localStorage`. Live presence and chat use a Cloudflare Worker and one Durable Object. The room stores nothing. There are no accounts. See [server/README.md](server/README.md).

### Hosting, Domain & Analytics Dashboard
- **Host:** **Cloudflare Pages** (Free tier).
  - **Why:** Unlimited free bandwidth (critical if the site goes viral—1 TB+ transfer stays free), fast global edge caching, automatic deploy previews per Git branch, and a free starter URL (`<project>.pages.dev`) until a custom domain is purchased later.
- **Traffic Dashboard:** **Cloudflare Zone Analytics + Cloudflare Web Analytics (Free)**.
  - Gives the exact traffic dashboard style (Total Requests, Data Transfer, Total Visits, Cache Hit Rate, Error Rate, and privacy-friendly pageview/visitor trends) at zero cost.

### Hard Performance & Asset Budgets
| Metric | Budget |
|---|---|
| Frame time (spawn, High, laptop dpr 2) | `<= 10 ms` (60 fps with headroom) |
| Single feature cost | `<= 0.5 ms` |
| One hand-built landmark | `<= 20,000` triangles, `<= 3` draw calls |
| Whole scene at spawn | `~100–150` draw calls, `~1–2 M` triangles |
| Initial download size (shipped gzip pack) | `~2–5 MB` total |
| Console / WebGL errors | `0` console errors, `glError === 0` |

---

## 6. Git, Branching & Release Workflow

- **Repository:** `KananIbadzade/sjsusimulator` (public).
- **Branches:**
  - `main` — default protected branch. The live site is built from this branch.
  - `kibadzade/<feature>` — short-lived feature branches from `main`, merged back through small pull requests.
- **Branch Protection Rules:** No direct pushes, no force pushes, and no branch deletions on `main`. All changes enter through pull requests.
- **Commit discipline:** Small, focused commits—one logical change per commit.
- **Ignored local files:** `.agents/`, `AGENTS.md`, `.snaps/`, `labs/`, `scratch/`, `dist/`, `data/osm.json`, `data-images/`, `improvements/`, and local videos stay out of Git.
- **Verification before every merge:** Before/after `toolkit.snap()` screenshots, `toolkit.bench()` frame-time check, `0` console errors, and `glError === 0`.

---

## 7. Phased Roadmap & Milestones

### Milestone 0 — Project Foundation & GitHub Setup
- [x] Reorganize workspace & initialize local Git repository (`main`)
- [x] Finalize `DESIGN.md` (bounds, landmarks, palette, mechanics, architecture)
- [x] Connect GitHub repository (`KananIbadzade/sjsusimulator`) and activate branch rulesets

### Milestone 1 — Playable Real SJSU Campus (Phase 1 MVP)
- [x] Update `tools/fetch_campus.py` to support an explicit `--origin` separate from bbox center (so `(0, 0, 0)` sits at 7th St Plaza while covering South Campus)
- [x] Bake `data/sjsu.json` from OpenStreetMap + elevation data for the 3.2 km × 3.2 km SJSU bounds
- [x] Load `sjsu` as the default dataset in `src/main.js` and verify spawn at 7th St Plaza / Tower Lawn
- [x] Snapshot & benchmark baseline real SJSU map (PR #1)

### Milestone 2 — SJSU Look, Natural Daylight & Top Building Info Bar
- [x] Apply SJSU natural daylight palette, sky dome, and directional horizon fog (`src/look.js`, `src/sky.js`; time-of-day selector tracked in Milestone 6)
- [x] Style ordinary SJSU buildings by zone/archetype (historic stucco/terracotta, mid-century brick, modern glass/concrete, parking garages) and add campus lawn trees
- [x] Build SJSU building directory & lore dataset (`src/sjsu_places.js` covering all PDF buildings + South Campus)
- [x] Build the top sliding **Building Info Notification Bar** (`src/place_banner.js`) with name, code, and short note/history (PR #2)

### Milestone 3 — Player Movement, Jump, Bicycle & E-Scooter
- [x] Upgrade player controller with walk, sprint, jump physics, and smooth third-person camera (`src/player.js`)
- [x] Add campus **Bicycle** and **E-Scooter** riding modes plus 6 campus docks (`src/vehicles.js`, PR #3)
- [x] Add pre-painted **Minimap**, full-screen **Campus Map (`M`)**, and Main Campus ↔ South Campus shuttle fast-travel (`src/minimap.js`, PR #4)

### Milestone 4 — Top 8 Hand-Built Signature Landmarks
- [x] Resolve exact OSM IDs, footprints, and heights for all 8 landmarks in `data/sjsu.json`
- [x] Model landmarks in parallel from real ground-level photos (under 20k tris / 1 draw call each; PRs #5–#11):
  1. Tower Hall (`TH`) & Morris Dailey Auditorium (`MDA`) — `w25774628` (8,908 tris)
  2. Washington Square Hall (`WSQ`) — `w25774768` (6,599 tris)
  3. Dr. Martin Luther King, Jr. Library (`KING`) — `w25774796` (14,300 tris)
  4. Charles W. Davidson College of Engineering (`ENG`) — `r22601` (14,396 tris)
  5. Diaz Compean Student Union (`SU`) — `w25774831` (16,836 tris)
  6. Interdisciplinary Science Building (`ISB`) — `w1078071070` (9,719 tris)
  7. Spartan Recreation and Aquatic Center (`SRAC`) & Connected Aquatics Complex — `w1078136775` + north/south aquatics pavilions `w1078136776` / `w1078136777` (16,084 tris, 1 draw call; connected 50m Olympic pool, lap/leisure pools, tall concrete + wood-louver perimeter walls, S 8th St gates, SW corner/south promenade & CV2 walkway)
- [x] Daylight visual review pass across all 8 landmarks loaded together (`78,894` tris in `7` draw calls, `4.0 ms` spawn, `0` errors; multi-hour time-of-day check follows in Milestone 6)

### Milestone 5 — SJSU Campus Life & Signature Mechanics
- [x] Add **Fearless Campus Squirrels** (six instanced squirrels near Student Union & Tower Lawn that approach, stare, and return home)
- [x] Add **Clipboard Petitioners** along 7th Street Plaza and Paseo de San Carlos with a session counter for clean passes
- [x] Instance six bike/e-scooter racks, clear building and path footprints, and keep the CEFCU shuttle landing 5 m from its rack
- [x] Add 15 benches, 17 lamps, and 17 Spartan blue/gold banners via `InstancedMesh` (3 draw calls; 0.1 ms median paired cost at spawn)

### Milestone 6 — Time of Day, Title Screen, Character Customizer & Mobile Support
- [x] Keyframe Morning, Afternoon (default), Golden Hour and Night with shared sky, sunlight, shade and fog uniforms
- [x] Light windows and lamps at night and review eight landmarks across all four presets (32 views)
- [x] Build a four-stop flyover, loading progress and error states; `toolkit.play()` skips the title transition
- [x] Preview both sides of the avatar and save skin, hair, top, and backpack colors locally
- [x] Share one Settings panel between the title and gameplay, with saved look sensitivity and a controls guide. The light follows San José time.
- [x] Cap touch rendering at 2 M pixels, halve the ground texture dimensions, adapt the HUD/map to safe areas and recover from graphics context loss
- [x] Add phone/tablet touch controls (floating left thumbstick, right drag-look, Jump/Ride/Map buttons)
- [x] Verify simultaneous move/look, cancellation, jumping, vehicle switching, shuttle travel and 75° portrait FOV in Chrome emulation (390 × 844, DPR 2)
- [ ] Verify on a physical phone browser

### Milestone 7 — Data Packing, Performance Pass & Cloudflare Pages Deploy
- [x] Pack `data/sjsu.json` into gzipped packs + `manifest.json` (`data/pack/sjsu.json.gz`, 558 KB; streamed via `DecompressionStream('gzip')` with `?rawdata` fallback, PR #24)
- [x] Implement Low / Medium / High / Auto quality presets, frame-time Auto resolution scaler, and two-tier distance tree LOD (`src/quality.js`, `src/trees.js`, PR #25)
- [x] Create production build script (`tools/build.mjs`: `esbuild` minify + content-hash, vendored `three@0.170.0`, stripped `debug.js`, leak guard, Cloudflare `_headers`, PR #26)
- [x] Run automated headless boot check (`tools/boot_check.mjs`: desktop `2433×1520` & mobile `780×1688`, `0` console errors, `0` external CDN requests, `window.toolkit === undefined`, PR #26)
- [x] Deploy the site to **Cloudflare Pages** at [https://sjsu-simulator.pages.dev/](https://sjsu-simulator.pages.dev/)
- [ ] Verify on a physical phone, then optionally submit to `stanfordsimulator.com/world` with user approval

---

## 8. V1.1 Realism & Studio Polish Plan

After V1 ships, accuracy and visual craft improve in four targeted waves—run like a small studio where the art director walks the map, flags spots by exact position, tunes visuals in local `labs/`, and dispatches parallel agents (each owning its own file) verified through `npm run check`.

### Tools & Open Data Stack (V1.1)
| Source / Tool | Role | License / Rule |
|---|---|---|
| **USGS 3DEP LiDAR (`CA_SantaClaraCounty_2020` EPT)** | Bare-earth terrain (Class 2), real measured heights for ~9,960 buildings (Class 6, preserving taller post-2020 OSM buildings like ISB), and exact campus tree positions/heights/crowns (Class 4–5 Canopy Height Model) | Public domain; credit USGS 3DEP in-game and in `README.md` |
| **USGS NAIP Aerial & Ground Photos** | Visual reference only for plaza paving, crosswalks, sports field lines, roof colors, and per-building facade style table | Never import map tiles or photo textures into the build |
| **Local Studio Tools (`labs/` + Flag-Spot `F`)** | Gitignored visual tuners (`labs/look.html`) and dev-only `F` hotkey copying `{ x, y, z, yaw, pitch, nearbyBuilding }` for exact art-direction briefs | Strictly dev-only; stripped from `dist/` by `tools/build.mjs` |
| **Parallel Landmark Agents** | Expand custom hand-built 3D architecture from photos, one file per landmark (`<= 20k` tris, `<= 3` draw calls each) | Verified side-by-side against viewed photos + `toolkit.bench(60)` |

### V1.1 Milestones (Post-V1 Polish)
- **M8 — USGS 3DEP LiDAR Realism Upgrade (`tools/lidar_enrich.py`):**
  - [x] Stream `CA_SantaClaraCounty_2020` EPT LAZ tiles covering SJSU's 3.2 km × 3.2 km bbox (98 tiles, 1.66 M points)
  - [x] Replace 90 m Copernicus terrain with LiDAR bare-earth DTM (`96×96` Class 2, despiked and hole-filled)
  - [x] Update ordinary building heights from LiDAR roof returns (`7,758 / 9,960` buildings measured, preserving taller post-2020 buildings like ISB)
  - [x] Extract real canopy-height tree positions, heights, and crown widths (`8,316` rendered LiDAR trees in `src/trees.js` with measured sizes, skipping roads/buildings)
  - [x] Re-pack `data/pack/sjsu.json.gz` (662 KB) and verify `4.6 ms` spawn frame time + `npm run check` (`PASS desktop` & `PASS mobile`, `0` errors)
- **M9 — Studio Art-Direction Workflow (`F` Flag-Spot + `labs/`):**
  - [x] Add dev-only `F` hotkey (`toolkit.flag()`) in `src/debug.js` to copy exact coordinates, camera yaw/pitch, and nearby building ID to clipboard
  - [x] Add local-only `labs/look.html` tuner (gitignored) for live sky, fog, sun, grass, and palette iteration
- **M10 — Next Wave of Hand-Built Landmarks & Campus Detail (Parallel Subagents):**
  - [x] CEFCU Stadium & Spartan Athletics Center (South Campus, PR #34)
  - [x] Provident Credit Union Event Center (`PCUEC`, PR #35)
  - [x] Tommie Smith & John Carlos Statue Plaza (central walkway landmark, PR #40)
  - [x] Wave 2 Main Campus halls: Clark Hall (`CL`, PR #36), MacQuarrie Hall (`MH`, PR #37), Duncan Hall (`DH`, PR #38), and Business Tower (`BT`, PR #39)
  - [x] Accuracy pass on KING, SCI, and YUH: library name letters, bamboo culms, a wider pyramid pad, the Science Building brick apron and white blossom crowns, and Uchida Hall's west terrace. The amphitheater is an interior classroom. Hommage à Archimède stands in the quad by Tower Hall, not at the Science Building entrance.
  - [x] Accuracy pass on SRAC & Connected Aquatics Complex: unified concrete deck connecting the small lap/leisure pools to the big 50m east Olympic competition pool, north/south aquatics pavilions (`w1078136776`, `w1078136777`), tall white + wood-louver walls along CV2 & south promenade, S 8th St gates, daylight silver-grey gym clerestory, SW corner & south facade details, palm row, benches, lamps, and hedges.
  - [x] West Garage (`w25774765`) and Duncan Hall (`w25774763`) walkable pass. Landmarks can now return `ceilAt` and `resolveCollision`, and `floorAt(x, z, y)` gets the player height, so a building can have decks and ramps. Duncan Hall has a walkable south-to-north tunnel, a courtyard, a raised terrace with stairs, and an east ADA ramp.
  - [x] Sweeney Hall (`SH`), Campus Village (`CVA`/`CVB`/`CVC`/`CV2`) and Boccardo Business Center (`BBC`)
  - The current plan (11 building waves with ground steps between them) and its status are in [docs/building-waves.md](docs/building-waves.md) and replace this list.
  - [x] 3 m LiDAR ground heights for the main campus and one block around it (Ground 1)
  - [x] Campus streets at their measured width, with curbs, sidewalks and crosswalks (Ground 2, PR #90)
  - [x] Plazas, gardens and walks built from photos, and one concrete floor for all walks (#214 to #234)
  - [ ] Campus-wide per-building style table
- **M11 — Live visitors:**
  - [x] Shared campus, names, chat, and moves through a Cloudflare Worker and Durable Object. The room stores nothing.
  - [x] Private talks between two visitors (PR #245)
  - [ ] Custom domain cutover and submission to `https://stanfordsimulator.com/world`

---

## 9. Map Accuracy — Two Phases

Building shape comes first. Paths, grass, trees, and benches come after the footprints and the garage structures are right. Google and Apple imagery is reference only: never import their tiles or screenshots as textures.

Checked against `data/sjsu.json` (OSM bake + USGS 3DEP `CA_SantaClaraCounty_2020` LiDAR already applied): **9,960** buildings (**443** named), **6,500** paths (4,039 foot paths, 2,404 roads, 57 steps), **390** land-cover areas. Heights in the file are already the LiDAR roof measurement where Class 6 returns existed (7,758 buildings updated when LiDAR was baked). OSM is a live map, so the outlines are whatever OSM held at bake time, not a single year. The LiDAR flight is 2020.

### Phase A — Measure the map (automatic, no photos)

- [x] **A1. Size audit.** Footprint area, width, depth, and height for every building. Named campus garages:

  | OSM id | Name | Height | Levels tag | Footprint |
  |---|---|---:|---:|---|
  | `w25774762` | South Parking Garage | 13.4 m | — | 158 × 141 m |
  | `r13509190` | North Parking Garage | 16.7 m | — | 135 × 155 m |
  | `w25774765` | SJSU West Garage | 13.4 m | — | 113 × 156 m |
  | `w956530357` | South Campus Garage | 6.8 m | 4 | 138 × 148 m |

  South Campus Garage is the one that does not make sense yet: four levels at 6.8 m is about one floor. The roof is open, so 2020 LiDAR likely missed the upper decks. Downtown garages in the same file (3rd Street, 4th Street, Fourth & Saint John) are outside the campus set. **539** other features tagged `garage` are house garages in the city buffer. Do not turn those into parking structures.

- [x] **A2. Path audit.** 35,846 samples along foot paths and steps: **188 (0.5%)** land inside a building. The campus hits are short overlaps at the Student Union, Spartan Complex, Hugh Gillis Hall, and the Colonnade, not paths paved through the middle of halls. On Main Campus the foot-path graph is one connected piece (788 cells) plus small spurs. **97.8%** of foot paths are the default **2.4 m** width, because OSM stored no width.
- [x] **A3. Walk map.** The player is blocked by building footprints only. Benches, lamps, and trees do not stop walking. The walkable paint is the OSM paths, paving, and grass already in the bake.

### Phase B — Make the measured map read correctly

Do this in batches of about five buildings only when a footprint fails A1 or a walk shows a wrong entrance. One file per landmark. Shared fixes (every garage, every path) stay in one system, not one pull request per building.

- [x] **B1. Campus garages.** The four campus garages use one shared deck style in `src/buildings.js` (horizontal slits, concrete bands, parapet). South Campus Garage is raised from the bad 6.8 m LiDAR reading to **12.6 m** (4 levels × 3.15 m). The 539 house garages stay small outbuildings. A ramp is not placed yet: the open face is not in the map data, so it waits for an `F` flag.
- [x] **B2. Paths and grass.** Foot ways are stroked after the lawn variation, at least 3.2 m wide when OSM has no width, with a darker edge. Desktop ground texture is 6144 px on the long side. Paving stays clean. No new trees or benches.
- [ ] **B3. Light props, last.** A few palms and benches only where a path audit or a later photo shows a real row. LiDAR places canopy height and width. It does not know palm from oak, and Google Maps is not a data feed for that.
- [x] **B5. Event Center interior.** Open doors on the plaza and on the upper level, a lobby, a foyer, the arena with 2560 seats, a court, a screen and a dark ceiling: `src/landmarks/event_center_inside.js`. The rooms are cut out of the boxes of `event_center.js` (`voids`), and they are drawn only for a camera at the doors or inside. In the hall the light is always the same (`setIndoors` in `src/look.js`).
- [x] **B4. Garage interiors.** The West Garage (`w25774765`), and since 23 Dec 2026 the South (`w25774762`), North (`r13509190`) and South Campus (`w956530357`) garages: every parking level and the roof can be reached on foot, by bike and by scooter, over the ramps and by at least one stair. `src/landmarks/garage_inside.js` holds what the three share. Closed on purpose: the west exit of the South garage (no headroom), the two 9th Street towers of the North garage, and the south-east tower of the South Campus garage.

### What to hand over, and when

Nothing up front. After A2, B1, and B2, walk the campus and press `F` on anything that is still wrong. Attach one ground-level photo only for that spot. A full Google Maps dump is not needed, and those images cannot be copied into the game.

---

## 10. Visual Realism Upgrade Plan (Scheduled After Placement & Pathway Fixes)

Planned from `.agents/skills/campus-simulator/references/look.md` and `performance.md`. Keeps SJSU's stylized, non-PBR, hue-keeping art direction while lifting material depth, atmosphere, and close-up ground quality within the **10 ms** frame budget (current baseline: **~6.4 ms** at `2433×1520` High DPR 2; ~3.6 ms headroom). Ship as five sequential `kibadzade/` PRs once remaining building/pathway accuracy fixes are settled.

| Order | Branch (`kibadzade/`) | Scope & Techniques | Target Files | Budget / Mobile Rule |
|---|---|---|---|---|
| **V1** | `sun-cast-shadows` | One orthographic sun shadow map following the camera, texel-snapped (zero edge shimmer), softly faded at rim, wired into `twoTone(albedo, n, shadow)` so buildings, trees, and plazas cast hue-keeping shadows. Add crisp player grounding shadow and subtle base contact darkening around building pads/corners. | `src/look.js`, `src/terrain.js`, `src/buildings.js`, `src/main.js`, `src/quality.js` | Desktop: 2048–4096 map; Mobile: max 2048 (Low 1024, every 3rd frame). Refresh only when camera moves or time changes. |
| **V2** | `branching-trees-lod` | Upgrade broadleaf & conifer prototypes from sphere/cone primitives to branching trunks/limbs with layered leaf-cluster crowns (darker crown core, backlit sunlit rim, subtle wind sway via `uTime`). Add SJSU species variety (Coast Live Oak, Sycamore, Redwood, Fan/Date Palms) and 3-tier dithered LOD crossfade (near mesh → mid baked impostor → far blob). | `src/trees.js`, `src/look.js` | <= 0.5 ms incremental cost; zero hard LOD popping; shared `InstancedMesh` per 250 m cell. |
| **V3** | `grass-and-ground-detail` | Add near-player instanced 3D grass tufts in natural clumps on lawns (roots matched to ground color, slow gust + flutter wind via `uTime`, scaled by quality preset). Add a `512×512` value-noise texture (`texelFetch`, no `sin()` hashes) in the terrain shader for crisp close-up concrete/asphalt/lawn grain, sharper curb/walkway borders, sidewalk joints, and crosswalks. | `src/ground.js`, `src/terrain.js`, `src/grass.js` (new), `src/quality.js` | Grass radius scales `0.45 / 0.7 / 1.0` by preset; zero `sin()` fragment hashes. |
| **V4** | `clouds-weather-post` | Bake one painted cloud panorama into `src/sky.js` (sky-tinted shade, golden-hour warm rims) plus subtle night stars. Add weather mood presets in `src/look.js` & Settings (*Clear Sun*, *Partly Cloudy*, *Morning Marine Fog*, *Golden Haze*). Add lightweight HDR soft-shoulder tone curve + low-res 1/8 & 1/16 glow + light vignette. | `src/sky.js`, `src/look.js`, `src/ui.js`, `src/main.js`, `src/quality.js` | Post-processing disabled on Low preset; <= 2 full-res passes; glow at 1/8 & 1/16 res. |
| **V5** | `animated-water-all` | Extend the shared animated `waterMaterial()` in `src/look.js` (already live on Tower Lawn Fountain) to 7th Street Plaza Fountain, SRAC lap/recreation pools, and any campus ponds/reflecting pools with sky-reflection Fresnel, animated ripples, and soft edge foam. | `src/look.js`, `src/landmarks/paseo_fountain.js`, `src/landmarks/srac.js` | 1 shared shader program; <= 0.1 ms total cost. |

### Verification Gate (Every Visual PR)
- Before/after snapshots at Morning (8 AM), Afternoon (2 PM), Golden Hour (6 PM), and Night (9 PM), inspected by eye.
- `toolkit.bench(60)` <= **10 ms** total (`<= 0.5 ms` delta per PR unless approved), `glError === 0`, `0` console errors.
- `npm test && npm run build && npm run check` (`PASS desktop` and `PASS mobile`).
