import os

import psycopg2
from dotenv import load_dotenv
from flask import Flask, render_template

load_dotenv()
app = Flask(__name__)


def get_sample_students():
    """First 3 rows of the students table (a few non-sensitive columns)."""
    conn = psycopg2.connect(os.environ["DATABASE_URL"])
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT name, school_year, intro_programming "
                "FROM students ORDER BY name LIMIT 3"
            )
            return cur.fetchall()
    finally:
        conn.close()


@app.route("/")
def index():
    return render_template("index.html", students=get_sample_students())


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)))
