#!/usr/bin/env python3
"""Build data/goats.js: a manifest of Creative Commons goat photos from iNaturalist.

Images are not stored in the repo; the app loads them from iNaturalist's open-data CDN.
Usage: python3 scripts/fetch_goats.py [target_count]
"""
import json, sys, time, urllib.parse, urllib.request, os

TARGET = int(sys.argv[1]) if len(sys.argv) > 1 else 5000
LICENSES = "cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nd,cc-by-nc-sa,cc-by-nc-nd"
# (taxon, share of the target)
# (label, extra API params, share of target). Exact taxon IDs: name search fuzzy-matches goatfish.
TAXA = [
    ("Domestic goat", {"taxon_id": 123070}, 0.70),
    ("Wild Capra (ibex, markhor...)", {"taxon_id": 42348, "without_taxon_id": 123070}, 0.20),
    ("Mountain goat", {"taxon_id": 42414}, 0.10),
]
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "goats.js")

def get(params):
    url = "https://api.inaturalist.org/v1/observations?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": "goat-swipe-manifest/1.0"})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            print("retry", attempt, e, file=sys.stderr)
            time.sleep(3 * (attempt + 1))
    raise SystemExit("API failed")

seen, goats = set(), []
for taxon, extra, share in TAXA:
    want, got, id_below = int(TARGET * share), 0, None
    while got < want:
        p = {**extra, "photos": "true", "photo_license": LICENSES,
             "per_page": 200, "order_by": "id", "order": "desc"}
        if id_below:
            p["id_below"] = id_below
        res = get(p)["results"]
        if not res:
            break
        for o in res:
            id_below = o["id"]
            ph = next((x for x in o.get("photos", []) if not x.get("hidden")), None)
            if not ph or ph["id"] in seen:
                continue
            url = ph["url"]
            if "/square." not in url:
                continue
            seen.add(ph["id"])
            t = o.get("taxon") or {}
            goats.append({
                "i": url.replace("square.", "{s}."),  # {s} -> small|medium|large
                "a": ph.get("attribution", ""),
                "l": ph.get("license_code", ""),
                "o": o["id"],
                "sp": t.get("preferred_common_name") or t.get("name") or "Goat",
                "pl": (o.get("place_guess") or "")[:60],
            })
            got += 1
            if got >= want:
                break
        print(f"{taxon}: {got}/{want}", file=sys.stderr)
        time.sleep(1.1)

with open(OUT, "w") as f:
    # A plain script (not JSON) so index.html also works when opened straight from disk.
    f.write("window.GOATS=")
    json.dump(goats, f, separators=(",", ":"))
    f.write(";\n")
print(f"wrote {len(goats)} goats to {OUT}")
