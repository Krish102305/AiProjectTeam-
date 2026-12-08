# Integrating the v1 traveler-pool model

## 1. What this file does
`pools.py` is the fitted v1 model: K-Means (k=5) centroids, the scaler and
median fills, written in as plain numbers. `assign_pool` scales one traveler's
5 inputs and returns the nearest pool (0–4), that pool's averages and the
seating rule. It has no imports; fitting and evaluation stay in this repo.

## 2. Files to copy
- `models/pools.py` → app `model/pools.py`
- `models/INTEGRATION.md` → app `model/INTEGRATION.md`

Do not edit `pools.py` in the app; the app adapts to it.

## 3. The function
`assign_pool(traveler)`. Input is a dict with `age`, `drinks` (0–5), `smokes`
(0–2) and `education_level` (1–5) as numbers or `None` (filled with the
median), and `diet_strictness` as `"flexible"`, `"mostly"`, `"strict"` or
`"unknown"`.

```python
assign_pool({"age": 26, "drinks": 2, "smokes": 0,
             "education_level": 3, "diet_strictness": "strict"})
# {"pool": 3,
#  "averages": {"age": 30.6226, "drinks": 1.8159, "smokes": 0.1825,
#               "education_level": 3.2048, "diet_strictness": 1.4338},
#  "rule": "Seat only with people in the same pool, tables of 5, gender-balanced."}
```

## 4. Where the data comes from
The model was fit on `data/profiles_clean.csv`. In the app the 5 inputs come
from the user (the request body), not from the database, so no table or
column mapping is needed. Input names match the CSV columns. The one
difference: `diet_strictness` is sent as text, and `pools.py` maps it to
0/1/2.

## 5. Backend
Add `POST /api/pool`. Read the 5 inputs from the JSON body (empty string →
`None` for drinks, smokes, education_level), call `assign_pool`, and return
its result as JSON. Return 400 if `age` is missing or not a number.

## 6. Frontend
The JSON is `{"pool": int, "averages": {feature: float}, "rule": str}`.

## 7. Packaging
Add `COPY model model` to the app's Dockerfile. No new packages.

## 8. Test
```bash
curl -X POST localhost:5001/api/pool -H 'Content-Type: application/json' \
  -d '{"age": 26, "drinks": 2, "smokes": 0, "education_level": 3, "diet_strictness": "strict"}'
```
Expected: `"pool": 3` with the averages above. `python check_pools.py` in
this repo shows `pools.py` matches K-Means on all 17,953 test rows.
