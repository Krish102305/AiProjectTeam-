import os

import psycopg2
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory

from model.pools import DIET_STRICTNESS, assign_pool
from model.recommend import options as restaurant_options
from model.recommend import recommend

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


@app.get("/api/restaurants/options")
def api_restaurant_options():
    return jsonify(restaurant_options())


@app.post("/api/restaurants")
def api_restaurants():
    data = request.get_json(silent=True) or {}
    try:
        latitude = float(data["latitude"])
        longitude = float(data["longitude"])
        max_miles = float(data.get("max_miles", 1))
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "latitude, longitude, and max_miles must be numbers"}), 400
    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        return jsonify({"error": "latitude or longitude is out of range"}), 400
    try:
        return jsonify(recommend(
            latitude,
            longitude,
            max_miles,
            cuisine=data.get("cuisine", ""),
            min_grade=data.get("min_grade", ""),
        ))
    except ValueError as error:
        return jsonify({"error": str(error)}), 400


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
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)))
