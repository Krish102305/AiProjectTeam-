# MESA

> Live at https://aiprojectteam-app-production.up.railway.app. Every push to `main` redeploys it.

Progressive dinners for travelers in New York.

**The day:**
- **By 6:00 AM**, join (or book any night up to 7 days ahead).
- **At 6:30 AM** (12 hours before dinner), you're seated with 4–6 fellow travelers. The
  **meeting place** (stop 1) is set and a group chat opens.
- **Decided later?** Join until 5:30 PM. You're seated as soon as a nearby table of 4 has a
  free seat (making it 5), or as soon as 4 late joiners who fit together can start a new one.
- **From 5:45 PM**, check in at the meeting place, or tap "running late". Your table sees
  who's there, and you get **after-dinner ideas** nearby to vote on.
- **At 6:30 PM**, you walk three stops together. Each next stop is revealed by the clock,
  10 minutes into the stop before (6:40 PM and 7:40 PM), with a notification.
- **After the night**, the app asks you to rate it: overall, food, company, route and value,
  each stop, and who you'd like to keep in touch with.

Features: accounts (21+, password rule, draft Terms & Privacy) and onboarding, profile
with languages and Instagram/Facebook (no photos),
privacy switches, "Find a table" preferences (what you'd like to do + age range),
late joining, meeting place with check-in and arrivals, after-dinner votes, add to
calendar, group chat, timed stop reveals, route map, report/block, mutual contact swap,
ratings with a prompt after the night, browser notifications, My nights, booking up to a week ahead, and an
example table.

This is a separate app built on the team's v2 traveler-pool model
(`model/pools.py`, copied unchanged from the AiProjectTeam- repo). The model runs
**only on the server**: the browser never sees pools or centroids.

## How it fits together

```
Phone browser (React, built by Vite)
      │ JSON + login cookie
Flask (app.py) ── model/pools.py   v2 K-Means pools (age, drinks, smokes, diet, languages)
      │           matching.py      pools + rules → tables of 4–6
      │           night.py         the evening clock, matching at 6:30 AM, timed reveals
      │           places.py        neighborhoods, areas, sample stops
Postgres (schema.sql)
```

| File | What it does |
|---|---|
| `app.py` | Every API route: accounts, profile, privacy, tonight, booking, safety, feedback |
| `matching.py` | Seats people: same area + same pool first, no blocked pairs, budgets within one level, mixed genders, clash check |
| `night.py` | Times of the night, runs matching at 6:30 AM, late seating, reveal times, icebreakers |
| `places.py` | Location → neighborhood (coordinates are never stored), picks 3 walkable stops |
| `db.py` | Postgres connection, runs `schema.sql`, seeds demo travelers |
| `frontend/src` | The mobile app: `Tonight.jsx`, `Nights.jsx`, `Profile.jsx`, `Onboarding.jsx` |
| `scripts/build_data.py` | Builds `data/neighborhoods.json` and `data/stops.json` from the team's NYC inspections CSV |

## Matching rules

1. The v2 model puts each person in one of 5 pools when they save their profile.
2. At 6:30 AM, people who joined are grouped by area (13 areas across the five boroughs) and pool.
3. Hard rules: blocked pairs never sit together; everyone's age range is respected both ways;
   budgets within one level; everyone shares a language with someone at the table; strict diets get a fitting main course.
4. People who picked the same kind of night (Classic dinner, Bar hop, Food crawl, Alcohol-free)
   sit together first; the table's plan decides which kinds of stops it gets.
5. Swaps mix genders and avoid the team's clash rules where possible.

**Too few people** (agreed policy, in order): widen to neighboring areas → allow the
next-closest pool → (demo only) fill seats with labeled sample travelers → allow a
table of 3 → otherwise "not enough travelers nearby tonight" with a one-tap "join tomorrow".

## Privacy

- Tablemates see only your first name plus the fields you switch on (default: age, home city, languages, one-liner, interests). Gender only balances tables and is never shown.
- There are no profile photos. Only people who shared a table with you can open your profile.
- Location is turned into a neighborhood name; coordinates are never saved.
- Instagram/Facebook are shared only when you and a tablemate both choose to stay in touch after the night.
- Only people at your table can read its group chat; messages from people you blocked are hidden.
- Before a stop is revealed, the map only shows a circle around the stop before it.
- Delete account removes everything about you.

## Photos and food news

- **Photos** are openly licensed (public domain, CC0, CC BY or CC BY-SA) from Wikimedia
  Commons. `scripts/fetch_photos.py` downloads them into `frontend/public/photos/` and
  writes each author, license and source page to `data/photo_credits.json`. The app shows
  that credit under every photo. NC/ND-licensed photos are never used. Stop cards show an
  example of the cuisine and say it's not that restaurant's food.
- **Menu and website links** on stop cards come from OpenStreetMap (© OpenStreetMap
  contributors, ODbL). `scripts/match_links.py` matches each stop by name within 120 m and
  writes `data/stop_links.json`; stops without a confident match show no link.
- **Food news** on the home screen is the latest headlines from Eater NY's public RSS feed
  (`discover.py`, cached for an hour). Only the headline, author and date are shown, each
  linking to the story on ny.eater.com.

## Run it locally

```bash
cp .env.example .env          # then fill in DATABASE_URL and SECRET_KEY
pip install -r requirements.txt
cd frontend && npm install && npm run build && cd ..
python app.py                 # http://localhost:5001
```

You need Postgres running and a database for `DATABASE_URL` (e.g. `createdb mesa`).
The tables and sample travelers are created on first start.

**Blank page or a spinner that never stops?** The page can't reach the backend. Keep
`python app.py` running in its own terminal (it must say `Running on http://127.0.0.1:5001`)
and read that terminal for the error: usually a missing `.env`, Postgres not running, or a
database that doesn't exist yet (`createdb mesa`). The app also shows "Can't reach the MESA
server" now instead of spinning.

**Pulled an older version of this repo?** The frontend's packages changed, so reinstall them
or Vite fails with `Failed to resolve import "leaflet/dist/leaflet.css"`:

```bash
cd frontend && rm -rf node_modules && npm install
```

For frontend work, run `python app.py` and `cd frontend && npm run dev` (Vite proxies `/api`).

Tests (use a throwaway database: the API test wipes it):

```bash
DATABASE_URL=postgresql://.../mesa_test python -m pytest -q
```

## Demo mode

`DEMO_MODE=1` adds a **demo clock** (jump to 6:31 AM, 7:31 PM, …), 400 clearly
labeled **sample travelers** (from the team's travelers data, invented first names),
about 250 of whom join every night (`DEMO_CROWD=0` turns that off) and say hi in the
group chat. Leave it off in production.

## Not built (by design)

Swiping, voting, fees, premium, partner dashboard and payments. ID check is a
placeholder. Stops are real NYC restaurants (grade A in city inspection data), shown as
"sample stops": they are not partners and nothing is reserved.
