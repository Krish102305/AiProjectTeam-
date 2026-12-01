"""Restaurant recommendations from data/nyc_restaurants_clean.csv.

Ranks places by how well they match a cuisine and grade preference and by
how close they are to the user. Lower inspection scores count as higher
quality. NYC scores of 0–13 are an A, 14–27 a B, and 28+ a C.
"""

import csv
import math
import os

DATA_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "data",
    "nyc_restaurants_clean.csv",
)

GRADE_QUALITY = {"A": 1.0, "B": 0.55, "C": 0.2, "": 0.4}
MIN_GRADES = {"", "any", "A", "B"}
EARTH_MILES = 3958.8


def _haversine(lat1, lon1, lat2, lon2):
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lon / 2) ** 2
    return 2 * EARTH_MILES * math.asin(math.sqrt(a))


def _quality(restaurant):
    grade = GRADE_QUALITY.get(restaurant["grade"], 0.4)
    score = restaurant["inspection_score"]
    if score is None:
        quality = grade
    else:
        inspection = 1 - min(score, 28) / 28
        quality = 0.75 * grade + 0.25 * inspection
    if restaurant["closed"]:
        quality *= 0.85
    return quality


def _load():
    restaurants = []
    cuisine_group = {}
    neighborhoods = {}
    with open(DATA_PATH, newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            lat, lon = row["latitude"].strip(), row["longitude"].strip()
            if not lat or not lon:
                continue
            cuisine = row["cuisine"].strip()
            group = row["cuisine_group"].strip()
            neighborhood = row["neighborhood"].strip()
            score = row["last_inspection_score"].strip()
            item = {
                "restaurant_id": row["restaurant_id"],
                "name": row["name"],
                "cuisine": cuisine,
                "cuisine_group": group,
                "neighborhood": neighborhood,
                "borough": row["borough"],
                "address": row["address"],
                "phone": row["phone"],
                "grade": row["current_grade"].strip(),
                "latitude": float(lat),
                "longitude": float(lon),
                "inspection_score": float(score) if score else None,
                "closed": row["ever_closed_by_dohmh"] == "True",
            }
            restaurants.append(item)
            if cuisine and cuisine != "Unknown" and group:
                cuisine_group[cuisine] = group
            if neighborhood:
                bucket = neighborhoods.setdefault(neighborhood, [0.0, 0.0, 0])
                bucket[0] += item["latitude"]
                bucket[1] += item["longitude"]
                bucket[2] += 1

    neighborhood_list = [
        {
            "name": name,
            "latitude": round(total[0] / total[2], 5),
            "longitude": round(total[1] / total[2], 5),
        }
        for name, total in neighborhoods.items()
    ]
    neighborhood_list.sort(key=lambda item: item["name"])
    return restaurants, cuisine_group, neighborhood_list


RESTAURANTS, CUISINE_GROUP, NEIGHBORHOODS = _load()
CUISINES = sorted(CUISINE_GROUP)


def options():
    return {"cuisines": CUISINES, "neighborhoods": NEIGHBORHOODS}


def _allowed_grades(min_grade):
    if min_grade in ("", "any"):
        return None
    if min_grade == "A":
        return {"A"}
    if min_grade == "B":
        return {"A", "B"}
    raise ValueError("min_grade must be any, A, or B")


def _within(latitude, longitude, max_miles, grades):
    found = []
    for restaurant in RESTAURANTS:
        if grades is not None and restaurant["grade"] not in grades:
            continue
        distance = _haversine(
            latitude, longitude, restaurant["latitude"], restaurant["longitude"]
        )
        if distance <= max_miles:
            found.append((distance, restaurant))
    return found


def _nearest(latitude, longitude, cuisine, grades, limit):
    found = []
    for restaurant in RESTAURANTS:
        if restaurant["cuisine"] != cuisine:
            continue
        if grades is not None and restaurant["grade"] not in grades:
            continue
        distance = _haversine(
            latitude, longitude, restaurant["latitude"], restaurant["longitude"]
        )
        found.append((distance, restaurant))
    found.sort(key=lambda item: item[0])
    return found[:limit]


def recommend(latitude, longitude, max_miles, cuisine="", min_grade=""):
    """Return up to 8 restaurants for one user location and preference set."""
    cuisine = (cuisine or "").strip()
    min_grade = min_grade or ""
    if cuisine and cuisine not in CUISINE_GROUP:
        raise ValueError("cuisine must be one of the known cuisines or empty")
    grades = _allowed_grades(min_grade)
    if max_miles <= 0 or max_miles > 25:
        raise ValueError("max_miles must be between 0 and 25")

    within = _within(latitude, longitude, max_miles, grades)
    note = ""
    if not cuisine:
        pool = within
        if not pool:
            note = f"No restaurants within {max_miles:g} mi."
    else:
        exact = [(distance, restaurant) for distance, restaurant in within if restaurant["cuisine"] == cuisine]
        if exact:
            pool = exact
        else:
            group = CUISINE_GROUP[cuisine]
            similar = [
                (distance, restaurant)
                for distance, restaurant in within
                if restaurant["cuisine_group"] == group and restaurant["cuisine"] != "Unknown"
            ]
            if similar:
                pool = similar
                note = f"No {cuisine} within {max_miles:g} mi. Showing nearby {group}."
            else:
                pool = _nearest(latitude, longitude, cuisine, grades, 8)
                if pool:
                    note = f"No {cuisine} within {max_miles:g} mi. Showing the closest."
                else:
                    note = f"No {cuisine} restaurants with that grade."

    ranked = []
    for distance, restaurant in pool:
        if distance <= max_miles:
            closeness = 1 - distance / max_miles
        else:
            closeness = max_miles / (max_miles + distance)
        score = 0.65 * closeness + 0.35 * _quality(restaurant)
        ranked.append((score, distance, restaurant))
    ranked.sort(key=lambda item: (-item[0], item[1], item[2]["name"]))

    results = []
    for score, distance, restaurant in ranked[:8]:
        results.append({
            "restaurant_id": restaurant["restaurant_id"],
            "name": restaurant["name"],
            "cuisine": restaurant["cuisine"],
            "neighborhood": restaurant["neighborhood"],
            "borough": restaurant["borough"],
            "address": restaurant["address"],
            "phone": restaurant["phone"],
            "grade": restaurant["grade"],
            "miles": round(distance, 2),
            "score": round(score, 3),
        })
    return {"results": results, "note": note}
