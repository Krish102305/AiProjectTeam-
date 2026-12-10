"""Download openly licensed photos for MESA from Wikimedia Commons, with credits.

Only images under CC0, public domain, CC BY or CC BY-SA are kept. Each photo is
resized and saved in frontend/public/photos/, and its author, license and source
page go into data/photo_credits.json (shown under every photo in the app).

    python scripts/fetch_photos.py
"""
import html
import io
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "frontend" / "public" / "photos"
CREDITS = ROOT / "data" / "photo_credits.json"
UA = "MESA-class-project/1.0 (student project; photo credits shown in app)"
FREE = re.compile(r"^(CC0|Public domain|PD|CC BY(-SA)?( \d\.\d)?)$", re.I)  # no NC/ND licenses

# Iconic New York food places and dishes for the home page: (key, Wikipedia article, caption)
ICONIC = [
    ("katz", "Katz's Delicatessen", "Katz's Delicatessen, Lower East Side"),
    ("pizza", "New York-style pizza", "A New York slice"),
    ("bagel", "Bagel and cream cheese", "Bagel with cream cheese"),
    ("russ", "Russ & Daughters", "Russ & Daughters, Houston Street"),
    ("chinatown", "Chinatown, Manhattan", "Chinatown, Manhattan"),
    ("littleitaly", "Little Italy, Manhattan", "Mulberry Street, Little Italy"),
    ("chelsea", "Chelsea Market", "Chelsea Market"),
    ("smorgasburg", "Smorgasburg", "Smorgasburg, Brooklyn"),
    ("oysterbar", "Grand Central Oyster Bar", "Grand Central Oyster Bar"),
    ("juniors", "Junior's", "Junior's, Brooklyn"),
    ("cheesecake", "Cheesecake", "New York cheesecake"),
    ("pastrami", "Pastrami on rye", "Pastrami on rye"),
    ("arthur", "Arthur Avenue", "Arthur Avenue, the Bronx"),
    ("halal", "Halal cart", "A halal cart"),
    ("eggcream", "Egg cream", "An egg cream"),
]

# One example dish per cuisine for stop cards (labeled "not this restaurant" in the app)
CUISINE = [
    ("c-american", "Hamburger", "American"),
    ("c-italian", "Pasta", "Italian"),
    ("c-japanese", "Sushi", "Japanese"),
    ("c-french", "Croissant", "French"),
    ("c-chinese", "Dim sum", "Chinese"),
    ("c-mexican", "Taco", "Mexican"),
    ("c-korean", "Korean barbecue", "Korean"),
    ("c-spanish", "Paella", "Spanish"),
    ("c-tapas", "Tapas", "Tapas"),
    ("c-greek", "Souvlaki", "Greek"),
    ("c-mideast", "Hummus", "Middle Eastern"),
    ("c-med", "Meze", "Mediterranean"),
    ("c-latin", "Empanada", "Latin American"),
    ("c-caribbean", "Jerk (cooking)", "Caribbean"),
    ("c-asian", "Ramen", "Asian"),
    ("c-thai", "Pad thai", "Thai"),
    ("c-seafood", "Oyster", "Seafood"),
    ("c-steak", "Steak", "Steakhouse"),
    ("c-vegan", "Vegetarian cuisine", "Vegetarian"),
    ("c-bakery", "Cupcake", "Bakery"),
    ("c-icecream", "Gelato", "Ice cream"),
    ("c-coffee", "Latte art", "Coffee"),
    ("c-donut", "Doughnut", "Donuts"),
    ("c-bar", "Cocktail", "Bar"),
]


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(5 * (attempt + 1))
                continue
            raise
    raise RuntimeError("rate limited: " + url)


def api(base, **params):
    params.update(format="json", formatversion="2")
    return json.loads(get(base + "?" + urllib.parse.urlencode(params)))


def strip(s):
    s = html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()
    m = re.match(r"No machine-readable author provided\. (\S+?)(~commonswiki)? assumed", s)
    return m.group(1) if m else s


def page_image(article):
    d = api("https://en.wikipedia.org/w/api.php", action="query", titles=article,
            prop="pageimages", piprop="name", redirects=1)
    page = d["query"]["pages"][0]
    return page.get("pageimage")


def commons_info(filename):
    d = api("https://commons.wikimedia.org/w/api.php", action="query", titles="File:" + filename,
            prop="imageinfo", iiprop="url|extmetadata|mime", iiurlwidth=900)
    pages = d["query"]["pages"]
    return pages[0]["imageinfo"][0] if pages and "imageinfo" in pages[0] else None


def fetch(key, article, caption, credits):
    name = page_image(article)
    if not name:
        return print(f"  {key}: no image on '{article}'")
    info = commons_info(name)
    if not info or info["mime"] != "image/jpeg":
        return print(f"  {key}: {name} is not a Commons JPEG")
    meta = info["extmetadata"]
    license_name = strip(meta.get("LicenseShortName", {}).get("value"))
    if not FREE.match(license_name):
        return print(f"  {key}: skipped, license '{license_name}'")
    img = Image.open(io.BytesIO(get(info["thumburl"]))).convert("RGB")
    img.thumbnail((900, 900))
    img.save(OUT / f"{key}.jpg", "JPEG", quality=74, optimize=True, progressive=True)
    credits[key] = {
        "src": f"/photos/{key}.jpg",
        "caption": caption,
        "author": strip(meta.get("Artist", {}).get("value"))[:120] or "Unknown",
        "license": license_name,
        "license_url": strip(meta.get("LicenseUrl", {}).get("value")),
        "source": info["descriptionurl"],
    }
    print(f"  {key}: {license_name} · {credits[key]['author'][:40]}")
    time.sleep(0.5)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    # keep photos already downloaded, so a re-run only fills the gaps
    credits = json.loads(CREDITS.read_text()) if CREDITS.exists() else {}
    for group in (ICONIC, CUISINE):
        for key, article, caption in group:
            if key in credits and (OUT / f"{key}.jpg").exists():
                continue
            try:
                fetch(key, article, caption, credits)
            except Exception as e:  # one bad image shouldn't stop the rest
                print(f"  {key}: failed ({e})")
    CREDITS.write_text(json.dumps(credits, indent=1, ensure_ascii=False))
    print(f"{len(credits)} photos saved")


if __name__ == "__main__":
    main()
