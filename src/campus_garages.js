// Campus parking structures. House garages tagged `garage` in OSM are not in this set.
export const CAMPUS_GARAGE_IDS = ['w25774762', 'r13509190', 'w25774765', 'w956530357'];
export const CAMPUS_GARAGE = new Set(CAMPUS_GARAGE_IDS);

// Open decks read short in the 2020 LiDAR. A tagged level count that cannot fit in the measured
// height is rebuilt at 3.15 m per deck. Other buildings keep their stored height.
export function garageHeight(b) {
  if (!CAMPUS_GARAGE.has(b.id) || !(b.lv >= 2) || !(b.h < b.lv * 2.6)) return b.h;
  return Math.round(b.lv * 3.15 * 10) / 10;
}
