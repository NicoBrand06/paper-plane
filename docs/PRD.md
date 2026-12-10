# Paper Plane: Product Requirements

Status: describes what is built as of 2026-12-08. Tuning values live in `js/data.js`; if this doc and that file disagree, the file wins.

## 1. Summary
Paper Plane is a one-button endless flyer for the browser. The player times a throw, then holds to climb and releases to dive, keeping a paper plane in the air as long as possible. A long progression system (12 planes, upgrades, abilities, cosmetics, pets, levels) gives every one-minute run a purpose.

## 2. Goals and non-goals
**Goals**
- A run is learnable in one try and lasts about a minute.
- Playable one-handed on a phone, with the sound off.
- Every run makes visible progress toward something.
- Full completion takes 30+ hours of play.
- Runs from `index.html` or GitHub Pages with no build step.

**Non-goals**
- Real-money purchases, ads or energy timers.
- Accounts or cloud saves (may come with the arcade hub; see roadmap).
- Multiplayer.

## 3. Target user
College students playing in short gaps between or during classes, on phones and laptops.

## 4. Core loop
1. **Throw:** a timing meter swings; tap at the top for a PERFECT throw and more launch speed.
2. **Fly:** hold to climb, release to dive. Climbing costs speed; stalling drops the plane. Collect coins, grab power-ups, skim past obstacles for close-call combos.
3. **Crash:** see distance, coins, Stars, XP and mission progress.
4. **Spend:** the Hangar shows the next affordable upgrade. Fly again.

## 5. Features
### 5.1 World and difficulty
- Zones of 400 m each: Suburbs, Coastline, Downtown, Mountains, Storm Front, Night Sky. The first 150 m are hazard-light.
- Secret Upper Atmosphere if the player leaves the Night Sky above a set altitude.
- After the Night Sky the loop repeats ("laps"): each lap moving hazards are 18% faster and gaps 22% shorter.
- Hazards: buildings, trees, birds (which start homing at higher difficulty), crows that chase, diving seagulls, drones, helicopters, lightning, wind gusts and ground throwers who lob water balloons at where the plane will be.
- Weather: rain or fog on some runs.

### 5.2 Power-ups (15)
| Rarity | Power-ups |
|---|---|
| Common | Tailwind, Updraft Bottle, Coin Magnet, Shield Bubble, Feather, Double Coins |
| Uncommon | Ghost Paper, Rocket Fold, Slow-Mo Clock, Mini Plane, Rubber Belly, Coin Rain |
| Rare | Wingman |
| Legendary | Golden Crane (invincible autopilot, 3x distance, 5x coins), Paper Dragon (smash everything into coins) |

### 5.3 Planes (12) and abilities
Each plane has its own flight stats and one ability, triggered by an on-screen button or E / Shift.

| Plane | Price | Ability |
|---|---|---|
| Classic Dart | Free | Quick Flip (dodge roll) |
| Glider | 200 | Thermal Ride (hover) |
| Jet | 500 | Afterburner |
| Stunt Plane | 1,000 | Barrel Roll (chain for coins) |
| Paper Fighter | 1,800 | Pellet Guns |
| Cargo Bomber | 3,000 + 10 ★ | Ink Bombs (takes 2 hits) |
| Origami Crane | 4,500 + 20 ★ | Flap (mid-air jump) |
| Stealth Wing | 6,500 + 30 ★ | Cloak |
| Storm Chaser | 9,000 + 45 ★ | Static Pulse |
| Rocket | 12,500 + 65 ★ | Hyperdrive |
| Golden Plane | 30,000 + 120 ★ | Midas Touch (+25% coins) |
| Solar Wing | Secret | Solar Flare |

### 5.4 Upgrades and mastery
- Per plane: 5 stats × 10 levels, plus 3–4 ability upgrades × 5 levels. Upgrades do not carry between planes.
- Account-wide workshop: Coin Magnet and Power-Up Duration (5 levels each).
- Mastery 1–20 per plane, earned by meters flown: Stars each level, an exclusive paint at 10, a MASTERED badge at 20.

### 5.5 Customization
22 paints, 17 trails, 12 decals, 4 crash effects. Equipped per plane. Some unlock through levels or mastery instead of coins.

### 5.6 Pets (8)
Hummingbird, Butterfly, Owl, Firefly, Paper Fox Spirit, Cloud Puppy, Drone Buddy, Baby Dragon (legendary). Each follows the plane and gives a small buff, and levels 1–10 by meters flown with it. A second pet slot costs 10,000 coins + 60 ★.

### 5.7 Progression and goals
- Player level from XP (meters, coins, close calls, plus a flat amount per run). Level-ups give coins; every 5 levels give Stars; every 10 give Stars and an item.
- 3 active missions; finished ones are replaced by harder ones. Rewards are capped at 120 coins + 1 ★.
- 30 achievements (badges), 5 of them secret.
- 15 rare sightings and secrets. "RARE SIGHTING!" shows only on first discovery; later sightings add to the Codex count.
- Codex with completion %.

### 5.8 Saves
- `localStorage` key `paperplane.save`, with a save version number.
- Version 1 saves migrate automatically; the original stays at `paperplane.save.v1`.

### 5.9 Daily Flight
- Menu button "DAILY FLIGHT" glows with a NEW badge when today's flight is ready; once used it counts down ("NEXT DAILY IN 6H 12M"). Days reset at local midnight.
- Same course for everyone on a given date (seeded by the date). Theme by weekday: Cloud Kingdom (Sun), Golden Hour Coast (Mon, Sat), Neon City Night (Tue, Fri), Aurora Mountains (Wed), Storm Chase (Thu). Coin arches and coin-shower clouds; lighter hazards; it speeds up every 1,600 m.
- The Comet: Daily-only, free, fixed stats, no upgrades, not in the Hangar. Fast and floaty, takes one extra hit, small always-on coin pull; Comet Dash (2 charges) is a long boost that pulls in coins.
- Payout = (10 + 0.02 per meter + coins collected) × 1.25, × streak bonus (+10% per streak day, max +70%), capped at 600 coins. First flight of the day only; claimed at the throw. Rewarded flights also give player XP (no mastery or pet XP).
- Streak: consecutive days; a missed day resets it to 1. Badges: Day Tripper (first flight), On Fire (7-day streak), Comet Chaser (30-day streak).
- Share card: "🛩️ Daily Flight 2026-12-08: 2,340m · 🔥 4-day streak" plus the link (share sheet on phones, clipboard elsewhere).
- Save (version 3): `daily` = last rewarded date, claimed flag, streak, best streak, all-time best, today's best, flights.

## 6. Economy pacing (model estimates)
These numbers come from a spreadsheet model of a typical player (about one run per minute, spending about half of their coins on upgrades and cosmetics), calibrated with bot runs. **They are not measured playtimes.** Run numbers are cumulative, buying in this order.

| Plane | Price | Run # | Pet | Price | Run # |
|---|---|---|---|---|---|
| Glider | 200 | ~11 | Hummingbird | 800 + 12 ★ | ~55 |
| Jet | 500 | ~27 | Butterfly | 1,200 + 15 ★ | ~100 |
| Stunt | 1,000 | ~50 | Owl | 1,500 + 20 ★ | ~165 |
| Fighter | 1,800 | ~80 | Firefly | 2,000 + 25 ★ | ~245 |
| Cargo | 3,000 + 10 ★ | ~130 | Paper Fox | 2,500 + 35 ★ | ~340 |
| Origami | 4,500 + 20 ★ | ~200 | Cloud Puppy | 3,000 + 40 ★ | ~445 |
| Stealth | 6,500 + 30 ★ | ~300 | Drone Buddy | 4,000 + 55 ★ | ~580 |
| Storm | 9,000 + 45 ★ | ~430 | 2nd pet slot | 10,000 + 60 ★ | ~900 |
| Rocket | 12,500 + 65 ★ | ~600 | Baby Dragon | 20,000 + 120 ★ | ~1,500 |
| Golden | 30,000 + 120 ★ | ~990 | | | |

- Total coin cost of everything: about 263,000 (stat upgrades ~77k, ability upgrades ~58k, planes ~69k, pets ~44k, cosmetics ~13k, workshop ~2.4k).
- Every coin item affordable after about 29 hours; every Star item (about 1,040 ★) after about 15 hours.
- Income: about 25–75 coins per run early, 70–100 later; up to about 180 with the Golden Plane and coin pets.

## 7. Success metrics
See the README. Targets are [TO FILL] after the first playtests.

## 8. Where to tune
All in `js/data.js`: `CFG` (flight feel), `ZONES` / `ZONE` / `HAZ` (world and hazards), `POWERUPS` / `PU`, `ECON` (rewards, XP, mastery, pet levels, second slot), `PLANES`, `UPGRADES`, `ABILITIES`, `PAINTS` / `TRAILS` / `DECALS` / `CRASHES`, `PETS`, `EGG` and `SIGHTINGS`, `MISSION_T` / `MISSION_REWARD`, `BADGES`, `DAILY` (Daily Flight themes, payout, streak, the Comet).
