# AiProjectTeam – Traveler Pools app

Flask backend + one HTML/JavaScript page. Enter a traveler's age, drinks,
smokes, education level and diet, click **Find my pool**, and the v1 model
returns the traveler's pool (0–4), that pool's averages and the seating rule.
The page also shows a 3-row sample from the `students` table in Postgres.

- `app.py`: routes `/` (page + DB sample) and `POST /api/pool` (model)
- `model/pools.py`: fitted K-Means parameters + decision logic only
- `templates/index.html`: the single page

Model fitting and evaluation live in
[AiProjectTeam-model](https://github.com/Krish102305/AiProjectTeam-model).

## Run locally

```bash
pip install -r requirements.txt
echo 'DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DBNAME' > .env
python app.py        # http://localhost:5000
```

## Deploy

Build with the `Dockerfile` and set `DATABASE_URL` on the host. `PORT` is
read from the environment (default 8000).
