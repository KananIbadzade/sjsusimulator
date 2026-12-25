# SJSU Simulator (Unofficial)

An unofficial, 1:1 scale, walkable 3D browser world of **San José State University (SJSU)** built with plain ES modules, Three.js, OpenStreetMap footprints, and public USGS LiDAR data.

> **Unofficial Project:** This is an independent project and is not affiliated with or endorsed by San José State University. It does not use SJSU's official seal or trademarked logos.

Play it at [https://sjsu-simulator.pages.dev/](https://sjsu-simulator.pages.dev/).

---

## Highlights

- **One shared world:** Everybody who opens the site walks on the same campus, up to 100 people at a time, with names, an online count and dots on the map. No account.
- **Chat and moves:** One chat for everybody who is online, and a wheel with waves, claps and a dance. The server checks each message for offensive words, links and spam. Nothing is stored. Two visitors can also talk alone, after an invitation. You can mute a person, or switch the chat off in Settings.
- **1:1 Campus + Downtown + South Campus:** Covers 3.15 km × 3.19 km from Downtown San José and Main Campus (9,960 buildings, 443 named) south across I-280 to CEFCU Stadium and South Campus Athletics.
- **Hand-built landmarks:** 57 campus buildings and structures, including Tower Hall and Morris Dailey, Washington Square Hall, MLK Library, Engineering, the Student Union, ISB, SRAC, CEFCU Stadium and the Spartan Athletics Center, the Event Center, Clark Hall, MacQuarrie Hall, Duncan Hall, the Business Tower, the Science Building, and Uchida Hall, plus 18 gates, monuments, fountains, plazas and courtyards, such as Boyce Gate, the arch plaza and the Student Union Theater courtyard (75 built landmarks total).
- **Real ground and streets:** LiDAR ground heights, and campus streets at their measured width with curbs, sidewalks and crosswalks.
- **Campus Travel & Navigation:** Walk, sprint, jump, ride campus bicycles and e-scooters (six campus share docks), check the rotating minimap, or open the full map (`M`): click a building or any open spot to go there, or search by name, code or nickname.
- **Life on campus:** 96 students (40 on phones) walk, cycle, talk and sit all over the main campus. Greeters on 7th Street share facts about SJSU. Climb stairs, sit on benches, and swim in the pools of the recreation center.
- **SJSU Culture & Info Bar:** Sliding top building notification bar with SJSU building codes, history, and campus notes, plus fearless campus squirrels, 7th Street Plaza clipboard petitioners, benches, lamps, and Spartan banners.
- **Live San José Time & Mobile Ready:** The clock and the light follow the time and the sun in San José for everybody, from morning to golden hour to night, with soft shadows and lit lamps, character customizer, Low/Medium/High/Auto quality scaling, and multitouch controls for phones and tablets.

---

## Controls

| Action | Desktop | Touch / Phone |
|---|---|---|
| Move | `WASD` or Arrow keys | Drag left half (past ring to sprint/boost) |
| Look | Click canvas, move mouse (`Esc` to release) | Drag right half |
| Sprint / Boost | `Shift` | Push left joystick past outer ring |
| Jump / Hop | `Space` | Tap **Jump** |
| Forward flip | `Space` again in the air | Tap **Jump** again in the air |
| Sit / Stand, near a bench | `C` | Tap **Sit** |
| Sit, lie down, stand up, on the grass | `C`, `C`, `C` | Stand still, tap **Sit**, **Lie**, **Stand** |
| Join in, near the soccer or volleyball players, the dog or the graduation photos | `G` | Tap the button that appears |
| Pass / long ball, in soccer | Click / hold the click | Tap **Pass** / hold it |
| Hard hit at the net, in volleyball | `Space` at the right moment | **Jump** |
| Walk / Bike / Scooter / Superman | `1` / `2` / `3` / `4`, or `E` near docks | Tap **Ride** / vehicle switcher |
| Chat | `T`, `Esc` to close | Tap **Chat** |
| Wave, clap, dance, thumbs up, point, laugh | `B`, then `1` to `6` or a click | Tap **Wave** |
| Talk with one visitor alone, or mute | Click on somebody near, or `V` | Tap on somebody near |
| Full Map & Search | `M` or click minimap, then click a place or type its name | Tap **Map**, then tap a place |

---

## Contributing

Open a pull request into `main`. Branch from `main`, keep the change small, and use the form in [CONTRIBUTING.md](CONTRIBUTING.md).

## Local Development

No build step is needed for local development (Python 3 only):

```sh
python3 tools/serve.py 5390
# Open http://127.0.0.1:5390/
# Use ?rawdata to load unpacked data/sjsu.json instead of data/pack/sjsu.json.gz
```

Re-pack gzipped campus data after modifying `data/sjsu.json`, `data/streets.json` or `data/street_marks.json`:

```sh
npm run pack
```

---

## Production Build & Verification

Requires Node.js 20+:

```sh
npm install
npm run build   # bundles & minifies src/ + vendored three@0.170.0 into dist/, strips debug tools
npm run check   # boots dist/ on desktop + mobile in headless Chrome, fails on any error
```

`dist/` is the folder a static host can publish. It holds the built page and the packed campus data.

---

## How it is built

The world is a static site. The browser loads the page and the baked campus files. A small server only passes names, looks, positions, moves and chat messages between the people who are online. It stores nothing, and there are no accounts. How it works is in [server/README.md](server/README.md). Without it the game still runs, for one person.

Building shapes, roads, and trees start from OpenStreetMap. Ground height, roof height, and curb lines come from public USGS LiDAR. Hand-built landmarks are original geometry in this repo. Reference photos were used only to check the models. Those photos are not in the game and are not in this repository.

The engineering approach follows the MIT-licensed Campus Toolkit. The look, palette, and campus are this project's own. It is not affiliated with San José State University.

## Data, Licenses & Attribution

- **Code:** MIT License (see `LICENSE`). The original Campus Toolkit notice stays in that file. Built using techniques from the MIT-licensed Campus Toolkit.
- **Map Data:** `© OpenStreetMap contributors`, available under the Open Database License (ODbL): https://www.openstreetmap.org/copyright. Baked datasets (`data/sjsu.json`, `data/streets.json`, `data/street_marks.json` and their packs in `data/pack/`) are derived databases under the ODbL.
- **Elevation & LiDAR:** USGS 3DEP LiDAR (`CA_SantaClaraCounty_2020`, Public Domain, via AWS Open Data `usgs-lidar-public`) for bare-earth terrain, building roof heights, street curb lines, and campus tree canopies; initial elevation fallback via Open-Meteo Elevation API (https://open-meteo.com, CC BY 4.0) / Copernicus DEM GLO-90 (`© DLR e.V. / © Airbus Defence and Space GmbH`).
- **3D Engine:** Three.js `0.170.0` (MIT License), vendored into the production bundle at build time.
