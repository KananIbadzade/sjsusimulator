// sjsu_places.js: SJSU building codes, display names, and short campus history/lore notes for the top banner.

const ENTRIES = [
  ['tower hall', 'TH / MDA', 'Tower Hall & Morris Dailey Auditorium', 'Iconic 1910 Spanish Revival landmark. SJSU was founded in 1857—the oldest public university on the West Coast and founding CSU campus.'],
  ['washington square hall', 'WSQ', 'Washington Square Hall', 'Classic cream-stucco quad hall bordering Tower Lawn, home to social sciences and lecture halls.'],
  ['martin luther king', 'KING', 'Dr. Martin Luther King, Jr. Library', 'Eight-story joint partnership between SJSU and the City of San José—one of the largest joint academic-public libraries in the US.'],
  ['college of engineering', 'ENG', 'Charles W. Davidson College of Engineering', 'Core engine of the Silicon Valley recruiting pipeline, sending engineering and CS talent to Apple, Google, Cisco, and Adobe.'],
  ['student union', 'SU', 'Diaz Compean Student Union', 'Campus hub along 7th St Paseo housing the Welcome Center (WC), Student Union Theater (SUT), and Ballrooms A–C. Guard your lunch from squirrels.'],
  ['interdisciplinary science', 'ISB', 'Interdisciplinary Science Building', 'Eight-story modern science tower housing chemistry, biology, and collaborative research labs.'],
  ['spartan recreation', 'SRAC', 'Spartan Recreation & Aquatic Center', 'Modern athletic and aquatics complex featuring climbing walls, courts, and an outdoor lap pool.'],
  ['event center', 'PCUEC', 'Provident Credit Union Event Center', 'Home arena for Spartan basketball, concerts, and major campus events along 7th Street Paseo.'],
  ['clark hall', 'CL', 'Robert D. Clark Hall', 'Five-story academic hall in the northwest quadrant housing classrooms, advising, and liberal arts offices.'],
  ['duncan hall', 'DH', 'Duncan Hall', 'Science complex and shuttle stop for the 10-minute South Campus express bus to CEFCU Stadium.'],
  ['macquarrie hall', 'MH', 'MacQuarrie Hall', 'Home to Computer Science, Mathematics, and Statistics—a major hub for Silicon Valley software engineers.'],
  ['sweeney hall', 'SH', 'Sweeney Hall', 'Connie L. Lurie College of Education building bordering Paseo de San Carlos.'],
  ['science building', 'SCI', 'Science Building', 'Historic mid-century science hall on the west side facing Tower Lawn and Library Lawn.'],
  ['hugh gillis hall', 'HGH', 'Hugh Gillis Hall', 'Arts and humanities hall housing the Hal Todd Studio Theater (HTT) and University Theatre.'],
  ['dudley moorhead hall', 'DMH', 'Dudley Moorhead Hall', 'Social sciences building along San Fernando Street near MLK Jr. Library.'],
  ['dwight bentel hall', 'DBH', 'Dwight Bentel Hall', 'Historic 1920s hall housing Journalism and Mass Communications on Tower Lawn.'],
  ['central classroom', 'CCB', 'Central Classroom Building', 'High-traffic lecture hall sitting right off the central campus walkway.'],
  ['faculty offices', 'FOB', 'Faculty Offices Building', 'Northwest quadrant offices tucked between Spartan Memorial and Uchida Hall.'],
  ['business tower', 'BT', 'Business Tower', 'Nine-story tower for the Lucas College and Graduate School of Business.'],
  ['boccardo business', 'BBC', 'Boccardo Business Center', 'Main classroom center for SJSU business students on the northeast side of campus.'],
  ['art building', 'ART', 'Art Building', 'Studios, galleries, and design labs for SJSU Art and Art History.'],
  ['music building', 'MUS', 'Music Building', 'School of Music and Dance classrooms and the Music Concert Hall (MT).'],
  ['uchida hall', 'YUH', 'Yoshihiro Uchida Hall', 'Named after legendary SJSU judo coach Yosh Uchida; home to kinesiology and martial arts.'],
  ['spartan complex', 'SPX', 'Spartan Complex', 'Historic athletic and kinesiology complex spanning Central and East wings.'],
  ['spartan memorial', 'SPM', 'Spartan Memorial Chapel', 'Quiet mid-century campus chapel honoring SJSU alumni who served in the armed forces.'],
  ['student wellness', 'SWC', 'Student Wellness Center', 'Medical clinic, counseling, and student health services right off 7th Street Paseo.'],
  ['student health', 'HB', 'Health Building', 'College of Health and Human Sciences offices and classrooms.'],
  ['administration building', 'ADM', 'Administration Building', 'Campus administrative offices near San Fernando and 7th Street.'],
  ['industrial studies', 'IS', 'Industrial Studies', 'Engineering technology, aviation, and industrial design labs.'],
  ['campus village 2', 'CV2', 'Campus Village 2', 'Modern ten-story freshman residence hall on the southeast side of Main Campus.'],
  ['campus village a', 'CVA', 'Campus Village A', 'Upper-division student apartments in the Campus Village housing complex.'],
  ['campus village b', 'CVB', 'Campus Village B', 'High-rise student apartments overlooking downtown San José and the east foothills.'],
  ['campus village c', 'CVC', 'Campus Village C', 'Suite-style student housing bordering San Salvador Street.'],
  ['joe west hall', 'JWH', 'Joe West Hall', 'Classic twelve-story SJSU residence hall—a rite of passage for generations of freshmen.'],
  ['washburn hall', 'WSH', 'Washburn Hall', 'Classic brick residence hall near Joe West and the Dining Commons.'],
  ['dining commons', 'DC', 'The Commons (Dining Commons)', 'Main residential dining hall serving Campus Village, Joe West, and Washburn Hall.'],
  ['north parking garage', 'NPG', 'North Parking Garage', 'Welcome to the Parking Garage Hunger Games—circling 10th Street for a commuter spot is a daily SJSU sport.'],
  ['south parking garage', 'SPG', 'South Parking Garage', 'High-demand 7th Street commuter garage—prime territory for the Parking Garage Hunger Games.'],
  ['west garage', 'WPG', 'West Parking Garage', '4th Street commuter garage right next to Duncan Hall and the Interdisciplinary Science Building.'],
  ['south campus garage', 'SCG', 'South Campus Parking Garage', '1,900+ spaces at South Campus with a free 10-minute shuttle to Duncan Hall—the commuter escape hatch.'],
  ['south campus', 'SOUTH', 'SJSU South Campus Athletics Complex', '1.5 miles south of Main Campus—home to CEFCU Stadium, Spartan Athletics Center, sports fields, and the South Campus Garage shuttle.'],
  ['hammer theatre', 'HT', 'Hammer Theatre Center', 'Downtown SJSU performing arts venue on Paseo de San Antonio hosting theatre, music, and talks.'],
  ['alquist', 'ALQ', 'Alquist Building', 'Off-campus SJSU site on San Carlos Street slated for workforce housing.'],
  ['art foundry', 'AF', 'SJSU Art Foundry', 'Sculpture and metalworking facility on S 5th Street along the corridor toward South Campus.'],
  ['city hall', 'SJCH', 'San José City Hall', 'Iconic glass rotunda just north of campus—downtown neighbor to SJSU.'],
  ['cefcu stadium', 'CEFCU', 'CEFCU Stadium', 'Home of SJSU Spartan Football at South Campus, 1.5 miles south of Main Campus.'],
  ['spartan athletics center', 'SAC', 'Spartan Athletics Center', 'Modern athletics performance and football operations facility overlooking CEFCU Stadium.'],
  ['simpkins stadium', 'SSC', 'Simpkins Stadium Center', 'South Campus athletics administration and stadium support building.'],
  ['koret', 'KORET', 'Koret Athletic Training Center', 'Training and rehab facility at South Campus next to Lot 9 and the softball complex.'],
  ['east fieldhouse', 'EFH', 'East Fieldhouse', 'South Campus athletics fieldhouse near the practice fields and baseball diamond.'],
  ['spartan soccer', 'SOCCER', 'Spartan Soccer Complex', 'Home pitch for SJSU men’s and women’s soccer at South Campus.'],
  ['spartan softball', 'SOFTBALL', 'Spartan Softball Stadium', 'Home diamond for SJSU Softball at South Campus.'],
  ['excite ballpark', 'BASEBALL', 'Excite Ballpark', 'Historic San José ballpark hosting SJSU Spartan Baseball and the San Jose Giants.'],
  ['paseo de cesar', '7TH ST', '7th Street Plaza (Paseo de César Chávez)', 'Main pedestrian spine of SJSU—dodging clipboard petitioners without making eye contact is an unofficial campus sport.'],
  ['paseo de san carlos', 'PASEO', 'Paseo de San Carlos', 'East–west pedestrian promenade connecting MLK Library, Tower Lawn, Student Union, and Campus Village.'],
  ['tower lawn', 'LAWN', 'Tower Lawn', 'Historic green heart of SJSU—home to fearless campus squirrels that will stare you down for a bite of lunch.'],
  ['library lawn', 'LAWN', 'Library Lawn', 'Shaded west lawn between MLK Jr. Library and Science Building.'],
  ['rose garden', 'GARDEN', 'Spartan Rose Garden', 'Quiet pocket garden tucked in the northwest quad near Clark Hall and Administration.'],
  ['engineering courtyard', 'ENG', 'Engineering Courtyard', 'Central outdoor hangout for SJSU engineering and CS students between classes.'],
  ['community garden', 'CG', 'AS Community Garden', 'Student-run organic garden operated by Associated Students on the south edge of campus.'],
  ['spartan village', 'SVP', 'Spartan Village on the Paseo', 'Curved residence tower on Paseo de San Antonio, west of Main Campus.'],
  ['international house', 'IH', 'International House', 'Residence with a columned brick-step portico.'],
  ['university technology services', 'IT', 'Information Technology (University Technology Services)', 'Campus computer center, with a blue entrance awning facing Clark Hall.'],
  ['san jose cogeneration', 'CP', 'Central Plant', 'Brick plant with an equipment yard behind its east walls.'],
  ['corporation yard a', 'CYA', 'Corporation Yard Offices', 'Small office block of the campus corporation yard.'],
  ['corporation yard b', 'CYB', 'Corporation Yard Trades Building', 'Long trades wing of the campus corporation yard.'],
  ['associated students house', 'ASH', 'Associated Students House', 'Two-storey wood house, the old Scheller House.'],
  ['child development center', 'CDC', 'AS Child Development Center', 'Associated Students child care center on S 8th Street.'],
  ['police department', 'UPD', 'University Police Department', 'Next to the South Parking Garage on 7th Street.'],
];

// Campus buildings that carry no name in the map data, by id.
const UNNAMED = {
  w363686847: 'Child Development Center', w359599136: 'University Police Department', w503822366: 'CEFCU Stadium', w25790802: 'Music Building',
  w1078136776: 'Spartan Recreation and Aquatic Center', w1078136777: 'Spartan Recreation and Aquatic Center',
};
export const buildingName = b => b.name || UNNAMED[b.id];

// A point in front of the main entrance (x, z), for buildings whose nearest walk is at a side wall.
export const DOORS = {
  w25774628: [-185, 22], w25774831: [49, -105], r22601: [-58, -127], w1078071070: [-105, 250], // the shuttle stops at Tower Hall, SU, ENG and ISB
  w25774723: [19, 16.1],     // Event Center, foot of the north stairs on 7th Street
  w25774763: [-62.5, 335.5], // Duncan Hall, south entrance
  w25774754: [212.6, 139.8],   // Dining Commons, foot of the stairs
  w25774678: [-71.4, 196.4], // MacQuarrie Hall, canopy on the lawn side
};

// What people may type for a place, by code: other names, abbreviations and what it is for. Only what the notes above,
// the map data and docs/building-waves.md say.
export const WORDS = {
  TH: 'tower, morris dailey auditorium, mda', WSQ: 'social sciences', KING: 'library, mlk, mlk library, king library, books', ENG: 'engr, engineering building',
  SU: 'union, welcome center, wc, student union theater, sut, ballroom, lunch', ISB: 'science, chemistry, biology, labs, new science building',
  SRAC: 'gym, fitness, workout, rec center, pool, swimming, climbing wall, sports', PCUEC: 'event center, arena, basketball, concert',
  CL: 'advising, liberal arts', DH: 'science, bus', MH: 'computer science, cs, math, maths, statistics', SH: 'education, teaching',
  SCI: 'science', HGH: 'htt, hal todd theatre, university theatre, theater, drama', DMH: 'irc, instructional resource center, social sciences',
  DBH: 'journalism, mass communications, media', BT: 'business', BBC: 'business, business classes, business school', ART: 'gallery, art history', MUS: 'mt, concert hall, dance',
  YUH: 'judo, martial arts, kinesiology', SPX: 'spxc, spxe, kinesiology', SPM: 'chapel, naissc, native american indigenous student success center',
  SWC: 'health center, doctor, clinic, counseling, medical', HB: 'health, health and human sciences', ADM: 'admin, crc, career center', IS: 'aviation, industrial design',
  CV2: 'dorms, housing', CVA: 'dorms, housing, apartments', CVB: 'dorms, housing, apartments', CVC: 'dorms, housing', JWH: 'dorms, housing, west hall', WSH: 'dorms, housing',
  DC: 'food, eat, dining hall, cafeteria', NPG: 'parking, garage, north garage, tenth street garage, ssc, student services center',
  SPG: 'parking, garage, south garage, seventh street garage', WPG: 'parking, garage, fourth street garage', SCG: 'parking, garage, park and ride',
  HT: 'theatre, theater', CEFCU: 'football, stadium', BASEBALL: 'san jose giants', SVP: 'dorms, housing', IH: 'dorms, housing', IT: 'uts, computer center, cc',
  UPD: 'police, campus police', CDC: 'day care, childcare', '7TH ST': 'spawn, start', CP: 'power plant',
};

export function lookupPlace(rawName) {
  if (!rawName) return null;
  const low = rawName.toLowerCase();
  for (const [rank, [needle, code, title, note]] of ENTRIES.entries()) {
    if (low.includes(needle)) return { code, title, note, priority: 2, rank };
  }
  return { code: 'SJ', title: rawName, note: 'Downtown San José · SJSU campus neighborhood', priority: 1 };
}
