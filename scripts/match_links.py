"""Find each stop's website and menu link in OpenStreetMap (ODbL, (c) OpenStreetMap contributors).

A stop gets a link only when an OSM place with a matching name is within 120 m
of the stop's address; otherwise the app shows no link. Writes data/stop_links.json.

    python scripts/match_links.py [osm.json]   # osm.json: a saved Overpass result (optional)
"""
import difflib
import json
import math
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "stop_links.json"
QUERY = ('[out:json][timeout:120];(nwr["amenity"~"restaurant|bar|cafe|pub|ice_cream|fast_food|biergarten"]'
         '(40.49,-74.26,40.92,-73.70);nwr["shop"~"bakery|pastry|confectionery"](40.49,-74.26,40.92,-73.70););'
         'out tags center;')
MIRRORS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
FILLER = {"the", "restaurant", "nyc", "new", "york", "cafe", "café", "bar", "and", "&", "inc", "llc"}


def norm(name):
    words = re.sub(r"[^a-z0-9 ]", " ", name.lower().replace("'", "")).split()
    core = [w for w in words if w not in FILLER]
    return " ".join(core or words)


def meters(a_lat, a_lng, b_lat, b_lng):
    dy = (a_lat - b_lat) * 111_320
    dx = (a_lng - b_lng) * 111_320 * math.cos(math.radians(a_lat))
    return math.hypot(dx, dy)


def url(value):
    value = (value or "").split(";")[0].strip()
    if not value:
        return None
    if not value.startswith(("http://", "https://")):
        value = "https://" + value
    parsed = urllib.parse.urlparse(value)
    return value if parsed.netloc and "." in parsed.netloc and " " not in value else None


def load_osm(path):
    if path:
        return json.loads(Path(path).read_text())
    for mirror in MIRRORS:
        try:
            req = urllib.request.Request(mirror, data=urllib.parse.urlencode({"data": QUERY}).encode(),
                                         headers={"User-Agent": "MESA-class-project/1.0"})
            with urllib.request.urlopen(req, timeout=200) as r:
                return json.loads(r.read())
        except Exception as e:
            print("mirror failed:", mirror, e)
    raise SystemExit("Could not reach OpenStreetMap")


def main():
    osm = load_osm(sys.argv[1] if len(sys.argv) > 1 else None)
    places = []
    for el in osm["elements"]:
        t = el.get("tags", {})
        lat = el.get("lat") or el.get("center", {}).get("lat")
        lng = el.get("lon") or el.get("center", {}).get("lon")
        site = url(t.get("website") or t.get("contact:website") or t.get("url"))
        menu = url(t.get("website:menu") or t.get("menu:url") or t.get("menu"))
        if t.get("name") and lat and (site or menu):
            places.append((norm(t["name"]), lat, lng, site, menu))

    hubs = json.loads((ROOT / "data" / "stops.json").read_text())
    links, total = {}, 0
    for hub in hubs:
        for rows in hub.values():
            for name, _cuisine, address, lat, lng in rows:
                total += 1
                key = f"{name}|{address}"
                if key in links:
                    continue
                n = norm(name)
                best = None
                for pn, plat, plng, site, menu in places:
                    if abs(plat - lat) > 0.0015 or abs(plng - lng) > 0.002:
                        continue
                    d = meters(lat, lng, plat, plng)
                    if d > 120:
                        continue
                    score = difflib.SequenceMatcher(None, n, pn).ratio()
                    if len(n) >= 4 and len(pn) >= 4 and (n in pn or pn in n):
                        score = max(score, 0.9)
                    if score >= 0.82 and (best is None or score > best[0]):
                        best = (score, site, menu)
                if best:
                    links[key] = {k: v for k, v in (("website", best[1]), ("menu", best[2])) if v}
    OUT.write_text(json.dumps(links, indent=0, ensure_ascii=False, sort_keys=True))
    menus = sum(1 for v in links.values() if "menu" in v)
    print(f"{len(links)} of {total} stops have a website ({menus} with a menu link)")


if __name__ == "__main__":
    main()
