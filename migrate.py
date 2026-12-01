"""Create the travelers table and load it from the model repo's prepared CSV.

Usage: python migrate.py [path/to/profiles_clean.csv]
"""

import csv
import os
import sys

import psycopg2
from dotenv import load_dotenv
from psycopg2.extras import execute_values

CSV_PATH = sys.argv[1] if len(sys.argv) > 1 else "../AiProjectTeam-model/data/profiles_clean.csv"
COLUMNS = ["user_id", "age", "sex", "drinks", "smokes", "education_level", "diet_strictness"]
TEXT_COLUMNS = {"sex", "diet_strictness"}


def to_value(column, text):
    if column in TEXT_COLUMNS:
        return text
    return int(float(text)) if text else None


def main():
    with open(CSV_PATH, newline="") as f:
        rows = [tuple(to_value(c, row[c]) for c in COLUMNS) for row in csv.DictReader(f)]

    load_dotenv()
    conn = psycopg2.connect(os.environ["DATABASE_URL"])
    try:
        with conn, conn.cursor() as cur:
            with open("schema.sql") as f:
                cur.execute(f.read())
            cur.execute("TRUNCATE travelers")
            execute_values(cur, f"INSERT INTO travelers ({', '.join(COLUMNS)}) VALUES %s", rows)
            cur.execute("SELECT count(*) FROM travelers")
            print(f"travelers: {cur.fetchone()[0]} rows")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
