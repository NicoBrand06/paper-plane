// Paper Plane — data.js
// ALL tunable numbers & content: physics, planes, prices, power-ups, zones, hazards, cosmetics, pets, progression.
'use strict';
const CFG = {
  PX_PER_M: 10,            // world pixels per meter shown to the player

  // ---- flight physics (units: px, seconds, radians) ----
  GRAVITY: 140,            // pull along the flight path: diving gains speed, climbing spends it
  DRAG: 0.0021,            // speed² drag; main "how far does a glide go" knob
  V_MIN: 38,               // below this the wings have no authority
  V_REF: 95,               // at/above this the plane follows the nose fully
  V_MAX: 270,
  V_FLOOR: 18,
  TURN: 6.0,               // how fast the flight path follows the nose (1/s) = LIFT feel
  SAG: 1.7,                // how fast a slow plane's path droops (rad/s)
  PITCH_UP: 0.85,          // nose angle while holding
  PITCH_GLIDE: -0.12,      // nose angle right after releasing (gentle glide)...
  PITCH_DOWN: -0.55,       // ...easing to this dive angle the longer you stay released
  DIVE_RAMP: 0.9,          // seconds of release to reach full dive
  PITCH_EASE: 5.5,         // nose responsiveness (1/s)
  STALL_SPEED: 50,         // climbing slower than this = stall
  STALL_TIME: 0.7,
  STALL_DROP: 2.6,         // how hard the nose falls during a stall
  STALL_SINK: 15,          // extra altitude lost per second while stalled (punishes holding forever)
  CEILING: 250,            // air thins above this altitude
  GROUND_FX: 0.6,          // ground effect: how much descent is cushioned near the ground (0..1)
  GROUND_FX_H: 22,         // ...below this altitude

  // ---- launch ----
  LAUNCH_X: 0, LAUNCH_ALT: 66, LAUNCH_ANGLE: 0.3,
  LAUNCH_MIN: 90, LAUNCH_MAX: 210, PERFECT: 0.9, PERFECT_BONUS: 1.1,
  METER_HZ: 0.75,          // power meter swings per second

  // ---- air currents ----
  UPDRAFT_ACCEL: 300, UPDRAFT_MAX: 120, UPDRAFT_DECAY: 2.6,
  GUST_ACCEL: 90, HEADWIND_ACCEL: 70,

  // ---- hitboxes & scoring ----
  PLANE_R: 2.2, NEAR_MISS: 9, NEAR_BONUS: 2, COIN_R: 7,
  HIT_GRACE: 1.2,          // hitboxes are this many px smaller than the sprites (fairness)

  // ---- difficulty ramp ----
  DIFF_RAMP_M: 1200,       // meters until max difficulty (zone tables & lengths are in ZONES below)
  SAFE_START: 520,         // px of obstacle-free warmup
  GAP_EASY: 200, GAP_HARD: 80,            // base space between obstacles
  GAP_RAND_EASY: 130, GAP_RAND_HARD: 70,  // + random extra space
  DRAFT_GAP_EASY: 300, DRAFT_GAP_HARD: 600, // updraft spacing
};

// ---- POWER-UPS: spawn rates, odds, durations & strengths. Tweak balance here. ----
const PU = {
  FIRST_MIN: 4, FIRST_MAX: 7,          // seconds into a run before the first power-up
  GAP_MIN: 8, GAP_MAX: 12,             // seconds between power-ups after that
  AHEAD: 380,                          // px ahead of the plane they appear (just off-screen)
  RISKY: 0.4,                          // chance a spawn sits somewhere risky (on top of an obstacle, by a kite, or up high)
  MYSTERY: 0.12,                       // chance a spawn is a "?" Mystery Box
  W_SAFE:    [72, 23, 5],              // rarity weights [common, uncommon, rare] for easy spawns
  W_RISKY:   [50, 35, 15],             // ...for risky spawns (braver flying = better loot)
  W_MYSTERY: [45, 38, 17],             // ...for what a ? box rolls into
  LEGEND_BASE: 0.08,                   // chance a run contains a legendary (never more than one)
  LEGEND_PITY: 0.012,                  // + this for every run since the last legendary pickup (saved)
  LEGEND_MAX: 0.5,                     // cap on that chance
  LEGEND_MIN_T: 6, LEGEND_MAX_T: 12,   // seconds into the run the legendary shows up
  LEGEND_AHEAD: 620,                   // px ahead: further, so its light beam is seen coming
  LEGEND_GRACE: 2,                     // invincible seconds after a legendary ends
  PICK_R: 10,                          // pickup radius (px)
  PULL_R: 26, PULL_R_LEGEND: 46,       // bubbles drift toward you inside this range (forgiving grabs)
  DUR_PER_LV: 0.10,                    // "Power-Up Duration" upgrade: +10% per level
  // effect strengths
  TAILWIND: 0.5,                       // +50% ground speed
  BOTTLE_VY: 150,                      // updraft bottle upward kick (px/s, decays like an updraft)
  MAGNET_R: 70,                        // coin magnet power-up radius
  FEATHER_GRAV: 0.5, FEATHER_LIFT: 12, // feather: gravity multiplier, extra float (px/s)
  ROCKET_THRUST: 260, ROCKET_VMAX: 1.5, ROCKET_ANGLE: 0.45,
  SLOWMO: 0.5,                         // world speed during slow-mo
  MINI_HIT: 0.45,                      // mini plane hitbox multiplier
  BELLY_VY: 120,                       // rubber belly bounce strength
  SAVE_INV: 1.0,                       // pass-through seconds after shield / wingman / belly saves you
  RAIN_RATE: 7, RAIN_FALL: 55,         // coin rain: coins per second, fall speed
  CRANE_DIST: 3, CRANE_COINS: 5, CRANE_ALT: 120, CRANE_MAGNET: 90,
  DRAGON_SPEED: 185, DRAGON_R: 14, DRAGON_MAGNET: 80, SMASH_COINS: 5,
};
// rar: 0 common, 1 uncommon, 2 rare, 3 legendary. dur in seconds (0 = instant or one-time save)
const POWERUPS = [
  {id:'tailwind', rar:0, dur:5,  name:'TAILWIND',       pop:'TAILWIND!',  desc:'+50% speed for 5s.'},
  {id:'updraft',  rar:0, dur:0,  name:'UPDRAFT BOTTLE', pop:'WHOOSH!',    desc:'Instant big boost upward.'},
  {id:'magnet',   rar:0, dur:8,  name:'COIN MAGNET',    pop:'MAGNET!',    desc:'Pulls in nearby coins for 8s.'},
  {id:'shield',   rar:0, dur:0,  name:'SHIELD BUBBLE',  pop:'SHIELD!',    desc:'Absorbs one crash or ground hit.'},
  {id:'feather',  rar:0, dur:6,  name:'FEATHER',        pop:'FEATHER!',   desc:'Half gravity for 6s. Float!'},
  {id:'double',   rar:0, dur:10, name:'DOUBLE COINS',   pop:'2X COINS!',  desc:'Coins are worth 2x for 10s.'},
  {id:'ghost',    rar:1, dur:4,  name:'GHOST PAPER',    pop:'GHOST!',     desc:'Fly through obstacles for 4s.'},
  {id:'rocket',   rar:1, dur:3,  name:'ROCKET FOLD',    pop:'ROCKET!',    desc:'3s rocket burst, then glide.'},
  {id:'slowmo',   rar:1, dur:5,  name:'SLOW-MO CLOCK',  pop:'SLOW-MO!',   desc:'World at half speed for 5s.'},
  {id:'mini',     rar:1, dur:8,  name:'MINI PLANE',     pop:'MINI!',      desc:'Tiny plane, tiny hitbox for 8s.'},
  {id:'belly',    rar:1, dur:0,  name:'RUBBER BELLY',   pop:'RUBBER!',    desc:'Next ground hit bounces you up.'},
  {id:'rain',     rar:1, dur:6,  name:'COIN RAIN',      pop:'COIN RAIN!', desc:'Clouds rain coins for 6s.'},
  {id:'wingman',  rar:2, dur:15, name:'WINGMAN',        pop:'WINGMAN!',   desc:'A buddy grabs coins & takes a hit.'},
  {id:'crane',    rar:3, dur:10, name:'GOLDEN CRANE',   pop:'GOLDEN CRANE!', desc:'Invincible autopilot. 3x distance, 5x coins.'},
  {id:'dragon',   rar:3, dur:12, name:'PAPER DRAGON',   pop:'PAPER DRAGON!', desc:'Smash everything into coins. Combo!'},
];
const PU_BY = {}; for (const u of POWERUPS) PU_BY[u.id] = u;
const RARITY = ['COMMON', 'UNCOMMON', 'RARE', 'LEGENDARY'];

// ---------- zones ----------
// The world is a run of zones, ZONE.LEN_M meters each. Night Sky → secret Upper Atmosphere (if you're flying high) → LAP 2.
const ZONE = {
  LEN_M: 400,              // meters per zone
  SAFE_M: 150,             // the first meters are hazard-light so new players learn the controls
  SECRET_ALT: 165,         // be above this altitude as you leave the Night Sky to reach the secret Upper Atmosphere
  LAP_SPEED: 0.18,         // each lap: moving hazards this much faster
  LAP_DENSITY: 0.22,       // each lap: obstacle gaps this much shorter
  HAZARD_RAMP: 0.6,        // hazard weights grow by up to this much with difficulty
};
// weights per zone: how often each thing spawns. gapMul > 1 = more space between obstacles. speed = ground-speed multiplier.
const ZONES = [
  {id:'suburbs',   name:'SUBURBS',          phase:0,    gapMul:1.0, speed:1.0,  gust:1.0, table:{thrower:7, house:30, tree:20, pigeons:16, kite:8, power:10, gust:7, coins:14}},
  {id:'coast',     name:'COASTLINE',        phase:0.55, gapMul:1.0, speed:1.0,  gust:1.1, table:{thrower:6, seagulls:22, sailboat:15, rock:9, lighthouse:6, diner:6, balloon:8, kite:6, gust:10, coins:14}},
  {id:'downtown',  name:'DOWNTOWN',         phase:1.0,  gapMul:0.95,speed:1.0,  gust:1.0, table:{thrower:6, tower:30, drone:16, heli:10, billboard:10, construction:8, pigeons:8, gust:8, coins:12}},
  {id:'mountains', name:'MOUNTAINS',        phase:2.0,  gapMul:1.0, speed:1.0,  gust:1.5, table:{thrower:4, turbine:18, geese:14, eagle:12, pine:16, balloon:8, gust:20, coins:12}},
  {id:'storm',     name:'STORM FRONT',      phase:2.45, gapMul:1.0, speed:1.05, gust:1.8, table:{thrower:3, stormcloud:20, crows:16, tower:10, turbine:8, geese:8, gust:24, coins:10}},
  {id:'night',     name:'NIGHT SKY',        phase:3.0,  gapMul:1.6, speed:1.25, gust:1.0, table:{thrower:2, balloon:12, drone:8, pigeons:8, crows:6, tower:10, gust:10, coins:20}},
  {id:'space',     name:'UPPER ATMOSPHERE', phase:3.0,  gapMul:1.3, speed:1.15, gust:0.6, secret:true, table:{satellite:34, balloon:5, gust:8, coins:24}},
  // ---- Daily Flight themes (never part of a normal run; DAILY.THEMES picks one per weekday). sky = 7 palette colours, top to bottom.
  //      arch = a big arch of coins, shower = a cloud that rains coins for DAILY.SHOWER_T seconds.
  {id:'d_coast',  name:'GOLDEN HOUR COAST', phase:1.0, daily:true, gapMul:1.25, speed:1.0, gust:1.0, sky:[5, 6, 8, 9, 10, 10, 11],
    table:{coins:15, arch:7, shower:3, seagulls:12, sailboat:9, rock:5, lighthouse:4, balloon:6, kite:5, gust:10}},
  {id:'d_neon',   name:'NEON CITY NIGHT',   phase:3.0, daily:true, gapMul:1.25, speed:1.0, gust:1.0, sky:[0, 1, 1, 2, 3, 4, 5],
    table:{coins:14, arch:7, shower:3, tower:16, drone:10, billboard:8, heli:5, pigeons:6, gust:8}},
  {id:'d_aurora', name:'AURORA MOUNTAINS',  phase:3.0, daily:true, gapMul:1.25, speed:1.0, gust:1.2, sky:[0, 23, 23, 15, 1, 2, 3],
    table:{coins:14, arch:7, shower:3, pine:14, turbine:6, geese:10, eagle:6, balloon:6, gust:14}},
  {id:'d_clouds', name:'CLOUD KINGDOM',     phase:0.0, daily:true, gapMul:1.25, speed:1.0, gust:1.0, sky:[20, 20, 21, 21, 19, 11, 11],
    table:{coins:16, arch:8, shower:3, balloon:12, geese:10, pigeons:10, eagle:5, gust:14}},
  {id:'d_storm',  name:'STORM CHASE',       phase:2.0, daily:true, gapMul:1.25, speed:1.0, gust:1.4, sky:[2, 3, 3, 15, 23, 16, 14],
    table:{coins:14, arch:6, shower:4, stormcloud:12, crows:10, turbine:6, tower:6, geese:6, gust:22}},
];
const NORMAL_ZONES = 7;    // ZONES[0..6] are the normal run; the rest are Daily Flight themes
// hazard-light warmup table (first ZONE.SAFE_M meters)
const SAFE_TABLE = {house:20, tree:22, pigeons:14, kite:6, gust:10, coins:28};
// ---- hazard tuning ----
const HAZ = {
  THROW_RANGE: 190,        // ground throwers start winding up when you're this close (px ahead)
  THROW_WARN: 0.75,        // seconds of "!" before they throw (owl pet makes this longer)
  THROW_T: 0.95,           // flight time of a thrown water balloon (s) — they aim where you'll be
  THROW_CD: 2.4,           // seconds between throws
  THROW_ERR: 26,           // aim error (px) at difficulty 0 -> shrinks to 8 at max difficulty
  SHOT_G: 130,             // gravity on thrown things
  BIRD_HOME: 26,           // px/s birds steer toward your altitude at full difficulty (they get smarter with distance)
  BIRD_HOME_FROM: 0.45,    // difficulty level (0..1) where homing starts
  GOLDEN_PIGEON: 0.04,     // chance a pigeon flock hides the Golden Pigeon
  GOLDEN_COINS: 100,
  PIGEON_V: 12,  GULL_V: 30, GOOSE_V: 45, CROW_V: 30, HELI_V: 18, SAT_V: 10,   // px/s (x lap speed)
  GULL_TRIGGER: 150,       // seagull starts its dive warning when this far ahead of you
  GULL_WARN: 0.6,          // seconds of "!" before a seagull dives
  CROW_CHASE: 3,           // seconds a crow chases before giving up
  DRONE_PERIOD: 1.6,       // seconds between drone zips
  STORM_PERIOD: 3.2,       // seconds between lightning strikes
  STORM_WARN: 1.0,         // flicker this long before a strike
  COIN_CLOUD_T: 5,         // seconds above the top of the sky to reveal the hidden coin cloud
  COMBO_WINDOW: 3, COMBO_MAX: 5,   // near-miss combo: seconds between near-misses, max multiplier
};

// =====================================================================================
//  ECONOMY — every price, reward and XP curve. Rebalance here.
// =====================================================================================
const ECON = {
  // ---- stars (rare currency) ----
  STAR_MISSION: 1,          // per completed mission (plus its coins)
  STAR_SIGHTING: 2,         // first time each sighting / easter egg is discovered
  STAR_LEGENDARY: 1,        // each legendary power-up picked up
  // ---- per-plane upgrades ----
  STAT_MAX: 10,             // levels per stat upgrade
  STAT_GROWTH: 1.32,        // each stat level costs this much more than the last (x plane.upBase)
  AB_MAX: 5,                // levels per ability upgrade
  AB_GROWTH: 1.65,          // (x plane.abBase)
  // ---- player level: XP per run = meters + 2/coin + 5/close call + 25 ----
  XP_PER_M: 1, XP_PER_COIN: 2, XP_PER_NEAR: 5, XP_PER_RUN: 25,
  LEVEL_XP: L => 220 + 80 * L,                 // XP to go from level L to L+1 (fast early, slower later)
  LEVEL_COINS: L => 20 + 5 * L,                // coins every level-up
  LEVEL_STARS_EVERY: 5, LEVEL_STARS: 2,        // +2 stars every 5 levels...
  LEVEL_BIG_EVERY: 10, LEVEL_BIG_STARS: 5,     // ...and +5 stars + an item (LEVEL_ITEMS) every 10
  // ---- plane mastery: meters flown with that plane ----
  MASTERY_MAX: 20,
  MASTERY_XP: L => 200 + 100 * L,              // meters from mastery L to L+1 (~23km to master a plane)
  MASTERY_STARS: L => L % 5 === 0 ? 3 : 1,     // stars per mastery level
  MASTERY_PAINT_AT: 10,                         // exclusive paint for that plane
  MASTERY_MAX_STARS: 10,                        // bonus at level 20 (+ gold MASTERED badge)
  // ---- pets ----
  PET_MAX: 10,
  PET_XP: L => 300 + 200 * L,                  // meters flown with the pet from level L to L+1
  SLOT2: {coins:10000, stars:60},              // second pet slot
};
// stat upgrades (10 levels each, per plane). Effects are per level.
const STATS = [
  {id:'launch', name:'LAUNCH POWER', desc:'+4% throw speed per level'},
  {id:'lift',   name:'LIFT',         desc:'-3% drag, sharper climbs'},
  {id:'speed',  name:'TOP SPEED',    desc:'+3% top speed per level'},
  {id:'stall',  name:'STALL RESIST', desc:'Climb slower before stalling'},
  {id:'dur',    name:'DURABILITY',   desc:'Smaller hitbox. LV10: survive 1 extra hit'},
];
const STAT_FX = {launch:0.04, liftDrag:0.03, liftTurn:0.04, speed:0.03, stallSpeed:0.035, stallTime:0.05, durHit:0.025};
const statCost = (planeId, lv) => Math.round(PLANES[planeId].upBase * Math.pow(ECON.STAT_GROWTH, lv));
const abCost = (planeId, lv) => Math.round(PLANES[planeId].abBase * Math.pow(ECON.AB_GROWTH, lv));

// =====================================================================================
//  PLANES — flight stats are multipliers on CFG physics. cost = coins, stars = stars.
//  hp: hits it can take. bars: [speed, glide, agility] shown in the hangar (1-5).
// =====================================================================================
const PLANES = {
  dart:    {name:'CLASSIC DART',  cost:0,     stars:0,   upBase:10, abBase:30,  ab:'flip',    desc:'Balanced. Does it all.',               drag:1.00, grav:1.00, turn:1.00, pitch:1.00, stall:1.00, launch:1.00, vmax:1.00, wobble:0, hp:1, bars:[3,3,3]},
  glider:  {name:'GLIDER',        cost:200,   stars:0,   upBase:12, abBase:35,  ab:'thermal', desc:'Floaty & slow. Long glides.',          drag:0.68, grav:0.95, turn:0.85, pitch:0.80, stall:0.78, launch:0.86, vmax:0.78, wobble:0, hp:1, bars:[2,5,2]},
  jet:     {name:'JET',           cost:500,   stars:0,   upBase:14, abBase:40,  ab:'burner',  desc:'Fast & heavy. Big throws.',            drag:0.78, grav:1.20, turn:0.95, pitch:1.05, stall:1.10, launch:1.28, vmax:1.25, wobble:0, hp:1, bars:[5,2,3]},
  stunt:   {name:'STUNT PLANE',   cost:1000,  stars:0,   upBase:16, abBase:45,  ab:'roll',    desc:'Agile & unstable. Roll for coins.',    drag:1.06, grav:1.00, turn:1.45, pitch:1.65, stall:1.08, launch:1.05, vmax:1.05, wobble:1, hp:1, bars:[3,2,5]},
  fighter: {name:'PAPER FIGHTER', cost:1800,  stars:0,   upBase:20, abBase:55,  ab:'guns',    desc:'Shoots pellets. Birds beware.',        drag:0.90, grav:1.05, turn:1.15, pitch:1.20, stall:1.00, launch:1.10, vmax:1.10, wobble:0, hp:1, bars:[4,3,4]},
  cargo:   {name:'CARGO BOMBER',  cost:3000,  stars:10,  upBase:24, abBase:60,  ab:'bombs',   desc:'Slow & tanky: takes 2 hits.',          drag:0.95, grav:1.25, turn:0.80, pitch:0.85, stall:1.05, launch:1.15, vmax:0.95, wobble:0, hp:2, bars:[2,2,2]},
  origami: {name:'ORIGAMI CRANE', cost:4500,  stars:20,  upBase:28, abBase:70,  ab:'flap',    desc:'Light & graceful. Flaps mid-air.',     drag:0.80, grav:0.90, turn:1.10, pitch:1.10, stall:0.85, launch:0.95, vmax:0.90, wobble:0, hp:1, bars:[2,4,4]},
  stealth: {name:'STEALTH WING',  cost:6500,  stars:30,  upBase:32, abBase:80,  ab:'cloak',   desc:'Sleek. Hunters lose track of you.',    drag:0.75, grav:1.00, turn:1.10, pitch:1.10, stall:0.95, launch:1.15, vmax:1.15, wobble:0, hp:1, bars:[4,4,3]},
  storm:   {name:'STORM CHASER',  cost:9000,  stars:45,  upBase:38, abBase:90,  ab:'pulse',   desc:'Shrugs off wind. Zaps projectiles.',   drag:0.85, grav:1.05, turn:1.05, pitch:1.05, stall:1.00, launch:1.12, vmax:1.12, wobble:0, hp:1, gustRes:0.5, bars:[4,3,3]},
  rocket:  {name:'ROCKET',        cost:12500, stars:65,  upBase:45, abBase:100, ab:'hyper',   desc:'Very fast. Glides like a brick.',      drag:1.15, grav:1.15, turn:0.95, pitch:1.00, stall:1.20, launch:1.45, vmax:1.40, wobble:0, hp:1, bars:[5,1,3]},
  golden:  {name:'GOLDEN PLANE',  cost:30000, stars:120, upBase:60, abBase:130, ab:'midas',   desc:'The best there is. +25% coins.',       drag:0.70, grav:0.95, turn:1.15, pitch:1.15, stall:0.85, launch:1.20, vmax:1.20, wobble:0, hp:1, coinMul:1.25, bars:[5,5,4]},
  solar:   {name:'SOLAR WING',    cost:0,     stars:0,   upBase:30, abBase:70,  ab:'flare',   desc:'Tapped out of the sun.', secret:true,  drag:0.80, grav:0.95, turn:1.10, pitch:1.10, stall:0.90, launch:1.15, vmax:1.12, wobble:0, hp:1, bars:[4,4,4]},
};
const PLANE_ORDER = Object.keys(PLANES);
// account-wide workshop upgrades (bought once, help every plane)
const UPGRADES = [
  {id:'magnet', name:'COIN MAGNET',       desc:'Pulls in nearby coins (all planes)',     costs:[40,90,180,320,520]},
  {id:'pudur',  name:'POWER-UP DURATION', desc:'Power-ups last +10% per level',         costs:[50,110,210,360,580]},
];

// =====================================================================================
//  ABILITIES — one per plane. Charges refill one at a time every `regen` s (0 = never).
//  gap: min seconds between uses. ups: the ability upgrades (5 levels each):
//  {stat:'regen'|'gap'|'dur'|'pow', k:+-fraction per level} or {stat:'charges', add:per level} or a unique (u1/u2, read in entities.js).
// =====================================================================================
const ABILITIES = {
  flip:    {name:'QUICK FLIP',     desc:'Dodge roll: a moment of invincibility.',      charges:1,  regen:9,  gap:0.3, dur:0.35, pow:55,
            ups:[{id:'cd', stat:'regen', k:-0.08, name:'COOLDOWN', desc:'-8% cooldown'}, {id:'pow', stat:'dur', k:0.12, name:'LONGER FLIP', desc:'+12% invincibility'}, {id:'u1', name:'SLIPSTREAM', desc:'Each flip adds speed'}]},
  thermal: {name:'THERMAL RIDE',   desc:'Hover in place for 3s.',                      charges:1,  regen:13, gap:0.3, dur:3,    pow:0,
            ups:[{id:'cd', stat:'regen', k:-0.08, name:'COOLDOWN', desc:'-8% cooldown'}, {id:'pow', stat:'dur', k:0.12, name:'LONGER RIDE', desc:'+12% hover time'}, {id:'u1', name:'COIN CATCHER', desc:'Pull coins in while hovering'}]},
  burner:  {name:'AFTERBURNER',    desc:'A big forward boost.',                        charges:1,  regen:10, gap:0.3, dur:1.2,  pow:240,
            ups:[{id:'cd', stat:'regen', k:-0.08, name:'COOLDOWN', desc:'-8% cooldown'}, {id:'pow', stat:'dur', k:0.15, name:'LONGER BURN', desc:'+15% burn time'}, {id:'u1', name:'RAMJET', desc:'Smash birds while burning'}]},
  guns:    {name:'PELLET GUNS',    desc:'Tap to shoot. Knocks out birds, pops shots.', charges:24, regen:0,  gap:0.42, dur:0,   pow:0,
            ups:[{id:'cd', stat:'gap', k:-0.1, name:'FIRE RATE', desc:'Shoot faster'}, {id:'pow', stat:'charges', add:6, name:'AMMO', desc:'+6 pellets per run'}, {id:'u1', name:'SPREAD SHOT', desc:'3 pellets (5 at LV4)'}, {id:'u2', name:'PIERCING', desc:'Pellets go through +1 target'}]},
  roll:    {name:'BARREL ROLL',    desc:'Quick roll. Chain them for coin combos.',     charges:1,  regen:1.5, gap:0.2, dur:0.28, pow:2,
            ups:[{id:'cd', stat:'regen', k:-0.07, name:'COOLDOWN', desc:'-7% cooldown'}, {id:'pow', stat:'dur', k:0.1, name:'SAFE ROLL', desc:'+10% invincibility'}, {id:'u1', name:'CHAIN BONUS', desc:'+1 coin per chain step'}]},
  bombs:   {name:'INK BOMBS',      desc:'Drop on ground throwers to take them out.',   charges:5,  regen:25, gap:0.5, dur:0,    pow:16,
            ups:[{id:'cd', stat:'regen', k:-0.1, name:'RELOAD', desc:'Bombs refill faster'}, {id:'pow', stat:'charges', add:1, name:'BOMB BAY', desc:'+1 bomb'}, {id:'u1', name:'BIG BLAST', desc:'Bigger ink splash'}]},
  flap:    {name:'FLAP',           desc:'A mid-air jump. Several per run.',            charges:3,  regen:20, gap:0.35, dur:0,   pow:105,
            ups:[{id:'cd', stat:'regen', k:-0.1, name:'RECHARGE', desc:'Flaps refill faster'}, {id:'pow', stat:'pow', k:0.08, name:'STRONG WINGS', desc:'+8% flap power'}, {id:'u1', name:'EXTRA FLAPS', desc:'+1 flap charge', charges:1}]},
  cloak:   {name:'CLOAK',          desc:'Homing enemies lose track of you for 4s.',    charges:1,  regen:16, gap:0.3, dur:4,    pow:0,
            ups:[{id:'cd', stat:'regen', k:-0.08, name:'COOLDOWN', desc:'-8% cooldown'}, {id:'pow', stat:'dur', k:0.1, name:'LONGER CLOAK', desc:'+10% cloak time'}, {id:'u1', name:'SHADOW STEP', desc:'Slip through birds when cloaking'}]},
  pulse:   {name:'STATIC PULSE',   desc:'Clears all projectiles near you.',            charges:1,  regen:10, gap:0.3, dur:0,    pow:75,
            ups:[{id:'cd', stat:'regen', k:-0.08, name:'COOLDOWN', desc:'-8% cooldown'}, {id:'pow', stat:'pow', k:0.12, name:'WIDE PULSE', desc:'+12% radius'}, {id:'u1', name:'OVERCHARGE', desc:'Pulse also zaps birds & drones'}]},
  hyper:   {name:'HYPERDRIVE',     desc:'A long burst that ignores wind.',             charges:1,  regen:18, gap:0.3, dur:2.5,  pow:300,
            ups:[{id:'cd', stat:'regen', k:-0.08, name:'COOLDOWN', desc:'-8% cooldown'}, {id:'pow', stat:'dur', k:0.12, name:'MORE FUEL', desc:'+12% burst time'}, {id:'u1', name:'SONIC BOOM', desc:'Blast birds away on ignition'}]},
  midas:   {name:'MIDAS TOUCH',    desc:'Near-missed obstacles turn into coins.',      charges:1,  regen:22, gap:0.3, dur:4,    pow:3,
            ups:[{id:'cd', stat:'regen', k:-0.08, name:'COOLDOWN', desc:'-8% cooldown'}, {id:'pow', stat:'dur', k:0.12, name:'LONGER TOUCH', desc:'+12% duration'}, {id:'u1', name:'GOLD RUSH', desc:'+1 coin per golden obstacle'}]},
  comet:   {name:'COMET DASH',     desc:'A long boost that pulls in every coin nearby.', charges:2, regen:12, gap:0.4, dur:2.6, pow:250, mag:85, ups:[]},   // Daily Flight only (mag = coin pull radius, px)
  flare:   {name:'SOLAR FLARE',    desc:'Blaze through anything for a moment.',        charges:1,  regen:18, gap:0.3, dur:1.6,  pow:0,
            ups:[{id:'cd', stat:'regen', k:-0.08, name:'COOLDOWN', desc:'-8% cooldown'}, {id:'pow', stat:'dur', k:0.1, name:'LONGER FLARE', desc:'+10% duration'}, {id:'u1', name:'SUN MAGNET', desc:'Pull coins during the flare'}]},
};
// effective ability numbers for a plane's ability levels {cd, pow, u1, u2}
function abilityParams(abId, lv){
  const A = ABILITIES[abId], P = {id:abId, charges:A.charges, regen:A.regen, gap:A.gap, dur:A.dur, pow:A.pow, u1:0, u2:0};
  lv = lv || {};
  for (const u of A.ups){
    const l = lv[u.id] || 0; if (!l) continue;
    if (u.id === 'u1' || u.id === 'u2'){ P[u.id] = l; if (u.charges) P.charges += u.charges * l; continue; }
    if (u.stat === 'charges') P.charges += u.add * l; else P[u.stat] *= 1 + u.k * l;
  }
  return P;
}

// =====================================================================================
//  COSMETICS — price in coins (c) or stars (s); `unlock` = earned only (badge / level / sighting / mastery).
//  anim = animated (Stars). Art lives in gfx.js.
// =====================================================================================
const PAINTS = [
  {id:'paper',     name:'PLAIN PAPER',    c:0},
  {id:'notebook',  name:'NOTEBOOK',       c:150},
  {id:'newspaper', name:'NEWSPAPER',      c:200},
  {id:'graph',     name:'GRAPH PAPER',    c:250},
  {id:'sticky',    name:'STICKY NOTE',    c:300},
  {id:'kraft',     name:'KRAFT BROWN',    c:350},
  {id:'mint',      name:'MINT',           c:400},
  {id:'candy',     name:'CANDY STRIPE',   c:500},
  {id:'checker',   name:'CHECKERS',       c:650},
  {id:'camo',      name:'CAMO',           c:800},
  {id:'blueprint', name:'BLUEPRINT',      c:950},
  {id:'zebra',     name:'ZEBRA',          c:1100},
  {id:'comic',     name:'COMIC BOOK',     c:1300},
  {id:'sunset',    name:'SUNSET',         c:1600},
  {id:'neon',      name:'NEON',           s:15},
  {id:'lava',      name:'LAVA',           s:30, anim:true},
  {id:'holo',      name:'HOLOGRAPHIC',    s:35, anim:true},
  {id:'galaxy',    name:'GALAXY',         s:40, anim:true},
  {id:'rainbow',   name:'RAINBOW',        s:50, anim:true},
  {id:'ice',       name:'ICE',            unlock:{level:20}},
  {id:'goldfoil',  name:'GOLD FOIL',      unlock:{badge:'k1000'}, anim:true},
  {id:'ufo',       name:'ABDUCTED',       unlock:{sight:'ufo'}},
];
const TRAILS = [
  {id:'paper',    name:'PAPER STREAK',  c:0},
  {id:'sparkle',  name:'SPARKLE',       c:300},
  {id:'smoke',    name:'SMOKE PUFFS',   c:400},
  {id:'bubbles',  name:'BUBBLES',       c:500},
  {id:'leaves',   name:'LEAVES',        c:600},
  {id:'ink',      name:'INK DRIPS',     c:700},
  {id:'confetti', name:'CONFETTI',      c:800},
  {id:'snow',     name:'SNOWFALL',      c:900},
  {id:'notes',    name:'MUSIC NOTES',   c:1000},
  {id:'hearts',   name:'PIXEL HEARTS',  c:1200},
  {id:'rings',    name:'SMOKE RINGS',   c:1500},
  {id:'fire',     name:'FIRE',          s:20, anim:true},
  {id:'rainbow',  name:'RAINBOW',       s:30, anim:true},
  {id:'lightning',name:'LIGHTNING',     s:35, anim:true},
  {id:'glitch',   name:'GLITCH',        s:40, anim:true},
  {id:'stars',    name:'STARDUST',      unlock:{level:10}},
  {id:'feathers', name:'FEATHERS',      unlock:{badge:'shoot100'}},
];
const DECALS = [
  {id:'none',    name:'NO DECAL',      c:0},
  {id:'smiley',  name:'SMILEY',        c:250},
  {id:'stripes', name:'RACING STRIPES',c:300},
  {id:'star',    name:'STAR',          c:350},
  {id:'seven',   name:'NUMBER 7',      c:400},
  {id:'paw',     name:'PAW PRINT',     c:450},
  {id:'heart',   name:'HEART',         c:500},
  {id:'flames',  name:'FLAMES',        c:650},
  {id:'bolt',    name:'LIGHTNING BOLT',c:750},
  {id:'eye',     name:'ALL-SEEING EYE',s:10},
  {id:'crown',   name:'CROWN',         s:25},
  {id:'p',       name:'THE BIG P',     unlock:{sight:'bigp'}},
];
const CRASHES = [
  {id:'crumple', name:'CRUMPLE',         c:0},
  {id:'confetti',name:'CONFETTI BURST',  c:800},
  {id:'pixel',   name:'PIXEL EXPLOSION', s:15},
  {id:'unfold',  name:'ORIGAMI UNFOLD',  s:25},
];
const COSMETICS = {paint:PAINTS, trail:TRAILS, decal:DECALS, crash:CRASHES};
// every 10 player levels: one of these (in order); after the list runs out, just stars
const LEVEL_ITEMS = [['trail', 'stars'], ['paint', 'ice'], ['decal', 'crown'], ['crash', 'pixel'], ['paint', 'neon']];

// =====================================================================================
//  PETS — follow you and give a buff that grows with pet level (1-10). k(lv) = strength.
// =====================================================================================
const PETS = {
  hummingbird:{name:'HUMMINGBIRD',      s:12,  c:800,   desc:'Grabs nearby coins.',                      k:lv => 22 + 3 * lv},           // grab radius (px)
  butterfly:  {name:'BUTTERFLY',        s:15,  c:1200,  desc:'+10% lift (up to +19%).',                  k:lv => 0.09 + 0.01 * lv},       // lift bonus
  owl:        {name:'OWL',              s:20,  c:1500,  desc:'Warns you about attacks earlier.',         k:lv => 0.35 + 0.05 * lv},       // +% telegraph time
  firefly:    {name:'FIREFLY',          s:25,  c:2000,  desc:'Lights up night zones. +15% coins.',       k:lv => 0.14 + 0.01 * lv},       // coin bonus
  fox:        {name:'PAPER FOX SPIRIT', s:35,  c:2500,  desc:'+1 near-miss combo multiplier.',           k:lv => lv >= 8 ? 2 : 1},        // extra combo cap (+ longer window)
  puppy:      {name:'CLOUD PUPPY',      s:40,  c:3000,  desc:'Absorbs one hit per run.',                 k:lv => lv >= 10 ? 2 : 1},       // hits absorbed
  drone:      {name:'DRONE BUDDY',      s:55,  c:4000,  desc:'Shoots a bird every 15s.',                 k:lv => 15.5 - 0.5 * lv},        // seconds between shots
  dragon:     {name:'BABY DRAGON',      s:120, c:20000, desc:'Breathes fire on an obstacle every 20s.',  k:lv => 20.8 - 0.8 * lv, legendary:true},
};
const PET_ORDER = Object.keys(PETS);

// =====================================================================================
//  EASTER EGGS & SIGHTINGS — odds per run. "RARE SIGHTING!" only shows the first time.
// =====================================================================================
const EGG = {
  BIGP: 1 / 25,          // the giant hillside "P" in the Suburbs
  UFO: 1 / 30,           // UFO abducting a cow (Suburbs / Mountains background)
  WHALE: 1 / 15,         // whale breaching (Coastline)
  NESSIE: 1 / 60,        // lake monster (Mountains lake)
  NOTE: 1 / 20,          // "who threw this?" plane flying the wrong way
  WINDOW_GHOST: 0.14,    // chance an old house's attic has a ghost (night only)
  WINDOW_PILOT: 0.03,    // chance a waving neighbour throws their own plane
  RAIN: 0.15, FOG: 0.2,  // weather chance per run
};
const SIGHTINGS = [
  {id:'bigp',        name:'THE BIG P',        desc:'A giant hillside letter in the Suburbs.'},
  {id:'golden',      name:'GOLDEN PIGEON',    desc:'A shiny pigeon. Fly through it: +100 coins.'},
  {id:'ufo',         name:'UFO',              desc:'Something is borrowing a cow.'},
  {id:'whale',       name:'WHALE',            desc:'A whale breaching off the Coastline.'},
  {id:'note',        name:'WHO THREW THIS?',  desc:'Another paper plane, flying the wrong way.'},
  {id:'nessie',      name:'LAKE MONSTER',     desc:'Something in the mountain lake...'},
  {id:'ghost',       name:'ATTIC GHOST',      desc:'An old house. At night. Look up.'},
  {id:'windowpilot', name:'WINDOW PILOT',     desc:'Someone threw their own plane at you!'},
  {id:'fireworks',   name:'FIREWORKS',        desc:'Downtown on July 4th or New Year\'s Eve.'},
  {id:'season',      name:'HOLIDAY SKIES',    desc:'Play in October or December.'},
  {id:'coincloud',   name:'COIN CLOUD',       desc:'Stay above the top of the sky for 5s.'},
  {id:'space',       name:'UPPER ATMOSPHERE', desc:'Leave the Night Sky flying high.'},
  {id:'thousand',    name:'ONE THOUSAND',     desc:'Fly 1000m in one run.'},
  {id:'retro',       name:'RETRO HANDHELD',   desc:'A famous code on the title screen.'},
  {id:'solar',       name:'SUN TAPPER',       desc:'The sun on the title screen likes taps.'},
];

// =====================================================================================
//  MISSIONS (3 active; harder ones replace finished ones) & ACHIEVEMENTS
// =====================================================================================
const MISSION_T = {
  dist:  {f:k => Math.min(2400, 150 + 100 * k),        txt:n => `Fly ${n}m in one run`},
  coins: {f:k => 30 + 20 * k,                          txt:n => `Collect ${n} coins in one run`},
  near:  {f:k => 3 + k,                                txt:n => `Get ${n} close calls in one run`},
  combo: {f:k => Math.min(6, 2 + (k >> 1)),            txt:n => `Hit a ×${n} close-call combo`},
  pu:    {f:k => 2 + (k >> 1),                         txt:n => `Grab ${n} power-ups in one run`},
  zone:  {f:k => Math.min(5, 1 + (k >> 1)),            txt:n => `Reach the ${ZONES[n].name}`},
  ability:{f:k => 3 + k,                               txt:n => `Use your ability ${n} times in one run`},
  kills: {f:k => 2 + (k >> 1),                         txt:n => `Take out ${n} hazards in one run`},
};
const MISSION_REWARD = k => Math.min(120, 20 + 12 * k);     // coins (capped; plus ECON.STAR_MISSION stars)
// c = progress context built in shop.js. stars = reward.
const BADGES = [
  {id:'first',    ic:'feather',  stars:2,  name:'FIRST FLIGHT',   desc:'Throw your first plane.',            test:c => c.runs >= 1},
  {id:'m250',     ic:'tailwind', stars:2,  name:'GOING PLACES',   desc:'Fly 250m in one run.',               test:c => c.best >= 250},
  {id:'coast',    ic:'updraft',  stars:2,  name:'SEA BREEZE',     desc:'Reach the Coastline.',               test:c => c.zones.coast},
  {id:'down',     ic:'rocket',   stars:3,  name:'CITY LIGHTS',    desc:'Reach Downtown.',                    test:c => c.zones.downtown},
  {id:'storm',    ic:'shield',   stars:4,  name:'STORM CHASER',   desc:'Reach the Storm Front.',             test:c => c.zones.storm},
  {id:'night',    ic:'slowmo',   stars:5,  name:'NIGHT OWL',      desc:'Reach the Night Sky.',               test:c => c.zones.night},
  {id:'combo5',   ic:'double',   stars:3,  name:'DAREDEVIL',      desc:'Hit a ×5 close-call combo.',         test:c => c.combo >= 5},
  {id:'pu5',      ic:'magnet',   stars:3,  name:'COLLECTOR',      desc:'Grab 5 power-ups in one run.',       test:c => c.pus >= 5},
  {id:'codex',    ic:'mini',     stars:4,  name:'SCHOLAR',        desc:'Discover 10 power-ups.',             test:c => c.codex >= 10},
  {id:'legend',   ic:'crane',    stars:4,  name:'LEGENDARY',      desc:'Catch a legendary power-up.',        test:c => c.legend},
  {id:'miss10',   ic:'wingman',  stars:4,  name:'TASKMASTER',     desc:'Complete 10 missions.',              test:c => c.missions >= 10},
  {id:'miss50',   ic:'wingman',  stars:10, name:'WORKAHOLIC',     desc:'Complete 50 missions.',              test:c => c.missions >= 50},
  {id:'sight5',   ic:'ghost',    stars:4,  name:'BIRDWATCHER',    desc:'Log 5 rare sightings.',              test:c => c.sights >= 5},
  {id:'planes3',  ic:'tailwind', stars:3,  name:'HANGAR RAT',     desc:'Own 3 planes.',                      test:c => c.planes >= 3},
  {id:'planes8',  ic:'rocket',   stars:8,  name:'SQUADRON',       desc:'Own 8 planes.',                      test:c => c.planes >= 8},
  {id:'maxplane', ic:'shield',   stars:8,  name:'FULLY LOADED',   desc:'Max out every stat on any plane.',   test:c => c.maxedPlane},
  {id:'mastered', ic:'crane',    stars:10, name:'MASTER PILOT',   desc:'Reach mastery 20 with any plane.',   test:c => c.mastered >= 1},
  {id:'shoot100', ic:'rocket',   stars:6,  name:'SHARPSHOOTER',   desc:'Shoot 100 birds with the Fighter.',  test:c => c.shot >= 100},
  {id:'bomb25',   ic:'rain',     stars:6,  name:'INK SPLATTER',   desc:'Bomb 25 ground throwers.',           test:c => c.bombed >= 25},
  {id:'chain8',   ic:'double',   stars:5,  name:'ROLL MODEL',     desc:'Chain 8 barrel rolls.',              test:c => c.chain >= 8},
  {id:'pets1',    ic:'feather',  stars:3,  name:'BEST FRIEND',    desc:'Adopt a pet.',                       test:c => c.pets >= 1},
  {id:'pets5',    ic:'wingman',  stars:10, name:'ZOOKEEPER',      desc:'Own 5 pets.',                        test:c => c.pets >= 5},
  {id:'cos20',    ic:'rain',     stars:6,  name:'FASHION PILOT',  desc:'Own 20 cosmetics.',                  test:c => c.cos >= 20},
  {id:'lvl25',    ic:'magnet',   stars:6,  name:'VETERAN',        desc:'Reach player level 25.',             test:c => c.level >= 25},
  {id:'lvl50',    ic:'dragon',   stars:12, name:'LEGEND',         desc:'Reach player level 50.',             test:c => c.level >= 50},
  {id:'daily1',   ic:'tailwind', stars:3,  name:'DAY TRIPPER',    desc:'Fly your first Daily Flight.',       test:c => c.dailies >= 1},
  {id:'streak7',  ic:'rocket',   stars:8,  name:'ON FIRE',        desc:'Reach a 7-day Daily streak.',        test:c => c.streak >= 7},
  {id:'streak30', ic:'crane',    stars:20, name:'COMET CHASER',   desc:'Reach a 30-day Daily streak.',       test:c => c.streak >= 30},
  {id:'golden',   ic:'rain',     stars:5,  name:'MIDAS',          desc:'Catch the Golden Pigeon.',           test:c => c.sightings.golden, secret:true},
  {id:'k1000',    ic:'dragon',   stars:6,  name:'ONE THOUSAND',   desc:'Fly 1000m in one run.',              test:c => c.best >= 1000, secret:true},
  {id:'space',    ic:'belly',    stars:8,  name:'ABOVE IT ALL',   desc:'Reach the Upper Atmosphere.',        test:c => c.zones.space, secret:true},
  {id:'goldplane',ic:'crane',    stars:15, name:'GOLD STANDARD',  desc:'Own the Golden Plane.',              test:c => c.owned.golden, secret:true},
  {id:'secret',   ic:'updraft',  stars:5,  name:'SUN WORSHIPPER', desc:'Find the secret plane.',             test:c => c.owned.solar, secret:true},
];

// =====================================================================================
//  DAILY FLIGHT — once a day, everyone gets the same seeded course and flies the Comet.
//  Days reset at local midnight. Only the first flight of the day pays out; replays are for fun (and the daily best).
// =====================================================================================
const DAILY = {
  THEMES: ['d_clouds', 'd_coast', 'd_neon', 'd_aurora', 'd_storm', 'd_neon', 'd_coast'],   // by weekday, Sunday first (ids from ZONES)
  LAP_M: 1600,             // every this many meters the course speeds up and tightens (like a normal-run lap)
  LEGEND: 0.15,            // chance the day's course has a legendary power-up (same for everyone that day)
  SHOWER_T: 4,             // seconds of coin rain from a shower cloud
  ARCH_N: 13, ARCH_R: 36,  // coins per arch, arch radius (px)
  // payout = (BASE + meters x PER_M + coins collected x COIN_MUL) x MUL x (1 + streak bonus), rounded, capped at CAP
  BASE: 10, PER_M: 0.02, COIN_MUL: 1, MUL: 1.25, CAP: 600,
  STREAK_STEP: 0.10,       // +10% per day of streak...
  STREAK_CAP: 7,           // ...counting at most 7 days (+70%)
  // the Comet: free, fixed stats, can't be upgraded, never in the Hangar
  PLANE: {name:'COMET', ab:'comet', desc:'Daily Flight only.', drag:0.75, grav:0.8, turn:1.25, pitch:1.2, stall:0.7, launch:1.25, vmax:1.15, wobble:0, hp:2, magnet:24, upBase:0, abBase:0},   // hp 2 = survives one hit; magnet = always-on coin pull (px)
};
const dailyPayout = (m, coins, streak) => Math.min(DAILY.CAP, Math.round((DAILY.BASE + m * DAILY.PER_M + coins * DAILY.COIN_MUL) * DAILY.MUL * (1 + DAILY.STREAK_STEP * Math.min(streak, DAILY.STREAK_CAP))));
