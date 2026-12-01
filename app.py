import os

import psycopg2
from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request

from model.pools import DIET_STRICTNESS, assign_pool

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


@app.post("/api/pool")
def api_pool():
    data = request.get_json(silent=True) or {}
    try:
        traveler = {"age": float(data["age"])}
        for name in ["drinks", "smokes", "education_level"]:
            value = data.get(name)
            traveler[name] = None if value in (None, "") else float(value)
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "age is required; other fields must be numbers"}), 400

    diet = data.get("diet_strictness", "unknown")
    if diet not in DIET_STRICTNESS:
        return jsonify({"error": f"diet_strictness must be one of {list(DIET_STRICTNESS)}"}), 400
    traveler["diet_strictness"] = diet

    return jsonify(assign_pool(traveler))


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)))
