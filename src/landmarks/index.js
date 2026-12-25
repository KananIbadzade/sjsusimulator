// landmarks/index.js: the registry of hand-built landmarks. One builder file per landmark, keyed here by the id of
// the map building it replaces (OSM "w<way id>" / "r<relation id>", or "s<n>" in the offline sample). The extruded
// building with that id is skipped (buildings.js), its footprint still blocks the player, and the builder's merged
// mesh stands in its place. See README.md in this folder for the workflow and the budget.
// A builder may open a walkable passage through its footprint by setting, on the object it returns:
//   userData.collide = [[x, z], ...][]  player collision outlines (world metres) used instead of the footprint; they
//                                       may reach outside it (a fence, a railing), the lookup grid is widened to match
//   userData.floorAt(x, z)              walkable floor height there, or -Infinity (raises the ground for the player)
//   userData.roofed(x, y, z)            true inside the mass over the passage (keeps the camera under its ceiling)
//   userData.open = true                the building stands on columns: no foundation wall is drawn along its outline
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { palette, paint, paintLit, solidMaterial, waterMaterial } from '../look.js';
import exampleTower from './example.js';
import towerHall from './tower_hall.js';
import washingtonSquare from './washington_square.js';
import administration from './administration.js';
import mlkLibrary from './mlk_library.js';
import hammerTheatre from './hammer_theatre.js';
import engineering from './engineering.js';
import industrialStudies from './industrial_studies.js';
import corporationYardTrades from './corporation_yard_trades.js';
import studentUnion from './student_union.js';
import internationalHouse from './international_house.js';
import diningCommons from './dining_commons.js';
import isb from './isb.js';
import srac from './srac.js';
import cefcuStadium, { spartanAthletics } from './cefcu_stadium.js';
import spartanVillage from './spartan_village.js';
import eventCenter, { arenaOutline } from './event_center.js';
import centralPlant, { plantAnnex } from './central_plant.js';
import diningYard from './dining_yard.js';
import plantYard from './plant_yard.js';
import corporationYardOffices from './corporation_yard_offices.js';
import clarkHall from './clark_hall.js';
import macquarrieHall from './macquarrie_hall.js';
import dudleyMoorheadHall from './dudley_moorhead_hall.js';
import hughGillisHall from './hugh_gillis_hall.js';
import duncanHall from './duncan_hall.js';
import southParkingGarage from './south_parking_garage.js';
import policeDepartment from './police_department.js';
import businessTower from './business_tower.js';
import boccardoBusinessCenter from './boccardo_business_center.js';
import scienceBuilding from './science_building.js';
import smithCarlosStatue from './smith_carlos_statue.js';
import uchidaHall from './uchida_hall.js';
import boccardoGate from './boccardo_gate.js';
import { lucasGate, bankGate, swensonGate, boyceGate, fernandoGate } from './campus_gates.js';
import paseoFountain from './paseo_fountain.js';
import studentWellness from './student_wellness.js';
import northParkingGarage from './north_parking_garage.js';
import healthBuilding from './health_building.js';
import associatedStudentsHouse from './associated_students_house.js';
import childhoodDevelopmentCenter from './childhood_development_center.js';
import sweeneyHall from './sweeney_hall.js';
import spartanComplex from './spartan_complex.js';
import spartanMemorial from './spartan_memorial.js';
import facultyOffices from './faculty_offices.js';
import dwightBentelHall from './dwight_bentel_hall.js';
import washburnHall from './washburn_hall.js';
import washburnLawn from './washburn_lawn.js';
import itBuilding from './it_building.js';
import spartanRoseGarden from './spartan_rose_garden.js';
import centralClassroom, { paseoSanAntonioPlaza } from './central_classroom.js';
import musicBuilding, { musicAnnex } from './music_building.js';
import artBuilding from './art_building.js';
import { campusVillage2, campusVillageB, campusVillageA } from './campus_village.js';
import campusVillageC from './campus_village_c.js';
import joeWestHall, { joeWestSkybridge } from './joe_west_hall.js';
import alquistBuilding from './alquist_building.js';
import campusVillagePlaza from './dorm_plaza.js';
import { towerLawnFountain, uchidaBikeCage } from './tower_lawn_details.js';
import westGarage from './west_garage.js';
import southCampusGarage from './south_campus_garage.js';
import chavezPlaza from './chavez_plaza.js';
import artCourtyard from './art_courtyard.js';
import artWalks from './art_walks.js';
import sanCarlosWalk from './san_carlos_walk.js';
import clarkWalks from './clark_walks.js';
import unionTerrace from './union_terrace.js';
import unionNorth from './union_north.js';
import theaterCourtyard from './theater_courtyard.js';
import seventhWalk from './seventh_walk.js';
import towerCrossing from './tower_crossing.js';
import towerWalk from './tower_walk.js';
import uchidaCourt from './uchida_court.js';
import isbLawn from './isb_lawn.js';
import garageWalk from './garage_walk.js';
import macquarriePlaza from './macquarrie_plaza.js';
import fernandoSide from './fernando_side.js';
import ninthWalk from './ninth_walk.js';
import northWalk from './north_walk.js';
import boccardoCourt from './boccardo_court.js';
import { lotTenthStreet, lotCorporationYard, lotAdministration } from './parking_lots.js';
import campusAtmCenter from './campus_atm_center.js';
import serviceBuilding from './service_building.js';

export const LANDMARKS = {
  s4: exampleTower,          // "Tower" in data/sample.json
  w25774628: towerHall,      // Tower Hall (TH) & Morris Dailey Auditorium (MDA)
  w25774768: washingtonSquare, // Washington Square Hall (WSQ)
  w25774774: administration,  // Administration (ADM)
  w25774796: mlkLibrary,     // Dr. Martin Luther King, Jr. Library (KING)
  w26174501: hammerTheatre, // Hammer Theatre Center (HT)
  r22601: engineering,       // Charles W. Davidson College of Engineering (ENG)
  w25774737: industrialStudies, // Industrial Studies (IS)
  w25790942: corporationYardTrades, // Corporation Yard Trades Building (CYB)
  w25774831: studentUnion,   // Diaz Compean Student Union (SU)
  w359599137: internationalHouse, // International House (IH)
  w25774754: diningCommons,  // Dining Commons (DC)
  w1078071070: isb,          // Interdisciplinary Science Building (ISB)
  w1078136775: srac,         // Spartan Recreation and Aquatic Center (SRAC) + connected Aquatics Complex
  w1078136776: null,         // SRAC North Aquatics Pavilion (modeled inside srac)
  w1078136777: null,         // SRAC South Aquatics Pavilion (modeled inside srac)
  w503822366: cefcuStadium,  // CEFCU Stadium West/South Bowl + Field (South Campus)
  w1077880724: spartanAthletics, // Spartan Athletics Center (East side of CEFCU Stadium)
  w39018242: spartanVillage, // Spartan Village on the Paseo (SVP)
  w25774723: eventCenter,    // Provident Credit Union Event Center (PCUEC)
  w973338163: arenaOutline,  // Unnamed OSM arena inner polygon inside Event Center (skip extrusion)
  w25774697: centralPlant, // Central Plant (CP)
  w372243565: plantAnnex,  // the low brick building south of it
  w25790948: corporationYardOffices, // Corporation Yard Offices (CYA)
  w411542659: clarkHall,     // Robert D. Clark Hall (CL)
  w25774678: macquarrieHall, // MacQuarrie Hall (MH)
  w25774770: dudleyMoorheadHall, // Dudley Moorhead Hall (DMH); the IRC wing is a plain shell
  w25774784: hughGillisHall, // Hugh Gillis Hall (HGH)
  w25774763: duncanHall,     // Duncan Hall (DH)
  w25774762: southParkingGarage, // South Parking Garage (SPG)
  w359599136: policeDepartment,  // University Police Department (UPD) & Parking Services
  w649334874: uchidaHall,     // Yoshihiro Uchida Hall (YUH)
  w25774833: businessTower,  // Business Tower (BT)
  w25774691: boccardoBusinessCenter, // Boccardo Business Center (BBC)
  w467837309: scienceBuilding, // Science Building (SCI)
  w411545037: studentWellness, // Student Wellness Center (SWC)
  r13509190: northParkingGarage, // North Parking Garage (NPG); the Student Services Center is its ground floor
  w25774724: healthBuilding, // Health Building (HB)
  w372288906: associatedStudentsHouse, // Associated Students House (ASH)
  w363686847: childhoodDevelopmentCenter, // AS Childhood Development Center (CDC), unnamed in OSM
  r22496: sweeneyHall,         // Sweeney Hall (SH) + open courtyard & tunnels
  r7974256: spartanComplex,    // Spartan Complex (SPXC + SPXE) + walkable SPXC tunnel
  w25780815: spartanMemorial,  // Spartan Memorial Chapel (SPM)
  w25774806: facultyOffices,   // Faculty Offices Building (FOB)
  w25774647: dwightBentelHall,  // Dwight Bentel Hall (DBH)
  r10631685: washburnHall,      // Washburn Hall (WSH)
  w25775903: itBuilding,       // Information Technology (IT / University Technology Services)
  w791962171: null,            // IT Building SW mechanical screen enclosure (modeled inside itBuilding)
  w25774674: centralClassroom, // Central Classroom Building (CCB)
  w25774728: musicBuilding,    // Music Building & Concert Hall (MUS / MT)
  w25790802: musicAnnex,       // Music Building East Wing / Annex
  w25774609: artBuilding, // Art Building (ART)
  w594034896: campusVillage2,  // Campus Village 2 (CV2)
  w25774740: campusVillageC,   // Campus Village C (CVC)
  w25774742: campusVillageB,   // Campus Village B (CVB)
  w25774741: campusVillageA,   // Campus Village A (CVA)
  w25774755: joeWestHall,      // Joe West Hall (JWH)
  w1020998411: joeWestSkybridge, // Joe West <-> Dining Commons Blue Skybridge
  r5333616: alquistBuilding, // Alfred E. Alquist Building (ALQ)
  w25774765: westGarage,       // SJSU West Garage (4th St & San Salvador)
  w956530357: southCampusGarage, // South Campus Parking Garage (SCG, S 10th St & E Alma Ave)
  w411542756: campusAtmCenter, // Campus ATM Center
  w411543435: serviceBuilding, // Service Building
};

export function buildLandmarks(records, heightAt, grid) {
  const material = solidMaterial(true), waterMat = waterMaterial(), group = new THREE.Group(), built = [], floors = [], ceils = [], roofs = [], colliders = [];
  for (const rec of records) {
    const build = LANDMARKS[rec.id];
    if (!build) continue;
    try {
      const obj = build({ THREE, building: rec, heightAt, palette, paint: paintLit, mergeGeometries, material });
      obj.name = `landmark:${rec.id}`;
      const { collide, floorAt, ceilAt, roofed, resolveCollision } = obj.userData;
      if (collide) { rec.collide = collide; if (collide.length && grid) widen(grid, rec, collide); }
      if (floorAt) floors.push(floorAt);
      if (ceilAt) ceils.push(ceilAt);
      if (roofed) roofs.push(roofed);
      if (resolveCollision) colliders.push(resolveCollision);
      rec.open = obj.userData.open;
      group.add(obj);
      built.push(rec.id);
    } catch (e) { console.warn(`landmark ${rec.id} failed to build:`, e); } // a silent failure is easy to miss: check toolkit.info.landmarks
  }
  const base = foundations(records.filter(r => built.includes(r.id) && !r.open), heightAt);
  if (base) group.add(new THREE.Mesh(paint(base, palette.base), solidMaterial()));
  if (records.some(r => r.id === 'w25774628')) {
    const extras = [
      ['smith-carlos-statue', smithCarlosStatue],
      ['boccardo-gate', boccardoGate],
      ['lucas-gate', lucasGate],
      ['bank-gate', bankGate],
      ['swenson-gate', swensonGate],
      ['boyce-gate', boyceGate],
      ['fernando-gate', fernandoGate],
      ['paseo-fountain', paseoFountain],
      ['tower-lawn-fountain', towerLawnFountain],
      ['uchida-bike-cage', uchidaBikeCage],
      ['spartan-rose-garden', spartanRoseGarden],
      ['paseo-san-antonio-plaza', paseoSanAntonioPlaza],
      ['campus-village-plaza', campusVillagePlaza],
      ['chavez-plaza', chavezPlaza],
      ['art-courtyard', artCourtyard],
      ['art-walks', artWalks],
      ['san-carlos-walk', sanCarlosWalk],
      ['clark-walks', clarkWalks],
      ['union-terrace', unionTerrace],
      ['union-north', unionNorth],
      ['ninth-walk', ninthWalk],
      ['plant-yard', plantYard],
      ['dining-yard', diningYard],
      ['washburn-lawn', washburnLawn],
      ['seventh-walk', seventhWalk],
      ['tower-crossing', towerCrossing],
      ['tower-walk', towerWalk],
      ['uchida-court', uchidaCourt],
      ['isb-lawn', isbLawn],
      ['garage-walk', garageWalk],
      ['macquarrie-plaza', macquarriePlaza],
      ['fernando-side', fernandoSide],
      ['theater-courtyard', theaterCourtyard],
      ['north-walk', northWalk],
      ['boccardo-court', boccardoCourt],
      ['lot-tenth-street', lotTenthStreet],
      ['lot-corporation-yard', lotCorporationYard],
      ['lot-administration', lotAdministration],
    ];
    for (const [id, build] of extras) {
      try {
        const obj = build({ THREE, heightAt, palette, paint: paintLit, mergeGeometries, material, waterMat });
        obj.name = `landmark:${id}`;
        const { collide, floorAt, ceilAt, roofed, resolveCollision } = obj.userData || {};
        if (collide && collide.length && grid) {
          const base = obj.position.y - 1;
          const rec = { id, base, top: base + 12, rings: collide, collide, extra: true };
          widen(grid, rec, collide);
        }
        if (floorAt) floors.push(floorAt);
        if (ceilAt) ceils.push(ceilAt);
        if (roofed) roofs.push(roofed);
        if (resolveCollision) colliders.push(resolveCollision);
        group.add(obj);
        built.push(id);
      } catch (e) { console.warn(`landmark ${id} failed to build:`, e); }
    }
  }
  let triangles = 0, drawCalls = 0;
  group.traverse(o => { if (o.isMesh) { drawCalls++; const g = o.geometry; triangles += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  const floorAt = floors.length ? (x, z, y) => floors.reduce((h, f) => Math.max(h, f(x, z, y)), -Infinity) : null;
  const ceilAt = ceils.length ? (x, z, y) => ceils.reduce((h, f) => Math.min(h, f(x, z, y)), Infinity) : null;
  const roofed = roofs.length ? (x, y, z) => roofs.some(f => f(x, y, z)) : null;
  const resolveCollision = colliders.length ? (pos, r) => { for (const f of colliders) f(pos, r); } : null;
  return { group, floorAt, ceilAt, roofed, resolveCollision, stats: { landmarks: built, drawCalls, triangles } };
}

// Plain foundation walls where the ground beside a landmark drops further below its pad than its own plinth reaches (a
// garage ramp, a lower entrance, a slope), so no wall ends in the air.
function foundations(records, heightAt) {
  const pos = [];
  for (const { rings: [r], base } of records) for (let i = 0; i < r.length; i++) {
    const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L);
    if (!n) continue;
    const ox = (bz - az) / L * 0.02, oz = -(bx - ax) / L * 0.02; // 2 cm inside the wall face: outer rings run counter-clockwise
    const at = k => { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; return [x - ox, z - oz, Math.min(heightAt(x, z), heightAt(x + ox * 25, z + oz * 25)) - 0.3]; };
    for (let k = 0; k < n; k++) {
      const [x0, z0, y0] = at(k), [x1, z1, y1] = at(k + 1);
      if (Math.min(y0, y1) > base - 0.7) continue;
      const t = base - 0.02;
      pos.push(x0, t, z0, x1, t, z1, x1, y1, z1, x0, t, z0, x1, y1, z1, x0, y0, z0);
    }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// Register a record in every grid cell its collision outlines touch, so collision finds it there too.
function widen(grid, rec, rings) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const r of rings) for (const [x, z] of r) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  if (!rec.box) rec.box = [x0, z0, x1, z1];
  const c = grid.cell;
  for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) {
    const x = (i + 0.5) * c, z = (j + 0.5) * c;
    if (!grid.at(x, z).includes(rec)) grid.add(rec, x, z, x, z);
  }
}
