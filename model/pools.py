"""v1 traveler-pool model: fitted parameters + decision logic only.

Parameters come from AiProjectTeam-model/models/export_params.py
(K-Means k=5, StandardScaler, random_state=42). No fitting happens here.
"""

FEATURES = ["age", "drinks", "smokes", "education_level", "diet_strictness"]

DIET_STRICTNESS = {"flexible": 0, "mostly": 1, "strict": 2, "unknown": 0}

MEDIAN_FILLS = {"drinks": 2.0, "smokes": 0.0, "education_level": 3.0}

SCALER_MEAN = [32.364726, 1.910143, 0.238416, 3.222708, 0.173793]
SCALER_SCALE = [9.471621, 0.687338, 0.5533, 0.772219, 0.485577]

# One row per pool, in scaled space, columns in FEATURES order.
CENTROIDS = [
    [-0.433945, 0.04755, -0.430898, -0.43744, -0.357792],
    [-0.382283, 0.339137, 2.088395, -0.478452, -0.28416],
    [-0.001127, 0.085715, -0.377118, 1.472724, -0.287952],
    [-0.18393, -0.137094, -0.101035, -0.023235, 2.594878],
    [1.765631, -0.489326, -0.362942, -0.072889, -0.217182],
]

# Average real-unit values of each pool on the training data (for display).
POOL_AVERAGES = [
    [28.2546, 1.9428, 0.0, 2.8849, 0.0001],
    [28.7439, 2.1432, 1.3939, 2.8532, 0.0358],
    [32.354, 1.9691, 0.0298, 4.36, 0.034],
    [30.6226, 1.8159, 0.1825, 3.2048, 1.4338],
    [49.0881, 1.5738, 0.0376, 3.1664, 0.0683],
]

SEATING_RULE = "Seat only with people in the same pool, tables of 5, gender-balanced."


def assign_pool(traveler):
    """Return the pool, its averages and the seating rule for one traveler.

    traveler: dict with age, drinks, smokes, education_level (numbers or None)
    and diet_strictness ("flexible", "mostly", "strict" or "unknown").
    """
    values = dict(traveler)
    values["diet_strictness"] = DIET_STRICTNESS[values["diet_strictness"]]
    for name, median in MEDIAN_FILLS.items():
        if values.get(name) is None:
            values[name] = median

    scaled = [
        (float(values[name]) - mean) / scale
        for name, mean, scale in zip(FEATURES, SCALER_MEAN, SCALER_SCALE)
    ]
    distances = [
        sum((x - c) ** 2 for x, c in zip(scaled, centroid)) for centroid in CENTROIDS
    ]
    pool = distances.index(min(distances))

    return {
        "pool": pool,
        "averages": dict(zip(FEATURES, POOL_AVERAGES[pool])),
        "rule": SEATING_RULE,
    }
