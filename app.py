import os
from datetime import date

import psycopg2
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory

from model.pools import DIET_STRICTNESS, assign_pool

load_dotenv()
app = Flask(__name__)

DIST_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frontend", "dist")


def get_sample_travelers():
    """First 3 rows of the travelers table."""
    conn = psycopg2.connect(os.environ["DATABASE_URL"])
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT user_id, age, diet_strictness "
                "FROM travelers ORDER BY user_id LIMIT 3"
            )
            return cur.fetchall()
    finally:
        conn.close()


@app.get("/api/travelers")
def api_travelers():
    """Same 3-row sample the page used to render on the server."""
    return jsonify([
        {"user_id": user_id, "age": age, "diet_strictness": diet}
        for user_id, age, diet in get_sample_travelers()
    ])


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


WINDOWS = ("early_evening", "late_night")


def _availability_conn():
    return psycopg2.connect(os.environ["DATABASE_URL"])


@app.post("/api/availability")
def api_availability():
    data = request.get_json(silent=True) or {}
    raw_id = data.get("user_id")
    if isinstance(raw_id, bool) or raw_id is None or raw_id == "":
        return jsonify({"error": "Enter a traveler ID."}), 400
    try:
        user_id = int(raw_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Enter a traveler ID."}), 400

    free_tonight = data.get("free_tonight")
    if not isinstance(free_tonight, bool):
        return jsonify({"error": "Pick a time window."}), 400
    window = data.get("time_window")
    if free_tonight:
        if window not in WINDOWS:
            return jsonify({"error": "Pick a time window."}), 400
    else:
        window = None

    saved_on = date.today()
    conn = _availability_conn()
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1 FROM travelers WHERE user_id = %s", (user_id,))
                if cur.fetchone() is None:
                    return jsonify({"error": "We couldn't find that traveler ID."}), 400
                cur.execute(
                    """
                    INSERT INTO availability (user_id, saved_on, free_tonight, time_window)
                    VALUES (%s, %s, %s, %s)
                    ON CONFLICT (user_id, saved_on) DO UPDATE
                    SET free_tonight = EXCLUDED.free_tonight,
                        time_window = EXCLUDED.time_window
                    """,
                    (user_id, saved_on, free_tonight, window),
                )
                body = {
                    "user_id": user_id,
                    "free_tonight": free_tonight,
                    "time_window": window,
                    "saved_on": saved_on.isoformat(),
                }
                if free_tonight:
                    cur.execute(
                        """
                        SELECT count(*)
                        FROM availability a
                        JOIN travelers t ON t.user_id = a.user_id
                        WHERE a.saved_on = %s
                          AND a.free_tonight
                          AND a.time_window = %s
                          AND a.user_id <> %s
                        """,
                        (saved_on, window, user_id),
                    )
                    body["others_free"] = cur.fetchone()[0]
    finally:
        conn.close()
    return jsonify(body)


def _inside_dist(path):
    asset = os.path.normpath(os.path.join(DIST_DIR, path))
    return asset.startswith(DIST_DIR + os.sep) and os.path.isfile(asset)


@app.get("/", defaults={"path": ""})
@app.get("/<path:path>")
def frontend(path):
    if path.startswith("api/"):
        return jsonify({"error": "not found"}), 404
    if path and _inside_dist(path):
        return send_from_directory(DIST_DIR, path)
    index = os.path.join(DIST_DIR, "index.html")
    if not os.path.isfile(index):
        return (
            "Frontend build not found. From frontend/, run npm install && npm run dev.",
            503,
        )
    return send_from_directory(DIST_DIR, "index.html")


if __name__ == "__main__":
    # Dev default matches the Vite proxy in frontend/vite.config.js.
    # Deployments set PORT (the image defaults to 8000).
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5001)))
