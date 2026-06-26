/* ================================================
   IPL AUCTION WARS — js/players.js
   Complete player database (120 players) and
   player rendering utilities.
   ================================================ */

'use strict';

/* ── Player Database ─────────────────────────────── */
/**
 * Each player object:
 * {
 *   id, name, role, country, age, rating,
 *   basePrice, form, type, set, emoji,
 *   specialty (optional), isMarquee (optional)
 * }
 *
 * Roles:   BAT | BOWL | ALL | WK
 * Types:   MARQUEE | INTERNATIONAL | DOMESTIC | YOUNG | UNCAPPED
 * Sets:    marquee | batsmen | bowlers | allrounders | keepers | emerging
 * Form:    0=Poor … 5=Outstanding
 */
const PLAYER_DATABASE = [

  /* ── MARQUEE SET (10 players) ─────────────────── */
  { id:'p001', name:'Virat Kohli',       role:'BAT',  country:'India',       age:35, rating:97, basePrice:2.00, form:5, type:'MARQUEE', set:'marquee', emoji:'👑', specialty:'Chase Master', isMarquee:true },
  { id:'p002', name:'Rohit Sharma',      role:'BAT',  country:'India',       age:37, rating:95, basePrice:2.00, form:4, type:'MARQUEE', set:'marquee', emoji:'🏆', specialty:'Powerplay King', isMarquee:true },
  { id:'p003', name:'MS Dhoni',          role:'WK',   country:'India',       age:42, rating:93, basePrice:2.00, form:4, type:'MARQUEE', set:'marquee', emoji:'🐦', specialty:'Finisher', isMarquee:true },
  { id:'p004', name:'Jasprit Bumrah',    role:'BOWL', country:'India',       age:30, rating:98, basePrice:2.00, form:5, type:'MARQUEE', set:'marquee', emoji:'🎯', specialty:'Death Bowler', isMarquee:true },
  { id:'p005', name:'Hardik Pandya',     role:'ALL',  country:'India',       age:30, rating:92, basePrice:2.00, form:4, type:'MARQUEE', set:'marquee', emoji:'⚡', specialty:'Explosive All-Rounder', isMarquee:true },
  { id:'p006', name:'Suryakumar Yadav',  role:'BAT',  country:'India',       age:33, rating:96, basePrice:2.00, form:5, type:'MARQUEE', set:'marquee', emoji:'☀️', specialty:'360° Batsman', isMarquee:true },
  { id:'p007', name:'Pat Cummins',       role:'ALL',  country:'Australia',   age:31, rating:94, basePrice:2.00, form:5, type:'MARQUEE', set:'marquee', emoji:'🦘', specialty:'Pace All-Rounder', isMarquee:true },
  { id:'p008', name:'Rashid Khan',       role:'BOWL', country:'Afghanistan', age:25, rating:95, basePrice:2.00, form:5, type:'MARQUEE', set:'marquee', emoji:'🌀', specialty:'Wrist Spinner', isMarquee:true },
  { id:'p009', name:'Jos Buttler',       role:'WK',   country:'England',     age:33, rating:94, basePrice:2.00, form:4, type:'MARQUEE', set:'marquee', emoji:'🦁', specialty:'Explosive Opener', isMarquee:true },
  { id:'p010', name:'KL Rahul',          role:'WK',   country:'India',       age:32, rating:91, basePrice:2.00, form:4, type:'MARQUEE', set:'marquee', emoji:'🎨', specialty:'Stylish Keeper-Bat', isMarquee:true },

  /* ── BATSMEN SET (25 players) ─────────────────── */
  { id:'p011', name:'Shubman Gill',      role:'BAT', country:'India',       age:24, rating:90, basePrice:2.00, form:5, type:'INTERNATIONAL', set:'batsmen', emoji:'🌸' },
  { id:'p012', name:'David Warner',      role:'BAT', country:'Australia',   age:37, rating:88, basePrice:1.00, form:3, type:'INTERNATIONAL', set:'batsmen', emoji:'⚡' },
  { id:'p013', name:'Quinton de Kock',   role:'WK',  country:'South Africa',age:31, rating:87, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'batsmen', emoji:'🦁' },
  { id:'p014', name:'Faf du Plessis',    role:'BAT', country:'South Africa',age:39, rating:85, basePrice:1.00, form:3, type:'INTERNATIONAL', set:'batsmen', emoji:'🦊' },
  { id:'p015', name:'Devon Conway',      role:'WK',  country:'New Zealand', age:32, rating:86, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'batsmen', emoji:'🥝' },
  { id:'p016', name:'Ishan Kishan',      role:'WK',  country:'India',       age:25, rating:84, basePrice:1.00, form:3, type:'DOMESTIC', set:'batsmen', emoji:'🔥' },
  { id:'p017', name:'Ruturaj Gaikwad',   role:'BAT', country:'India',       age:27, rating:86, basePrice:1.00, form:4, type:'DOMESTIC', set:'batsmen', emoji:'🌟' },
  { id:'p018', name:'Prithvi Shaw',      role:'BAT', country:'India',       age:24, rating:80, basePrice:0.50, form:3, type:'DOMESTIC', set:'batsmen', emoji:'⚡' },
  { id:'p019', name:'Ajinkya Rahane',    role:'BAT', country:'India',       age:35, rating:78, basePrice:0.50, form:3, type:'DOMESTIC', set:'batsmen', emoji:'📚' },
  { id:'p020', name:'Sanju Samson',      role:'WK',  country:'India',       age:29, rating:87, basePrice:1.00, form:4, type:'DOMESTIC', set:'batsmen', emoji:'👑' },
  { id:'p021', name:'Travis Head',       role:'BAT', country:'Australia',   age:30, rating:89, basePrice:2.00, form:5, type:'INTERNATIONAL', set:'batsmen', emoji:'🦘' },
  { id:'p022', name:'Philip Salt',       role:'WK',  country:'England',     age:27, rating:83, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'batsmen', emoji:'🧂' },
  { id:'p023', name:'Will Jacks',        role:'BAT', country:'England',     age:25, rating:82, basePrice:0.50, form:4, type:'INTERNATIONAL', set:'batsmen', emoji:'🃏' },
  { id:'p024', name:'Yashasvi Jaiswal',  role:'BAT', country:'India',       age:22, rating:88, basePrice:2.00, form:5, type:'DOMESTIC', set:'batsmen', emoji:'🌠' },
  { id:'p025', name:'Rahul Tripathi',    role:'BAT', country:'India',       age:32, rating:77, basePrice:0.50, form:3, type:'DOMESTIC', set:'batsmen', emoji:'🌊' },
  { id:'p026', name:'Manish Pandey',     role:'BAT', country:'India',       age:34, rating:76, basePrice:0.50, form:2, type:'DOMESTIC', set:'batsmen', emoji:'🏛️' },
  { id:'p027', name:'Robin Uthappa',     role:'WK',  country:'India',       age:38, rating:72, basePrice:0.20, form:2, type:'DOMESTIC', set:'batsmen', emoji:'🦆' },
  { id:'p028', name:'Rilee Rossouw',     role:'BAT', country:'South Africa',age:34, rating:82, basePrice:0.50, form:4, type:'INTERNATIONAL', set:'batsmen', emoji:'🦏' },
  { id:'p029', name:'Tilak Varma',       role:'BAT', country:'India',       age:22, rating:83, basePrice:1.00, form:4, type:'DOMESTIC', set:'batsmen', emoji:'🌱' },
  { id:'p030', name:'Rajat Patidar',     role:'BAT', country:'India',       age:30, rating:80, basePrice:0.50, form:3, type:'DOMESTIC', set:'batsmen', emoji:'🎖️' },
  { id:'p031', name:'Abhishek Sharma',   role:'BAT', country:'India',       age:23, rating:79, basePrice:0.50, form:4, type:'DOMESTIC', set:'batsmen', emoji:'⭐' },
  { id:'p032', name:'Heinrich Klaasen',  role:'WK',  country:'South Africa',age:32, rating:88, basePrice:1.00, form:5, type:'INTERNATIONAL', set:'batsmen', emoji:'⚒️' },
  { id:'p033', name:'Aiden Markram',     role:'BAT', country:'South Africa',age:29, rating:85, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'batsmen', emoji:'🎯' },
  { id:'p034', name:'Shreyas Iyer',      role:'BAT', country:'India',       age:29, rating:86, basePrice:1.00, form:4, type:'DOMESTIC', set:'batsmen', emoji:'💫' },
  { id:'p035', name:'Devdutt Padikkal',  role:'BAT', country:'India',       age:23, rating:79, basePrice:0.50, form:3, type:'DOMESTIC', set:'batsmen', emoji:'🌿' },

  /* ── BOWLERS SET (25 players) ─────────────────── */
  { id:'p036', name:'Mohammed Shami',    role:'BOWL', country:'India',       age:33, rating:93, basePrice:2.00, form:5, type:'INTERNATIONAL', set:'bowlers', emoji:'🎯' },
  { id:'p037', name:'Trent Boult',       role:'BOWL', country:'New Zealand', age:34, rating:90, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'bowlers', emoji:'🥝' },
  { id:'p038', name:'Mitchell Starc',    role:'BOWL', country:'Australia',   age:34, rating:91, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'bowlers', emoji:'⭐' },
  { id:'p039', name:'Kagiso Rabada',     role:'BOWL', country:'South Africa',age:28, rating:92, basePrice:2.00, form:5, type:'INTERNATIONAL', set:'bowlers', emoji:'🦁' },
  { id:'p040', name:'Yuzvendra Chahal',  role:'BOWL', country:'India',       age:33, rating:87, basePrice:1.00, form:4, type:'DOMESTIC', set:'bowlers', emoji:'🌀' },
  { id:'p041', name:'Axar Patel',        role:'ALL',  country:'India',       age:30, rating:86, basePrice:1.00, form:4, type:'DOMESTIC', set:'bowlers', emoji:'🏛️' },
  { id:'p042', name:'Ravichandran Ashwin',role:'ALL', country:'India',       age:37, rating:88, basePrice:1.00, form:3, type:'DOMESTIC', set:'bowlers', emoji:'🎓' },
  { id:'p043', name:'Sunil Narine',      role:'ALL',  country:'West Indies', age:35, rating:87, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'bowlers', emoji:'🌴' },
  { id:'p044', name:'Josh Hazlewood',    role:'BOWL', country:'Australia',   age:33, rating:88, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'bowlers', emoji:'🦌' },
  { id:'p045', name:'Mark Wood',         role:'BOWL', country:'England',     age:34, rating:86, basePrice:1.00, form:3, type:'INTERNATIONAL', set:'bowlers', emoji:'🪵' },
  { id:'p046', name:'Arshdeep Singh',    role:'BOWL', country:'India',       age:25, rating:84, basePrice:1.00, form:4, type:'DOMESTIC', set:'bowlers', emoji:'⚔️' },
  { id:'p047', name:'Harshal Patel',     role:'BOWL', country:'India',       age:33, rating:82, basePrice:0.50, form:3, type:'DOMESTIC', set:'bowlers', emoji:'🔥' },
  { id:'p048', name:'T Natarajan',       role:'BOWL', country:'India',       age:32, rating:80, basePrice:0.50, form:3, type:'DOMESTIC', set:'bowlers', emoji:'🌙' },
  { id:'p049', name:'Dushmantha Chameera',role:'BOWL',country:'Sri Lanka',   age:32, rating:82, basePrice:0.50, form:3, type:'INTERNATIONAL', set:'bowlers', emoji:'🦁' },
  { id:'p050', name:'Deepak Chahar',     role:'BOWL', country:'India',       age:31, rating:80, basePrice:0.50, form:3, type:'DOMESTIC', set:'bowlers', emoji:'🌊' },
  { id:'p051', name:'Bhuvneshwar Kumar', role:'BOWL', country:'India',       age:33, rating:82, basePrice:0.50, form:3, type:'DOMESTIC', set:'bowlers', emoji:'📐' },
  { id:'p052', name:'Avesh Khan',        role:'BOWL', country:'India',       age:27, rating:78, basePrice:0.50, form:3, type:'DOMESTIC', set:'bowlers', emoji:'⚡' },
  { id:'p053', name:'Varun Chakravarthy',role:'BOWL', country:'India',       age:32, rating:80, basePrice:0.50, form:3, type:'DOMESTIC', set:'bowlers', emoji:'🌀' },
  { id:'p054', name:'Kuldeep Yadav',     role:'BOWL', country:'India',       age:29, rating:84, basePrice:1.00, form:4, type:'DOMESTIC', set:'bowlers', emoji:'🦅' },
  { id:'p055', name:'Mayank Yadav',      role:'BOWL', country:'India',       age:22, rating:83, basePrice:1.00, form:4, type:'DOMESTIC', set:'bowlers', emoji:'🚀' },
  { id:'p056', name:'Gerald Coetzee',    role:'BOWL', country:'South Africa',age:23, rating:82, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'bowlers', emoji:'⚡' },
  { id:'p057', name:'Nuwan Thushara',    role:'BOWL', country:'Sri Lanka',   age:28, rating:79, basePrice:0.50, form:3, type:'INTERNATIONAL', set:'bowlers', emoji:'🌴' },
  { id:'p058', name:'Akash Deep',        role:'BOWL', country:'India',       age:27, rating:79, basePrice:0.50, form:3, type:'DOMESTIC', set:'bowlers', emoji:'🌊' },
  { id:'p059', name:'Yash Dayal',        role:'BOWL', country:'India',       age:26, rating:77, basePrice:0.25, form:3, type:'DOMESTIC', set:'bowlers', emoji:'🌟' },
  { id:'p060', name:'Alzarri Joseph',    role:'BOWL', country:'West Indies', age:27, rating:83, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'bowlers', emoji:'🌊' },

  /* ── ALL-ROUNDERS SET (20 players) ────────────── */
  { id:'p061', name:'Ravindra Jadeja',   role:'ALL',  country:'India',       age:35, rating:93, basePrice:2.00, form:5, type:'INTERNATIONAL', set:'allrounders', emoji:'⚔️' },
  { id:'p062', name:'Ben Stokes',        role:'ALL',  country:'England',     age:32, rating:90, basePrice:2.00, form:4, type:'INTERNATIONAL', set:'allrounders', emoji:'🦁' },
  { id:'p063', name:'Glenn Maxwell',     role:'ALL',  country:'Australia',   age:35, rating:91, basePrice:2.00, form:4, type:'INTERNATIONAL', set:'allrounders', emoji:'⚡' },
  { id:'p064', name:'Sam Curran',        role:'ALL',  country:'England',     age:25, rating:85, basePrice:1.00, form:3, type:'INTERNATIONAL', set:'allrounders', emoji:'🌿' },
  { id:'p065', name:'Liam Livingstone',  role:'ALL',  country:'England',     age:30, rating:86, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'allrounders', emoji:'⚡' },
  { id:'p066', name:'Marcus Stoinis',    role:'ALL',  country:'Australia',   age:34, rating:84, basePrice:1.00, form:3, type:'INTERNATIONAL', set:'allrounders', emoji:'🦘' },
  { id:'p067', name:'Krunal Pandya',     role:'ALL',  country:'India',       age:33, rating:80, basePrice:0.50, form:3, type:'DOMESTIC', set:'allrounders', emoji:'🌟' },
  { id:'p068', name:'Shahbaz Ahmed',     role:'ALL',  country:'India',       age:29, rating:78, basePrice:0.50, form:3, type:'DOMESTIC', set:'allrounders', emoji:'🎯' },
  { id:'p069', name:'Mitchell Santner',  role:'ALL',  country:'New Zealand', age:32, rating:81, basePrice:0.50, form:3, type:'INTERNATIONAL', set:'allrounders', emoji:'🥝' },
  { id:'p070', name:'David Miller',      role:'BAT',  country:'South Africa',age:34, rating:84, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'allrounders', emoji:'🔨' },
  { id:'p071', name:'Jason Holder',      role:'ALL',  country:'West Indies', age:32, rating:83, basePrice:1.00, form:3, type:'INTERNATIONAL', set:'allrounders', emoji:'🌊' },
  { id:'p072', name:'Washington Sundar', role:'ALL',  country:'India',       age:24, rating:80, basePrice:0.50, form:3, type:'DOMESTIC', set:'allrounders', emoji:'🌞' },
  { id:'p073', name:'Shaun Marsh',       role:'BAT',  country:'Australia',   age:40, rating:72, basePrice:0.20, form:2, type:'INTERNATIONAL', set:'allrounders', emoji:'🦘' },
  { id:'p074', name:'Shivam Dube',       role:'ALL',  country:'India',       age:30, rating:79, basePrice:0.50, form:3, type:'DOMESTIC', set:'allrounders', emoji:'💪' },
  { id:'p075', name:'Romario Shepherd', role:'ALL',  country:'West Indies', age:29, rating:79, basePrice:0.50, form:3, type:'INTERNATIONAL', set:'allrounders', emoji:'🌴' },
  { id:'p076', name:'Vijay Shankar',     role:'ALL',  country:'India',       age:32, rating:75, basePrice:0.25, form:2, type:'DOMESTIC', set:'allrounders', emoji:'🏔️' },
  { id:'p077', name:'Naman Dhir',        role:'ALL',  country:'India',       age:25, rating:74, basePrice:0.25, form:3, type:'UNCAPPED', set:'allrounders', emoji:'🌟' },
  { id:'p078', name:'Riyan Parag',       role:'ALL',  country:'India',       age:22, rating:78, basePrice:0.50, form:3, type:'DOMESTIC', set:'allrounders', emoji:'🌸' },
  { id:'p079', name:'Gurjapneet Singh',  role:'ALL',  country:'India',       age:23, rating:72, basePrice:0.20, form:3, type:'UNCAPPED', set:'allrounders', emoji:'🌱' },
  { id:'p080', name:'Rachin Ravindra',   role:'ALL',  country:'New Zealand', age:24, rating:83, basePrice:1.00, form:4, type:'INTERNATIONAL', set:'allrounders', emoji:'🥝' },

  /* ── WICKET KEEPERS SET (10 players) ──────────── */
  { id:'p081', name:'Rishabh Pant',      role:'WK', country:'India',       age:26, rating:92, basePrice:2.00, form:5, type:'INTERNATIONAL', set:'keepers', emoji:'⚡' },
  { id:'p082', name:'Jonny Bairstow',    role:'WK', country:'England',     age:34, rating:84, basePrice:1.00, form:3, type:'INTERNATIONAL', set:'keepers', emoji:'🧤' },
  { id:'p083', name:'Alex Carey',        role:'WK', country:'Australia',   age:33, rating:80, basePrice:0.50, form:3, type:'INTERNATIONAL', set:'keepers', emoji:'🦘' },
  { id:'p084', name:'Matthew Wade',      role:'WK', country:'Australia',   age:36, rating:77, basePrice:0.50, form:2, type:'INTERNATIONAL', set:'keepers', emoji:'🦘' },
  { id:'p085', name:'Dhruv Jurel',       role:'WK', country:'India',       age:23, rating:79, basePrice:0.50, form:4, type:'DOMESTIC', set:'keepers', emoji:'💎' },
  { id:'p086', name:'Abishek Porel',     role:'WK', country:'India',       age:21, rating:73, basePrice:0.25, form:3, type:'UNCAPPED', set:'keepers', emoji:'🌱' },
  { id:'p087', name:'Prabhsimran Singh', role:'WK', country:'India',       age:22, rating:76, basePrice:0.25, form:3, type:'UNCAPPED', set:'keepers', emoji:'⚡' },
  { id:'p088', name:'Wriddhiman Saha',   role:'WK', country:'India',       age:39, rating:72, basePrice:0.20, form:2, type:'DOMESTIC', set:'keepers', emoji:'🧤' },
  { id:'p089', name:'Karan Sharma',      role:'WK', country:'India',       age:27, rating:70, basePrice:0.20, form:2, type:'UNCAPPED', set:'keepers', emoji:'🎯' },
  { id:'p090', name:'N Jagadeesan',      role:'WK', country:'India',       age:28, rating:74, basePrice:0.25, form:3, type:'DOMESTIC', set:'keepers', emoji:'🌟' },

  /* ── EMERGING PLAYERS SET (30 players) ────────── */
  { id:'p091', name:'Rinku Singh',       role:'BAT', country:'India', age:26, rating:80, basePrice:0.50, form:4, type:'YOUNG', set:'emerging', emoji:'💍' },
  { id:'p092', name:'Nitish Rana',       role:'BAT', country:'India', age:29, rating:77, basePrice:0.50, form:3, type:'DOMESTIC', set:'emerging', emoji:'⚡' },
  { id:'p093', name:'Anmolpreet Singh',  role:'BAT', country:'India', age:25, rating:72, basePrice:0.20, form:3, type:'UNCAPPED', set:'emerging', emoji:'🌟' },
  { id:'p094', name:'Yash Thakur',       role:'BOWL',country:'India', age:25, rating:74, basePrice:0.25, form:3, type:'UNCAPPED', set:'emerging', emoji:'⚡' },
  { id:'p095', name:'Ravi Bishnoi',      role:'BOWL',country:'India', age:24, rating:78, basePrice:0.50, form:3, type:'DOMESTIC', set:'emerging', emoji:'🌀' },
  { id:'p096', name:'Harshit Rana',      role:'BOWL',country:'India', age:22, rating:76, basePrice:0.25, form:3, type:'UNCAPPED', set:'emerging', emoji:'🔥' },
  { id:'p097', name:'Aryan Juyal',       role:'WK',  country:'India', age:21, rating:68, basePrice:0.20, form:2, type:'UNCAPPED', set:'emerging', emoji:'🌱' },
  { id:'p098', name:'Kartik Tyagi',      role:'BOWL',country:'India', age:24, rating:73, basePrice:0.20, form:3, type:'UNCAPPED', set:'emerging', emoji:'⚡' },
  { id:'p099', name:'Akash Singh',       role:'BOWL',country:'India', age:22, rating:70, basePrice:0.20, form:3, type:'UNCAPPED', set:'emerging', emoji:'🌊' },
  { id:'p100', name:'Mohit Sharma',      role:'BOWL',country:'India', age:35, rating:76, basePrice:0.25, form:3, type:'DOMESTIC', set:'emerging', emoji:'🎯' },
  { id:'p101', name:'Sandeep Sharma',    role:'BOWL',country:'India', age:31, rating:74, basePrice:0.25, form:2, type:'DOMESTIC', set:'emerging', emoji:'🌿' },
  { id:'p102', name:'Mujeeb Ur Rahman',  role:'BOWL',country:'Afghanistan',age:22,rating:82,basePrice:0.50,form:4,type:'INTERNATIONAL',set:'emerging',emoji:'🌙'},
  { id:'p103', name:'Naveen-ul-Haq',     role:'BOWL',country:'Afghanistan',age:25,rating:79,basePrice:0.50,form:3,type:'INTERNATIONAL',set:'emerging',emoji:'⚡'},
  { id:'p104', name:'Azmatullah Omarzai',role:'ALL', country:'Afghanistan',age:23,rating:77,basePrice:0.50,form:3,type:'INTERNATIONAL',set:'emerging',emoji:'🌟'},
  { id:'p105', name:'Hardus Viljoen',    role:'BOWL',country:'South Africa',age:33,rating:72,basePrice:0.20,form:2,type:'INTERNATIONAL',set:'emerging',emoji:'🦁'},
  { id:'p106', name:'Karn Sharma',       role:'BOWL',country:'India', age:36, rating:70, basePrice:0.20, form:2, type:'DOMESTIC', set:'emerging', emoji:'🌀' },
  { id:'p107', name:'Vivrant Sharma',    role:'BAT', country:'India', age:21, rating:71, basePrice:0.20, form:3, type:'UNCAPPED', set:'emerging', emoji:'🌱' },
  { id:'p108', name:'Nishant Sindhu',    role:'ALL', country:'India', age:22, rating:70, basePrice:0.20, form:3, type:'UNCAPPED', set:'emerging', emoji:'⚡' },
  { id:'p109', name:'Sai Sudharsan',     role:'BAT', country:'India', age:22, rating:80, basePrice:0.50, form:4, type:'DOMESTIC', set:'emerging', emoji:'☀️' },
  { id:'p110', name:'Musheer Khan',      role:'BAT', country:'India', age:18, rating:72, basePrice:0.20, form:3, type:'UNCAPPED', set:'emerging', emoji:'🌟' },
  { id:'p111', name:'Divyansh Saxena',   role:'BAT', country:'India', age:23, rating:71, basePrice:0.20, form:2, type:'UNCAPPED', set:'emerging', emoji:'📖' },
  { id:'p112', name:'Aditya Tare',       role:'WK',  country:'India', age:34, rating:68, basePrice:0.20, form:2, type:'DOMESTIC', set:'emerging', emoji:'🧤' },
  { id:'p113', name:'Shahrukh Khan',     role:'BAT', country:'India', age:28, rating:77, basePrice:0.25, form:3, type:'DOMESTIC', set:'emerging', emoji:'🎬' },
  { id:'p114', name:'Sameer Rizvi',      role:'BAT', country:'India', age:21, rating:73, basePrice:0.20, form:3, type:'UNCAPPED', set:'emerging', emoji:'🌠' },
  { id:'p115', name:'Sumit Kumar',       role:'BOWL',country:'India', age:24, rating:69, basePrice:0.20, form:2, type:'UNCAPPED', set:'emerging', emoji:'🎯' },
  { id:'p116', name:'Swapnil Singh',     role:'ALL', country:'India', age:30, rating:71, basePrice:0.20, form:2, type:'DOMESTIC', set:'emerging', emoji:'🌀' },
  { id:'p117', name:'Atharva Taide',     role:'BAT', country:'India', age:22, rating:72, basePrice:0.20, form:3, type:'UNCAPPED', set:'emerging', emoji:'🌱' },
  { id:'p118', name:'Eshan Singh',       role:'BAT', country:'India', age:21, rating:70, basePrice:0.20, form:2, type:'UNCAPPED', set:'emerging', emoji:'⭐' },
  { id:'p119', name:'Harpreet Brar',     role:'ALL', country:'India', age:27, rating:74, basePrice:0.25, form:3, type:'DOMESTIC', set:'emerging', emoji:'🏔️' },
  { id:'p120', name:'Manav Suthar',      role:'BOWL',country:'India', age:22, rating:73, basePrice:0.20, form:3, type:'UNCAPPED', set:'emerging', emoji:'🌿' },
];

/* ── Player Utilities ────────────────────────────── */

/**
 * Get a player by id.
 */
function getPlayerById(id) {
  return PLAYER_DATABASE.find(p => p.id === id) || null;
}

/**
 * Get all players in a specific set.
 */
function getPlayersBySet(setId) {
  return PLAYER_DATABASE.filter(p => p.set === setId);
}

/**
 * Build a shuffled array of player ids grouped by auction set.
 * Returns an ordered array of player objects for the full auction.
 */
function buildAuctionPlayerList() {
  const sets = CONFIG.AUCTION_SETS
    .filter(s => s.id !== 'accelerated')  // accelerated is populated with unsolds later
    .map(s => s.id);

  const ordered = [];
  sets.forEach(setId => {
    const players = getPlayersBySet(setId).slice(); // copy
    shuffleArray(players);
    ordered.push(...players);
  });

  return ordered;
}

/**
 * Get the form label for a player.
 */
function getFormLabel(formIndex) {
  return CONFIG.FORM_LABELS[formIndex] || 'Average';
}

/**
 * Get the CSS class for a player's role.
 */
function getRoleClass(role) {
  const map = { BAT: 'bat', BOWL: 'bowl', ALL: 'all', WK: 'wk' };
  return map[role] || 'bat';
}

/**
 * Get the display name for a role.
 */
function getRoleDisplay(role) {
  return CONFIG.ROLE_DISPLAY[role] || role;
}

/**
 * Get a star rating string (⭐ x n) for display.
 */
function getRatingStars(rating) {
  if (rating >= 95) return '⭐⭐⭐⭐⭐';
  if (rating >= 88) return '⭐⭐⭐⭐';
  if (rating >= 80) return '⭐⭐⭐';
  if (rating >= 70) return '⭐⭐';
  return '⭐';
}

/* ── Render: Player Card ─────────────────────────── */
/**
 * Populate the auction player card with a player's details.
 * @param {object} player
 */
function renderPlayerCard(player) {
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  const setHTML = (id, html) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  };

  set('player-name', player.name);
  set('player-country', player.country);
  set('player-age', `Age ${player.age}`);
  set('player-rating', player.rating);
  set('player-base-price', `₹${player.basePrice} Cr`);
  set('player-form', getFormLabel(player.form));
  set('player-type', player.type);

  /* Role badge */
  setHTML('player-role',
    `<span class="role-badge role-${getRoleClass(player.role)}">${getRoleDisplay(player.role)}</span>`
  );

  /* Avatar emoji + marquee glow */
  const avatarEl = document.getElementById('player-avatar');
  if (avatarEl) {
    avatarEl.textContent = player.emoji;
    avatarEl.style.boxShadow = player.isMarquee
      ? '0 0 20px rgba(255,215,0,0.4)'
      : '';
  }

  /* Entering animation */
  const card = document.getElementById('player-card');
  if (card) {
    card.classList.remove('entering');
    void card.offsetWidth; // reflow
    card.classList.add('entering');
  }

  /* Hide result overlay */
  const overlay = document.getElementById('auction-result-overlay');
  if (overlay) {
    overlay.className = 'auction-result-overlay';
  }
}

/* ── Render: Auction Result ──────────────────────── */
/**
 * Show SOLD or UNSOLD overlay on the player card.
 */
function renderAuctionResult(type, teamName, price) {
  const overlay = document.getElementById('auction-result-overlay');
  const textEl  = document.getElementById('overlay-text');
  const teamEl  = document.getElementById('overlay-team');
  const priceEl = document.getElementById('overlay-price');
  if (!overlay) return;

  overlay.className = `auction-result-overlay show ${type}`;

  if (type === 'sold') {
    textEl.textContent  = 'SOLD!';
    teamEl.textContent  = `→ ${teamName}`;
    priceEl.textContent = `₹${price.toFixed(2)} Cr`;
  } else {
    textEl.textContent  = 'UNSOLD';
    teamEl.textContent  = 'No bids received';
    priceEl.textContent = '';
  }
}