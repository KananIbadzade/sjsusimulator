# SJSU Simulator

Unofficial 1:1 walkable 3D campus of San José State University, in the browser.

**Play:** [https://sjsu-simulator.pages.dev/](https://sjsu-simulator.pages.dev/)

This is an independent project. It is not affiliated with or endorsed by San José State University, and it does not use the university seal or official logos.

## What you can do

Walk, sprint, jump, and climb stairs. Ride a campus bicycle or e-scooter, or fly as Superman. Sit on benches and on the grass, swim in the recreation pools, and join soccer, volleyball, the dog, or the graduation photos.

The clock and the light follow the real time in San José. Everybody who opens the site shares one campus, up to 100 people, with chat, private talks and simple moves. No account.

The map covers Main Campus, nearby downtown blocks, and South Campus across I-280. Building shapes come from OpenStreetMap. Ground, roofs, and curb lines come from public USGS LiDAR. Recognizable halls, gates, and plazas are hand-built in this repo.

## Controls

| Action | Desktop | Phone |
|---|---|---|
| Move | `WASD` or arrows | Drag the left half |
| Look | Click, then move the mouse | Drag the right half |
| Sprint / boost | `Shift` | Push the stick past the outer ring |
| Jump, then flip | `Space`, then `Space` again in the air | **Jump**, then **Jump** again |
| Sit / stand | `C` | **Sit** |
| Join a nearby activity | `G` | The button that appears |
| Walk / bike / scooter / Superman | `1` `2` `3` `4`, or `E` at a dock | **Ride** |
| Chat | `T` | **Chat** |
| Wave and other moves | `B` | **Wave** |
| Map and search | `M` | **Map** |

## How it works

The world is a static site. The browser loads the page and the packed campus files. A small Cloudflare server only passes names, looks, positions, moves, and chat between people who are online. It stores nothing. Without that server the game still runs for one person. Details are in [server/README.md](server/README.md).

Ordinary buildings are extruded from map footprints. Hand-built landmarks live in `src/landmarks/`. Reference photos were used only to check those models. The photos are not in the game and not in this repository.

The engineering approach follows the MIT-licensed Campus Toolkit. The look, palette, and campus are this project's own.

## Local development

Python 3 is enough to run the site:

```sh
python3 tools/serve.py 5390
# http://127.0.0.1:5390/
```

After changing `data/sjsu.json`, `data/streets.json`, or `data/street_marks.json`:

```sh
npm run pack
```

After changing walks, plazas, buildings, or streets, prepare the floor of the walks again. After adding something that people cannot walk through, plan the student routes again:

```sh
node tools/plan_walk_floor.mjs && npm run pack
node tools/plan_student_routes.mjs
```

Tests:

```sh
npm install
npm test
```

## Production build

Node.js 20+:

```sh
npm install
npm run build
npm run check
```

`dist/` is the folder a static host can publish.

## Contributing

Open a pull request into `main`. Branch from `main`, keep the change small, and follow [CONTRIBUTING.md](CONTRIBUTING.md).

## Data, licenses, and attribution

- **Code:** MIT. See [LICENSE](LICENSE). The original Campus Toolkit notice stays in that file.
- **Map data:** © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). The baked files in `data/` are derived databases under the ODbL.
- **Elevation and LiDAR:** USGS 3DEP (`CA_SantaClaraCounty_2020`, public domain). Early elevation fallback: [Open-Meteo](https://open-meteo.com) (CC BY 4.0) and Copernicus DEM GLO-90.
- **3D engine:** Three.js 0.170.0 (MIT), vendored into the production bundle.
