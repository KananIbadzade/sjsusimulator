# Building waves

Plan for the 61 codes on the main-campus building list: 11 waves of five (55 buildings), plus six codes on hold.
Each wave goes through the same steps: build, review the five together, then one pull request per building.

**Status (22 Dec 2026):** Waves 1 and 2 are built and merged into `initial_version`, one pull request per building (#73 to
#77 and #79 to #83). Ground 1 is in `initial_version`. Wave 3 is merged, one pull request per building
(#84 to #88). Ground 2 is merged (#90). Wave 4 is merged, one pull request per building (#92 to #96). Ground 3 is merged
(#97 to #99). Wave 5 is merged, one pull request per building (#100 to #104). Ground 4 is merged (#106). Wave 6 is
merged, one pull request per building (#107 to #111). Ground 5 is merged (#113). Wave 7 is merged, one pull request per
building (#115 to #119). Wave 8 is merged (#140 to #144). From Wave 9 on, pull requests go into `main`: Wave 9 is merged
(#149 to #151, #157, #158), and so are Wave 10 (#174 to #178) and Wave 11 (#179 to #183). All 55 planned buildings are built.
Six are on hold.

## Order of work

Five ground steps go between the building waves:

1. **Ground 1, heights.** Cached USGS LiDAR for the main campus and one block around it. Roofs keep their elevation.
   The vertical zero did not change, so the ground at the origin is now about −0.29 m.
2. Wave 3.
3. **Ground 2, street edges (merged, #90).** Curb lines and street widths measured from the cached LiDAR, sidewalks joined to the
   curbs, flat crosswalks, and the street trees the LiDAR shows. It covers the four edge streets and one block out. The
   data is in `data/streets.json`, apart from the buildings. `tools/fetch_streets.py` and `tools/measure_curbs.py` make it.
4. Wave 4 (merged, #92 to #96).
5. **Ground 3, markings and signs (merged, #97 to #99).** Only where a map tag or a photo shows them. Each item is in
   `data/street_marks.json` with its source. `"guess": 1` means that the item is real and its exact place is inferred. That
   file is made by hand, so no tool may overwrite it. Island shapes, curb fixes and seen crosswalks are in
   `tools/measure_curbs.py`. Still open:
   - Crossings at 8th and San Salvador, north and west legs: not seen in a photo, so they have ramps and no bars.
   - Streets not seen: 4th, 5th, 7th and 10th north of San Fernando, 4th to 9th south of San Salvador away from the
     junctions, and San Fernando and San Salvador west of 4th. They have only what the map tags show.
   - Signals stand only at the approaches that a photo or a tag shows, so most junctions have fewer than the real ones.
   - One corner has a measured radius (10th and San Fernando, north-west). The other 45 use 5 m.
   - San Carlos east of 10th still has weak curb measurements.
   - Three mapped "give way" points (two driveway exits and the 10th Street side road) are not drawn. The tag does not say
     if each is a sign or painted teeth.
   - The car entrance of the North Parking Garage model may stand about 5 m too far west. The curb drop serves both places.
6. Wave 5 (merged, #100 to #104). The Dining Commons stairs stay where they were measured. They stand on the current road and west sidewalk until Ground 4. The space under the Dining Commons stays open.
7. **Ground 4, lawns and plazas (merged, #106).** Sharp paving at the spawn, the paved Hammer Theatre plaza, asphalt parking lots, the
   service courts of Industrial Studies, the paved forecourt of the University Theatre, and the Campus Village B ramp court.
   Also a paved apron at the foot of the Dining Commons stairs, with the road and sidewalk going around it.
8. Wave 6 (merged, #107 to #111).
9. **Ground 5, one block outside (merged, #113).** Shared building styles and ground colors, no new landmarks.
10. Wave 7 (merged, #115 to #119), then Waves 8 to 11 and the later detail milestone.

**Evidence key.** `O`: an overhead campus-map illustration. `G`: a ground photo of that building. The pictures and notes
are in the local `data-images/main-campus/<CODE>/` folders, which are not in Git. With an overhead only, roof shape and
placement can guide the model, but facade and door details still need a ground photo. `S`: a street or archive view found
online and viewed without a login (Mapillary, Calisphere). It is a reference only: no picture goes into the game. Links and image numbers are in the header of the landmark file.
Look there first for a building that has only an overhead.

Do not wait only on the local photos. When a wall, roof, stair, or street detail is missing, look it up in free sources: the cached USGS LiDAR, OpenStreetMap, Mapillary, Calisphere, and other public pages that need no login. Use what you see to check or finish the model. Record the source. Do not put those pictures into the game.

## Rules for every building

- One file in `src/landmarks/`, registered in `src/landmarks/index.js` by its exact OSM id. This hides the plain block
  and keeps its collision.
- Sizes come from the baked footprint, height and base, never from a picture.
- `mergeGeometries` with the shared material: at most 20,000 triangles and 3 draw calls.
- Record what was seen and what was inferred. If a photo and the building's README disagree, stop and ask.
- For a building that already has a model, change it only where a same-camera comparison shows a difference.
- Do not rebuild removed landmarks.
- Before and after snapshots from the same camera, time and quality; `toolkit.bench(60)`; a collision check; 0 console
  errors and `glError` 0.

## Wave 1 (built)

| Building | Evidence | Model before the wave / OSM id | Work |
|---|---|---|---|
| ADM — Administration | O + side photo | No · `w25774774` | Shape the low wings around the court and match the pale end wall, recessed door, and long dark sunshades. |
| ASH — Associated Students House | O + front photo + second ground view | No · `w372288906` | Model the rounded upper bay, projecting eaves, columned porch, and front steps on the house footprint. |
| BBC — Boccardo Business Center | O + plaza photo | No · `w25774691` | Build the brick ends, tall pale fins over the glass, recessed ground floor, and west-side ramp. |
| DBH — Dwight Bentel Hall | O + five G, including the entry arch | No · `w25774647` | Match the tile-roofed wings, brick arch, patterned band, entry steps, and side ramp. |
| DMH — Dudley Moorhead Hall | O + signed entrance photo | No · `w25774770` | Build the C-shaped hall with its tall glazed entrance bay and horizontal sunshades around the open court. |

## Wave 2 (built)

| Building | Evidence | Model before the wave / OSM id | Work |
|---|---|---|---|
| HT — Hammer Theatre Center | O + six G | No · `w26174501` | Model the stepped blue volumes, angular openings, and recessed plaza entrance. |
| IH — International House | O + G | No · `w359599137` | Match the columned portico, brick steps, and entrance signed “International Center.” |
| SVP — Spartan Village on the Paseo | O + G, partly obscured | No · `w39018242` | Fit the curved tower corner and window rows visible above the traffic light, and seek a clearer view of the base. |
| ALQ — Alquist Building | O | No · `r5333616` | Shape the wings around the open roof courts and verify the street entrances from ground level. |
| ART — Art Building | O | No · `w25774609` | Match the wings around the open court, the flat roof levels, and the rooftop panel groups. |

## Wave 3 (built)

| Building | Evidence | Model before the wave / OSM id | Work |
|---|---|---|---|
| IS — Industrial Studies | O + S | No · `w25774737` | Shape the long industrial wings and two recessed service courts, then verify their openings. |
| HB — Health Building | O + S | No · `w25774724` | Fit the narrow block and raised rooftop enclosure to the footprint named Student Health Center. |
| CP — Central Plant | O + S | No · `w25774697` | Match the main plant block, rooftop vents, and fan enclosure to the San Jose Cogeneration footprint. |
| HGH — Hugh Gillis Hall | O + S | No · `w25774784` | Match the stepped roof blocks and verify the theatre-side entrance before detailing it. |
| CVB — Campus Village B | O + clock tower photos + S | Yes · `w25774742` | Check the tower, lower wings, and court-facing entrance against the labeled dorm view. |

## Wave 4 (built)

| Building | Evidence | Model before the wave / OSM id | Work |
|---|---|---|---|
| CYA — Corporation Yard Offices | O + S | No · `w25790948` | Fit the smaller office block and locate its entrance using the yard and paired pylons as landmarks. |
| CYB — Corporation Yard Trades Building | O + S | No · `w25790942` | Model the long trades wing, exterior stairs with blue canopies, and short middle-door ramp. |
| NPG — North Parking Garage | O + spiral detail + S | No, shared garage style · `r13509190` | Shape the open decks and 9th Street spiral around the first-floor Student Services entrance. |
| CDC — AS Childhood Development Center | O + S | No · unnamed `w363686847` is a shape match | It stands on S 8th Street. Confirm the footprint immediately south of the named garden before fitting the long roof sections and projecting entrance. |
| SPG — South Parking Garage | O + S | No, shared garage style · `w25774762` | Match the exterior beside UPD and confirm the deck count before modeling individual decks. |

## Wave 5 (merged)

| Building | Evidence | Model before the wave / OSM id | Work |
|---|---|---|---|
| DC — Dining Commons | O + structural notes | No · `w25774754` | Verify the single raised dining floor, open underside on columns, and stairs into the hall from ground level before fresh modeling. |
| WSH — Washburn Hall | O + route notes | No · `r10631685` | Fit the long low hall and projecting entrance while preserving the north-side shortcut from SRAC toward DC. |
| JWH — Joe West Hall | O + G | Yes · `w25774755` | Check the southeast balcony stacks, roof silhouette, and connection to the existing Dining Commons skybridge. |
| CVA — Campus Village A | O + G | Yes · `w25774741` | Match the southwest corner’s brick base and window bays, and check the street-side entry ramp. |
| SRAC — Spartan Recreation and Aquatic Center | O + approach notes | Yes · `w1078136775` and two pavilions | Check the gym roof, pool enclosure, gates, and exit toward the gradual dorm rise. |

## Wave 6 (merged)

| Building | Evidence | Model before the wave / OSM id | Work |
|---|---|---|---|
| CCB — Central Classroom Building | O + four G | Yes · `w25774674` | Check the small tower, long tile-roofed wing, and side-door ramp against the lawn and courtyard views. |
| MUS — Music Building | O + G | Yes · `w25774728` and annex | Check the concert-hall entrance and railed approach facing the paseo fountain. |
| SU — Diaz Compean Student Union | Approved terrace O + signed G | Yes · `w25774831` | Match the west entrance and its terrace using the separate terrace detail and the signed Student Union West photo approved. A lower entrance sits near (118, −185), about 3.7 m below the ground around it; leave it unnamed until a photo names it. |
| ENG — Engineering | O + two G | Yes · `r22601` | Check the curved entrance, opening into the court, and adjoining wings. |
| CL — Clark Hall | O + G | Yes · `w411542659` | Check the concrete stair cores, recessed window bands, and long entrance canopy. |

## Wave 7 (merged)

| Building | Evidence | Model before the wave / OSM id | Work |
|---|---|---|---|
| TH — Tower Hall | O + nine G | Yes · `w25774628`, shared with Morris Dailey | Check the tower proportions, arched entry, and south and west ramps on the existing cluster. |
| WSQ — Washington Square Hall | O + three G | Yes · `w25774768` | Use the signed doorway to check the street-side arch, balcony, and steps. |
| KING — Dr. Martin Luther King, Jr. Library | O + 17 G | Yes · `w25774796` | Check the angled street-corner glass, campus-side atrium, and name above the entrance. |
| IT — Information Technology | O + G | Yes · `w25775903` | Use the blue-awning entrance to check the low building labeled **CC** on the 3D map. |
| SPM — Spartan Memorial | O + identity notes | Yes · `w25780815` | Check the former chapel’s roof and footprint under its historical name on the shared NAISSC model. |

## Wave 8 (merged)

| Building | Evidence | Model before the wave / OSM id | Work |
|---|---|---|---|
| WPG — West Parking Garage | O | Yes · `w25774765` | Check the 4th Street entrance and exterior while testing the five existing decks and four ramps. |
| DH — Duncan Hall | O + entrance and tunnel notes | Yes · `w25774763` | Check the south bus pull-in and walk both tunnel sections through the garden court to the lawn by ISB and MacQuarrie. |
| MH — MacQuarrie Hall | O + three G | Yes · `w25774678` | Check the lawn-facing facade and entrance from the Duncan tunnel exit, accounting for the dated 2006 view. |
| ISB — Interdisciplinary Sciences Building | O + tunnel-exit notes | Yes · `w1078071070` | Check the tower and low wing from the lawn while preserving the post-2020 building height. |
| YUH — Yoshihiro Uchida Hall | O + five G | Yes · `w649334874` | Check the barrel roof, recessed entrance, and west terrace against the Uchida views. |

## Wave 9 (merged)

| Building | Evidence | Model before the wave / OSM id | Work |
|---|---|---|---|
| BT — Business Tower | O + stair detail | Yes · `w25774833` | Check the tower proportions, rooftop block, and documented west stair. |
| PCUEC — Provident Credit Union Event Center | O + G | Yes · `w25774723` | Match the two plaza stairs and verify that the player can climb them and use the upper landing. |
| SWC — Student Wellness Center | O + plaza detail | Yes · `w411545037` | Check the roof setbacks and the entrance facing the shared fountain plaza. |
| SPXC — Spartan Complex Center | O + G of porch only | Yes · `r7974256` | Verify the signed twin-arch porch and the center-section passage on the shared complex. |
| CVC — Campus Village C | O + grade notes | Yes · `w25774740` | Check the roof around the court and the entry beside the road that descends north toward CV2. |

## Wave 10 (merged)

| Building | Evidence | Model before the wave / OSM id | Work |
|---|---|---|---|
| SCI — Science Building | O + courtyard detail | Yes · `w467837309` | Check the L-shaped roof, courtyard entrance, and existing walkable passage. |
| FOB — Faculty Offices Building | O | Yes · `w25774806` | Check the narrow office block and entrance end against their position between the memorial and Uchida. |
| SPXE — Spartan Complex East | O | Yes · `r7974256` | Check the east wing’s pitched roofs and their join to the center section on the same footprint. |
| NAISSC — Native American Indigenous Student Success Center | O + identity notes | Yes · `w25780815` | Verify the present-day entrance and identity on the building also listed as SPM. |
| CV2 — Campus Village 2 | O + grade notes | Yes · `w594034896` | Check the stepped roof and entry levels from the labeled CV2 view and measured grade. |

## Wave 11 (merged)

| Building | Evidence | Model before the wave / OSM id | Work |
|---|---|---|---|
| IRC — Instructional Resource Center | O | No · south wing of `w25774770` | Match the lower wing and rooftop box within the DMH model once the entrance is confirmed. |
| SSC — Student Services Center | O + entrance notes | No separate model · `r13509190` | Verify the first-floor entrance at the spiral in the middle of NPG’s 9th Street side. |
| UPD — University Police Department | O + locator map | No · unnamed `w359599136` matches the east strip | Confirm the north return before fitting the slim police frontage beside SPG and the 7th Street U-turn. |
| SH — Sweeney Hall | O | Yes · `r22496` | Review the roof and open court on the model that currently loads, and require a matched ground view for facade changes. |
| SCG — South Campus Parking Garage | O + two G | No, shared garage style · `w956530357` | Match the blue corner tower, yellow screen accents, and open decks shown beside the sports fields. |

## On hold

| Building | Evidence | Model now | Why |
|---|---|---|---|
| CG — AS Community Garden | O + named land-cover polygon | No building model | Retain the site check and assign its beds and walks to the later ground system. |
| M-A — Modular A | Shared O + labeled plan | No | Hold until the unit west of ASH can be matched to its own baked footprint. |
| M-B — Modular B | Shared O + labeled plan | No | Hold until the adjacent unit between M-A and ASH has a distinct verified footprint. |
| M-F — Modular F | Shared O + labeled plan | No · `w411543435` | Located: it is the block named Service Building. Not in the current build. |
| CRC — Career Center | Campus map PDF | Inside the ADM model · `w25774774` | Located: it is the north wing of Administration. Not in the current build. |
| WC — Welcome Center | Notes only | SU host only | Skip pending a WC-specific view of the north ground-floor entrance in the Student Union. |

The photos left in `housing-unspecified` have no wave until the hall is identified. The South Campus list is a separate, later job: CEFCU,
SAC, SIM, EFH, KOR, BC, SAB, SBTN, baseball-practice, beach-volleyball, football-practice, golf, recreation, soccer,
softball and tennis.

## Later detail milestone

Known differences, left on purpose until the building waves are done:

- **BBC:** the brick is too orange. The stairs down to the lower court and back up, and the small garden at ground level
  on the left, are not modeled. Ground 1 sets the level of the court and reseats the building.
- **DBH:** the walls use the shared cream; the photos show a greyer tan.
- **ADM:** the entry reads as a dark opening; the photo shows lighter glass doors.
- **ASH:** the roof is flatter and simpler than the real one.
- **HB:** the north wall was not seen in any view. It is plain.
- **HGH:** the east wall was not seen. It is plain. The west half of the north windows copies the east half.
- **CP:** the north wall was not seen. LiDAR shows roof stacks that no view confirms; they are not modeled.
- **CVB:** the north faces were not seen. The real ramp court on S 10th Street has a raised walkway to the portico door.
  Without it, that door stands about 3.5 m above the ground.
- **Student Union:** the outside stair hangs about 4 m above the court and cannot be climbed yet. All other outdoor stairs can (#155, #156).
