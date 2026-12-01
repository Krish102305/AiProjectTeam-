# AiProjectTeam – Traveler Pools app

Flask backend + one HTML/JavaScript page that shows a 3-row sample from the
`students` table in Postgres.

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
