// greeter_lines.js: what the greeters on campus say (greeter_talk.js shows it). This is a fan-made world, so nobody speaks for the
// university here. Every fact has the public page where it was read, and all pages were read on the day in READ. A ranking names its
// publisher and year. `at` lists the stations (campus_life.js) that stand near the place; they tell that line first.
export const READ = '2026-12-22';
export const LONGEST = 110; // characters: three short lines on a phone

export const WELCOMES = [
  'Hey, welcome to San José State!',
  'Hi there! Welcome to campus.',
  'Welcome, Spartan! Got a minute?',
  'Hello! First time here? Take a look around!',
  'Hey! Good to see you at San José State.',
];

const SJSU = 'https://en.wikipedia.org/wiki/San_Jose_State_University', SPARTANS = 'https://en.wikipedia.org/wiki/San_Jose_State_Spartans';
const STATUE = 'https://en.wikipedia.org/wiki/Victory_Salute_(statue)', CITY = 'https://en.wikipedia.org/wiki/San_Jose,_California';
const ARCHIVE = 'https://library.sjsu.edu/c.php?g=230064&p=1526934', NUMBERS = 'https://www.sjsu.edu/facts-and-accomplishments/facts.php';
const PRAISE = 'https://www.sjsu.edu/facts-and-accomplishments/accomplishments.php';
const US_NEWS = 'https://blogs.sjsu.edu/newsroom/2026/usnwr-2027-rankings/';

export const LINES = [
  // history
  { text: 'This school began in San Francisco in 1857. It moved to San José in 1871.', from: SJSU },
  { text: 'It is the oldest public college on the West Coast. It began by training teachers.', from: ARCHIVE },
  { text: 'In 1882 this school opened a branch in Los Angeles. Today that branch is UCLA.', from: SJSU },
  { text: 'This school has had seven names. The last one, San José State University, came in 1974.', from: ARCHIVE },
  { text: 'San José State was the first campus of the California State University.', from: ARCHIVE },
  { text: 'Students have made their own newspaper, the Spartan Daily, since 1934.', from: SJSU },
  { text: 'Students started the radio club W6YL in 1927. It is still on the air.', from: SJSU },
  { text: 'In 2012, SJSU and NASA Ames launched a tiny satellite, the TechEdSat.', from: SJSU },
  // Spartans
  { text: 'Before "Spartans", teams here were called Daniels, Teachers, Pedagogues and Normals.', from: SPARTANS },
  { text: 'In 1924, students, teachers and staff voted for the Spartans as the mascot.', from: 'https://blogs.sjsu.edu/newsroom/2024/a-true-spartan-heart/' },
  { text: 'The mascot is Sammy Spartan. Go say hi if you meet Sammy!', from: SPARTANS },
  { text: 'There are more than 350,000 current and former Spartans.', from: NUMBERS },
  { text: 'San José State won the first national college judo championship, in 1962.', from: 'https://en.wikipedia.org/wiki/Yoshihiro_Uchida' },
  { text: 'The track team was once so fast that the school got a nickname: Speed City.', from: SPARTANS },
  // places
  { text: 'By Tower Hall, a statue honors Tommie Smith and John Carlos and their protest at the 1968 Olympics.', from: STATUE },
  { text: 'The second-place spot on the Smith and Carlos statue is empty, so that you can stand there.', from: STATUE },
  { text: 'Tower Hall is from 1910. It is the oldest building on campus.', from: 'https://en.wikipedia.org/wiki/Tower_Hall_(San_Jose_State_University)' },
  { text: 'In 2003 the King Library became the first in the U.S. shared by a big city and a university.', from: 'https://blogs.sjsu.edu/newsroom/2022/what-to-know-about-sjsus-king-library/' },
  { text: 'On floor 5 of the King Library there is a lock of Beethoven\'s hair. Really!', from: 'https://www.sjsu.edu/beethoven/' },
  { text: 'The Student Union has a bowling alley, a game room and ballrooms inside.', from: SJSU, at: [0] },
  { text: 'The Event Center seats about 5,000 people for games, and more for concerts.', from: SJSU, at: [1, 2, 3] },
  { text: 'The Student Wellness Center on 7th Street is from 2015. It has a health center and counseling.', from: SJSU, at: [2] },
  { text: 'The recreation center opened in 2019. It has a climbing wall, an indoor track and pools.', from: SJSU, at: [3, 4] },
  { text: 'The Interdisciplinary Science Building was finished in 2023. It is full of labs.', from: SJSU },
  { text: 'SJSU also runs a marine lab by the ocean, at Moss Landing on Monterey Bay.', from: SJSU },
  // the city
  { text: 'Long before the city, the Tamien people of the Ohlone lived here.', from: CITY },
  { text: 'San José was founded in 1777. It was the first civilian town in Spanish California.', from: CITY },
  { text: 'San José was the first capital of the state of California.', from: CITY },
  { text: 'San José is the 13th largest city in the U.S. About 990,000 people lived here in 2025.', from: CITY },
  // rankings and numbers
  { text: 'U.S. News, 2027 edition: SJSU shares place 67 among public national universities.', from: US_NEWS },
  { text: 'U.S. News, 2027 edition: SJSU shares place 37 in the U.S. for social mobility.', from: US_NEWS },
  { text: 'The Wall Street Journal, 2026: SJSU is number 5 among public universities in the U.S.', from: PRAISE },
  { text: 'Money magazine, 2026: five stars for SJSU in its list of the best colleges in America.', from: PRAISE },
  { text: 'More than 40,000 students are enrolled at SJSU, the university said in November 2026.', from: NUMBERS },
  // this world
  { text: 'Tired? Go near a bench and sit down for a while.', tip: true },
  { text: 'Open the map and search for a place. Try "gym" or "library".', tip: true },
  { text: 'The pools at the recreation center are open. Come in from 8th Street and jump in!', tip: true },
  { text: 'Need wheels? Bikes and scooters stand at docks around campus.', tip: true },
  { text: 'You can fly here. Please don\'t try that on the real campus!', tip: true },
  { text: 'This is a fan-made world, not an official SJSU site. Enjoy it!', tip: true },
];
