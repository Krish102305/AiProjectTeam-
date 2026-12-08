# AiProjectTeam – Traveler Pools app (v2, archived)

> This is the earlier class app. The main app at the repo root is now MESA.
> Run the commands below from inside this `v2-app/` folder.

Flask backend + a React page. Enter a traveler's age, drinks,
smokes, education level and diet, click **Find my pool**, and the v1 model
returns the traveler's pool (0–4), that pool's averages and the seating rule.
The page also shows a 3-row sample from the `travelers` table in Postgres.

- `app.py`: serves the built page, `GET /api/travelers` (DB sample) and `POST /api/pool` (model)
- `frontend/`: React + Vite page
- `model/pools.py`: fitted K-Means parameters + decision logic only
- `schema.sql`, `migrate.py`: create and load the `travelers` table from the
  model repo's `data/profiles_clean.csv`

Model fitting and evaluation live in
[AiProjectTeam-model](https://github.com/Krish102305/AiProjectTeam-model).

## Run locally

Terminal 1 — backend. `python app.py` listens on port 5001, the same port
Vite proxies `/api` to (`frontend/vite.config.js`). Port 5000 is often taken
by AirPlay Receiver on macOS, so it is not the default. Set `PORT` only to
use another port, and set `FLASK_PORT` to that same value before `npm run dev`.

```bash
pip install -r requirements.txt
echo 'DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DBNAME' > .env
python migrate.py    # once: loads travelers from ../AiProjectTeam-model/data/profiles_clean.csv
python app.py
```

Terminal 2 — frontend:

```bash
cd frontend && npm install && npm run dev
```

Open the URL Vite prints (http://localhost:5173).

## Deploy

Build with the `Dockerfile` and set `DATABASE_URL` on the host. The image
builds the React app, then Flask serves `frontend/dist`. The image reads
`PORT` from the environment and defaults to 8000, separate from the local
dev port.
