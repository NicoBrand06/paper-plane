# Playtest Script

Use this with 5 to 8 players. One player at a time, about 10 minutes each. Write notes in a copy of the [playtest template](playtest-template.md).

## Goal of this round
Find out three things:
1. Can a new player learn the controls on their own in the first run?
2. Do they want "one more run"? How many runs before they stop?
3. Do they find the Hangar and buy something without being told?

## Who to test with
- College students who play phone games in short breaks. That is who the game is for.
- At least 3 who have never seen the game. Mix phones and laptops.
- Friends are fine, but tell them you want honest reactions, not nice ones.

## Before they start (1 minute)
- Open the game in a **private / incognito window** so they start fresh. (This also counts them as a new player in analytics.)
- Sound off, like in class.
- Say this, then stop talking:

> "This is a game I'm building. I'm testing the game, not you, so there are no wrong moves. Please think out loud: say what you're looking at and what you expect to happen. I'm going to stay quiet and take notes. Just play like you would in class."

## While they play (5 to 7 minutes)
Stay quiet. Don't explain anything. If they ask a question, say "What do you think it does?"
Only step in if they are stuck for more than 30 seconds.

Watch for and write down:
- Did they get the throw meter? Did they get hold = climb, release = dive? On which run?
- What killed them on run 1?
- Their first distance and their best distance.
- Did they tap FLY AGAIN right away, or pause?
- Did they open the Hangar on their own? After which run? What did they buy first?
- Did they notice missions or the Daily Flight button?
- Anything they say out loud. Exact words are gold.
- When and why they stopped.

If they haven't stopped by 7 minutes, say "You can stop whenever you want." Note how many runs that took.

## After (3 minutes)
Ask these in order. Don't suggest answers.
1. "How would you describe this game to a friend in one sentence?"
2. "What was the most fun moment?"
3. "What was confusing or annoying?"
4. "Is there anything you wanted to unlock or try next?"
5. "Would you open this again in class tomorrow? Why or why not?"
6. "On a scale of 1 to 5, how fun was it?"

Then thank them and send them the link so they can keep playing on their own phone. That is how you'll see real return visits.

## After all sessions
- Put each finding next to how many players hit it ("4 of 6 didn't find the Hangar").
- Pick the **one** biggest problem and fix it.
- Check the analytics dashboard a week later (see below), then write the result in the README under Playtest learnings.

## What the analytics shows
Dashboard: https://pocketarcade.goatcounter.com (anonymous counts only, no personal data).

| Event | What it tells you |
|---|---|
| `pp/visit/new-player` vs `pp/visit/returning-player` | New players vs people who came back another day |
| `pp/return/day-1`, `day-2-to-6`, `day-7-plus` | Rough D1 / D7 retention: compare with new players |
| `pp/run/normal`, `pp/run/daily` | Total plays |
| `pp/session/reached-run-1` to `reached-run-20` | Runs per visit. Run 2 and up = retries |
| `pp/furthest-zone/...`, `pp/distance/...` | Where people crash, so where difficulty stops them |
| `pp/hangar/opened`, `pp/first-purchase/after-run-...` | Do people find the Hangar, and how soon they buy |
| `pp/feedback/fun-1` to `fun-5` | In-game fun rating (asked once after run 3) |
| `pp/feedback/again-yes / maybe / no` | "Play again tomorrow?" (asked once after run 10) |
| `pp/share/normal`, `pp/share/daily` | Share button use |

Open the game once with `?me=1` on your own devices so your plays don't count. `?me=0` undoes it.
