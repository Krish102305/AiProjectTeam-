"""Home-page content: openly licensed NYC food photos and Eater NY headlines.

Photos come from Wikimedia Commons (scripts/fetch_photos.py) and always travel
with their credit. Headlines come from Eater NY's public RSS feed: we show the
headline, author and date and link to Eater; we never copy article text or images.
"""
import json
import re
import threading
import time
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent
try:
    PHOTOS = json.loads((ROOT / "data" / "photo_credits.json").read_text())
except (OSError, ValueError):
    PHOTOS = {}

_FREE = re.compile(r"^(CC0|Public domain|PD|CC BY(-SA)?( \d\.\d)?)$", re.I)


def FREE_OK(license_name):
    """Only public domain, CC0, CC BY and CC BY-SA photos are allowed in the app."""
    return bool(_FREE.match((license_name or "").strip()))


FEED = "https://ny.eater.com/rss/index.xml"
FEED_TTL = 60 * 60  # refresh headlines at most once an hour
_feed = {"at": 0.0, "items": []}
_lock = threading.Lock()

ICONIC_KEYS = ["katz", "pizza", "bagel", "russ", "chinatown", "littleitaly", "chelsea", "smorgasburg",
               "oysterbar", "juniors", "cheesecake", "pastrami", "arthur", "halal", "eggcream"]

# stop cuisine (from city inspection data) -> example-dish photo
CUISINE_KEYS = [
    (("Japanese", "Sushi"), "c-japanese"), (("Italian", "Pizza"), "c-italian"), (("French",), "c-french"),
    (("Chinese",), "c-chinese"), (("Mexican", "Tex-Mex"), "c-mexican"), (("Korean",), "c-korean"),
    (("Tapas",), "c-tapas"), (("Spanish", "Basque"), "c-spanish"), (("Greek",), "c-greek"),
    (("Middle Eastern", "Jewish"), "c-mideast"), (("Mediterranean",), "c-med"),
    (("Latin", "Peruvian", "Empanada"), "c-latin"), (("Caribbean", "Cajun"), "c-caribbean"),
    (("Thai",), "c-thai"), (("Asian", "Fusion", "Hawaiian", "Vietnamese"), "c-asian"),
    (("Seafood",), "c-seafood"), (("Steak",), "c-steak"), (("Vegan", "Vegetarian", "Juice", "Californian"), "c-vegan"),
    (("Ice Cream", "Frozen"), "c-icecream"), (("Donut",), "c-donut"), (("Coffee",), "c-coffee"),
    (("Bakery", "Dessert"), "c-bakery"), (("Hamburger", "American", "Irish", "Scandinavian", "Russian", "Continental"), "c-american"),
]


def credit(key):
    p = PHOTOS.get(key)
    return dict(p, key=key) if p and FREE_OK(p.get("license")) else None


def stop_photo(cuisine, course):
    """An example photo for a stop's cuisine. It is never the restaurant's own food."""
    c = cuisine or ""
    if course == "start" and not any(w in c for w in ("Japanese", "Italian", "French", "Tapas", "Korean")):
        p = credit("c-bar")
        if p:
            return p
    for words, key in CUISINE_KEYS:
        if any(w.lower() in c.lower() for w in words):
            p = credit(key)
            if p:
                return p
    return None


def iconic(seed=0, n=6):
    have = [k for k in ICONIC_KEYS if k in PHOTOS]
    if not have:
        return []
    start = seed % len(have)
    keys = (have[start:] + have[:start])[:n]
    return [credit(k) for k in keys]


def _fetch_feed():
    req = urllib.request.Request(FEED, headers={"User-Agent": "MESA-class-project/1.0"})
    with urllib.request.urlopen(req, timeout=6) as r:
        root = ET.fromstring(r.read())
    ns = {"a": "http://www.w3.org/2005/Atom"}
    items = []
    for e in root.findall("a:entry", ns)[:8]:
        link = e.find("a:link[@rel='alternate']", ns)
        items.append({
            "title": (e.findtext("a:title", "", ns) or "").strip(),
            "author": (e.findtext("a:author/a:name", "", ns) or "").strip(),
            "published": (e.findtext("a:published", "", ns) or "")[:10],
            "url": link.get("href") if link is not None else "",
            "source": "Eater NY",
        })
    return [i for i in items if i["title"] and i["url"].startswith("https://")]


def headlines():
    """Latest Eater NY headlines, cached; an empty list if the feed can't be reached."""
    with _lock:
        if time.time() - _feed["at"] < FEED_TTL:
            return _feed["items"]
        try:
            _feed["items"] = _fetch_feed()
            _feed["at"] = time.time()
        except Exception:
            _feed["at"] = time.time() - FEED_TTL + 300  # keep the last good list, retry in 5 min
        return _feed["items"]
