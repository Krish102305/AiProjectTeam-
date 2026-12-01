# AiProjectTeam – Traveler Pools app

Flask backend + a React page. Enter a traveler's age, drinks,
smokes, education level and diet, click **Find my pool**, and the v1 model
returns the traveler's pool (0–4), that pool's averages and the seating rule.
The page also shows a 3-row sample from the `travelers` table in Postgres.

- `app.py`: serves the built page, `GET /api/travelers` (DB sample), `POST /api/pool` (model), and `POST /api/restaurants` (recommendations)
- `data/nyc_restaurants_clean.csv`: NYC restaurants used for recommendations
- `model/recommend.py`: ranks restaurants by cuisine, grade, and distance
- `frontend/`: React + Vite page
- `model/pools.py`: fitted K-Means parameters + decision logic only
- `schema.sql`, `migrate.py`: create and load the `travelers` table from the
  model repo's `data/profiles_clean.csv`

Model fitting and evaluation live in
[AiProjectTeam-model](https://github.com/Krish102305/AiProjectTeam-model).

## Run locally

Terminal 1 — backend. Port 5000 is often taken by AirPlay on macOS, so this
listens on 5001. The Vite dev server proxies `/api` there.

```bash
pip install -r requirements.txt
echo 'DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DBNAME' > .env
python migrate.py    # once: loads travelers from ../AiProjectTeam-model/data/profiles_clean.csv
PORT=5001 python app.py
```

Terminal 2 — frontend:

```bash
cd frontend && npm install && npm run dev
```

Open the URL Vite prints (http://localhost:5173).

## Deploy

Build with the `Dockerfile` and set `DATABASE_URL` on the host. The image
builds the React app, then Flask serves `frontend/dist`. `PORT` is read from
the environment (default 8000).
