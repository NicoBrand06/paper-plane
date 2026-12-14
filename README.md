# Paper Plane

**A retro pixel-art endless flyer. Time your throw, then hold to climb and release to dive, and see how far one sheet of paper can go. A run takes about a minute; unlocking everything takes 30+ hours.**

### [▶ Play it here](https://nicobrand06.github.io/paper-plane/)

Works on phones (touch) and laptops (mouse, or hold Space). No install, no account, no real money. Progress saves in your browser.

---

## The problem

One-button endless games are perfect for a spare minute in class: anyone can play in seconds. But most of them are shallow. After a few runs you've seen everything, there's nothing to work toward, and there's no reason to open the tab again tomorrow.

Deep progression games fix the "why come back" problem, but they usually come with long sessions, energy timers or real-money shops.

**The goal:** keep the one-minute, one-button run, and put a long, generous progression system around it, so every run moves you a little closer to the next plane, pet or upgrade. No paywalls, ever.

## Who it's for

College students on phones and laptops: one-minute sessions between or during classes, often one-handed, usually with the sound off.

## Key product decisions & trade-offs

| Decision | Why | Trade-off |
|---|---|---|
| **One-button flight (hold = climb, release = dive)** | Learnable in one run, playable one-handed in class. Depth comes from energy management: climbing costs speed, diving earns it back, and stalling ends the run. A timing meter on the throw adds a skill moment before every run. | One button limits how expressive the controls can be. Plane abilities (a second button, or E / Shift) add depth for players who want it. |
| **Six zones (plus a secret one) that get harder with distance** | Suburbs → Coastline → Downtown → Mountains → Storm Front → Night Sky, then the loop repeats faster ("lap 2"). Each zone has its own hazards, so a long run feels like a trip. Birds start homing in on you and ground throwers lob water balloons as difficulty rises. The first 150 m are hazard-light so new players learn the controls. A secret zone (Upper Atmosphere) rewards flying high as you leave the Night Sky. | More content to tune: every zone's spawn table lives in `js/data.js` (`ZONES`, `HAZ`). |
| **15 power-ups, two of them legendary** | Variety inside a run: common ones (Tailwind, Shield, Coin Magnet) show up often, while the legendary Golden Crane and Paper Dragon are rare and deliberately overpowered, so landing one is a story to tell. | Overpowered pickups can trivialize a run, so they are short (10–12 s) and rare. |
| **Two currencies: coins and Stars** | Coins come from every run and buy upgrades. Stars come from milestones (missions, achievements, first-time sightings, mastery) and gate the top planes and pets, so the best items reward playing *well and widely*, not just grinding. | Two currencies are harder to explain. The Hangar always shows both, and prices show which you're short of. |
| **Per-plane progression** | 12 planes, each with its own feel, its own ability (dodge roll, afterburner, pellet guns, ink bombs, cloak…), 5 stats × 10 levels and ability upgrades. Upgrading one plane does not carry over, so every new plane is a fresh goal. Mastery 1–20 per plane adds an exclusive paint and a badge. | Switching planes means starting their upgrades from zero. Account-wide workshop upgrades (coin magnet, power-up duration) soften that. |
| **Cosmetics and pets as long-term goals** | 22 paints, 17 trails, 12 decals, 4 crash effects, and 8 pets that follow you and give small buffs (grab coins, absorb a hit, warn about attacks). They level up as you fly with them. A second pet slot is a late-game purchase. | Pet buffs must stay small so skill still matters more than what you own. |
| **Generous early game, slow late game** | The first upgrades cost 10–60 coins and there's a level-up every couple of runs, so the first sessions always have something just within reach. Later items cost far more, which stretches full completion past 30 hours. | Late-game pacing is an estimate until real players try it (see Metrics). All prices are in one file so they're easy to retune. |
| **Rare sightings and secrets** | A giant hillside "P", a UFO, a whale, a lake monster, attic ghosts, a secret plane tapped out of the sun. Each shows "RARE SIGHTING!" only the first time, then quietly counts in the Codex. Rare surprises give people something to talk about. | If it's too rare, nobody sees it. Odds live in `EGG` in `js/data.js` (the "P" is about 1 in 25 runs). |
| **Daily Flight: one special run a day** (added after Playtest 2) | Once a day, everyone gets the same seeded course in one of five themed worlds (Golden Hour Coast, Neon City Night, Aurora Mountains, Cloud Kingdom, Storm Chase, rotating by weekday) and flies the Comet, an overpowered plane you can't get anywhere else. It pays a coin boost worth about 3–5 good normal runs, and a streak bonus (+10% a day, up to 7 days) rewards coming back. A share card ("Daily Flight 2026-12-08: 2,340m · 🔥 4-day streak") lets friends compare the same course. It adds a reason to open the game each day **on top of** the endless runs, not instead of them. | Only the first flight of the day pays (claimed at the throw, so quitting a bad flight can't re-roll it); replays are for fun but still count for today's best. Everyone flies the Comet with no pets or upgrades, so scores are comparable, but the payout doesn't grow with your Hangar. All values are in `DAILY` in `js/data.js`. |
| **No real money, ever** | It's a free game for friends and a portfolio piece. Everything is earned by playing. | No monetization, by choice. |

## How the economy is paced

These are **estimates from a spreadsheet model**, not measured playtimes. The model assumes a typical player who does about one run per minute and spends about half their coins on upgrades and cosmetics. Bot runs were used to calibrate it.

| Unlock | Price | Roughly unlocked by run # |
|---|---|---|
| Glider | 200 coins | ~11 |
| Jet | 500 | ~27 |
| Paper Fighter | 1,800 | ~80 |
| Hummingbird (first pet) | 800 + 12 ★ | ~55 |
| Stealth Wing | 6,500 + 30 ★ | ~300 |
| Second pet slot | 10,000 + 60 ★ | ~900 |
| Golden Plane | 30,000 + 120 ★ | ~990 (about 16 h) |
| Baby Dragon (legendary pet) | 20,000 + 120 ★ | ~1,500 (about 25 h) |

Everything together costs about 263,000 coins and 1,040 Stars. The full table is in [docs/PRD.md](docs/PRD.md).

## Metrics I'd track

- **Runs per session**: does the one-minute run fit the gap between classes?
- **D1 / D7 retention**: does progression bring people back?
- **Time to first purchase, and time to each plane**: is the early game as generous as intended, and does the model match reality?
- **Furthest zone reached**: where does difficulty stop people?
- **Ability use per run**: are abilities used, or forgotten?
- **Daily Flight**: share of players who fly it each day, streak length, share-card use, and whether it raises D1 / D7 retention.
- Supporting: share-button use, the share of players who find each secret, pet and cosmetic purchases.

Most of these are now tracked with [GoatCounter](https://www.goatcounter.com): free, open source, no cookies and no personal data. The game sends anonymous counters only (runs, runs per visit, return visits by day, furthest zone, Hangar opens, time to first purchase, shares, and two one-tap feedback questions). The full list is in the [playtest script](docs/playtest-script.md#what-the-analytics-shows). It is off in `?test` mode and for anyone who opens the game once with `?me=1`.

## Playtest learnings

- **Playtest 2 (2026-12-08):** feedback asked for a once-a-day special run with an overpowered plane on a different map that pays a good coin boost, like Pocket Tour's daily challenge. Built as **Daily Flight** (see decisions above). Number of players, quotes and other observations: [TO FILL]
- Other sessions: [TO FILL]

## Roadmap

**Now**
- Run playtests and fill in the learnings above
- Check the economy pacing against real runs

**Next**
- Join the Pocket Arcade hub site with my other games
- Decide whether coins are shared across arcade games

See [docs/roadmap.md](docs/roadmap.md) for the full list.

## How it was built

Built with **[Claude Code](https://claude.com/claude-code)**. I acted as the PM: I wrote the specs, playtested every build, and made the design calls (one-button controls, zones, power-ups, progression depth, art direction). Claude Code wrote the implementation.

**Tech:** vanilla JavaScript + `<canvas>`, no frameworks, no build step. It runs from `index.html` directly or from GitHub Pages.

```
index.html        page shell
css/style.css     UI styles
js/data.js        every item, price and stat (tune here)
js/entities.js    plane physics, hazards, power-ups, abilities, pets
js/save.js        localStorage save with version migration
js/gfx.js         pixel sprites and icons
js/game.js        game flow, events, crash effects
js/render.js      world drawing, trails, sightings
js/shop.js        Hangar menu, upgrades, XP and levels
js/daily.js       Daily Flight: dates, streak, payout, result card, share
js/analytics.js   anonymous play counters (GoatCounter) and the in-game feedback question
js/main.js        startup, input, menus, debug mode
```

**Run locally:** open `index.html` in a browser. Add `?debug=1` (or press D on the title screen) for debug keys.

**Saves:** stored in `localStorage` under `paperplane.save` (save version 3, which added Daily Flight). Older saves are upgraded automatically, and the original is kept as a backup (`paperplane.save.v1`, `paperplane.save.v2`).

**Docs:** [PRD](docs/PRD.md) · [Decision log](docs/decision-log.md) · [Playtest script](docs/playtest-script.md) · [Playtest template](docs/playtest-template.md) · [Roadmap](docs/roadmap.md)
