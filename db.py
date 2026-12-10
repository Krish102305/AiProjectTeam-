"""Postgres connection (one per request) and first-run setup."""
import json
import os
from pathlib import Path

import psycopg2
from psycopg2.extras import RealDictCursor
from flask import g

from model.pools import assign_pool

ROOT = Path(__file__).parent
DIET_LEVELS = ["flexible", "mostly", "strict"]


def connect():
    return psycopg2.connect(os.environ["DATABASE_URL"], cursor_factory=RealDictCursor)


def cursor():
    if "db" not in g:
        g.db = connect()
    return g.db.cursor()


def close(_exc=None):
    db = g.pop("db", None)
    if db is not None:
        if _exc is None:
            db.commit()
        db.close()


def pool_for(p):
    """Run the team's v2 model for one profile."""
    return assign_pool({
        "age": p["age"], "drinks": p.get("drinks"), "smokes": p.get("smokes"),
        "n_languages": p.get("n_languages"),
        "diet_strictness": DIET_LEVELS[p.get("diet_strict") or 0],
    })["pool"]


def init(demo):
    try:
        conn = connect()
    except psycopg2.OperationalError as e:
        raise SystemExit(f"\nMESA can't reach Postgres: {str(e).strip()}\n"
                         "Check that Postgres is running, that the database in DATABASE_URL "
                         "exists (e.g. `createdb mesa`), and the user name in DATABASE_URL.\n")
    with conn, conn.cursor() as cur:
        # Each server worker runs this on start; one at a time, or schema upgrades deadlock.
        cur.execute("SELECT pg_advisory_xact_lock(7171)")
        cur.execute((ROOT / "schema.sql").read_text())
        if demo:
            cur.execute("SELECT count(*) AS n FROM users WHERE is_sample")
            if cur.fetchone()["n"] == 0:
                seed_samples(cur)
            # sample travelers' table preferences (idempotent)
            cur.execute("""UPDATE users SET age_min = GREATEST(21, age - 10), age_max = age + 12,
                           plan = CASE WHEN drinks = 0 THEN 'sober'
                                       ELSE (ARRAY['classic','classic','bars','foodie'])[1 + id % 4] END,
                           share = '{age,home_city,bio,interests,languages}',
                           age = GREATEST(age, 21)
                           WHERE is_sample""")
            seed_languages(cur)
    conn.close()


CITY_LANGUAGE = {"Amsterdam": "Dutch", "Berlin": "German", "Cape Town": "Afrikaans", "Lisbon": "Portuguese",
                 "Madrid": "Spanish", "Mexico City": "Spanish", "Milan": "Italian", "Mumbai": "Hindi",
                 "Paris": "French", "Seoul": "Korean", "São Paulo": "Portuguese", "Tokyo": "Japanese",
                 "Toronto": "French"}
EXTRA = ["Spanish", "French", "German", "Italian", "Portuguese", "Mandarin", "Arabic", "Japanese"]


def seed_languages(cur):
    """Demo only: sample travelers speak English, their home city's language, and maybe more,
    as many as their n_languages answer."""
    cur.execute("SELECT id, home_city, n_languages FROM users WHERE is_sample AND languages = '{}'")
    for r in cur.fetchall():
        langs = ["English"]
        native = CITY_LANGUAGE.get(r["home_city"])
        if native and (r["n_languages"] or 1) >= 2:
            langs.append(native)
        for extra in EXTRA[r["id"] % len(EXTRA):] + EXTRA:
            if len(langs) >= (r["n_languages"] or 1):
                break
            if extra not in langs:
                langs.append(extra)
        cur.execute("UPDATE users SET languages = %s, n_languages = %s WHERE id = %s",
                    (langs, len(langs), r["id"]))


def seed_samples(cur):
    """Demo only: clearly labeled sample travelers who can fill empty seats."""
    rows = json.loads((ROOT / "data" / "sample_travelers.json").read_text())
    for p in rows:
        cur.execute(
            """INSERT INTO users (is_sample, onboarded, first_name, age, gender, home_city,
                   bio, interests, n_languages, drinks, smokes, diet_strict, budget,
                   pool, hub, share)
               VALUES (TRUE, TRUE, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                   '{age,home_city,bio,interests,languages}')""",
            (p["first_name"], p["age"], p["gender"], p["home_city"], p["bio"],
             p["interests"], p["n_languages"], p["drinks"], p["smokes"],
             p["diet_strict"], p["budget"], pool_for(p), p["hub"]))
