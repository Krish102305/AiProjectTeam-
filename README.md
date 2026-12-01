# AiProjectTeam – Traveler Pools app

Flask backend + one HTML/JavaScript page. Enter a traveler's age, drinks,
smokes, education level and diet, click **Find my pool**, and the v1 model
returns the traveler's pool (0–4), that pool's averages and the seating rule.
The page also shows a 3-row sample from the `travelers` table in Postgres.

- `app.py`: routes `/` (page + DB sample) and `POST /api/pool` (model)
- `model/pools.py`: fitted K-Means parameters + decision logic only
- `templates/index.html`: the single page
- `schema.sql`, `migrate.py`: create and load the `travelers` table from the
  model repo's `data/profiles_clean.csv`

Model fitting and evaluation live in
[AiProjectTeam-model](https://github.com/Krish102305/AiProjectTeam-model).

## Run locally

```bash
pip install -r requirements.txt
echo 'DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DBNAME' > .env
python migrate.py    # once: loads travelers from ../AiProjectTeam-model/data/profiles_clean.csv
python app.py        # http://localhost:5000
```

## Deploy

Build with the `Dockerfile` and set `DATABASE_URL` on the host. `PORT` is
read from the environment (default 8000).
