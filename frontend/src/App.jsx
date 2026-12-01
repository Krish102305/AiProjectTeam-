import { useEffect, useState } from "react";

const FIELDS = ["age", "drinks", "smokes", "education_level", "diet_strictness"];

function range(min, max) {
  const values = [];
  for (let n = min; n <= max; n += 1) values.push(String(n));
  return values;
}

export default function App() {
  const [travelers, setTravelers] = useState([]);
  const [form, setForm] = useState({
    age: "26",
    drinks: "2",
    smokes: "0",
    education_level: "3",
    diet_strictness: "flexible",
  });
  const [result, setResult] = useState(null);
  const [restaurantOptions, setRestaurantOptions] = useState({ cuisines: [], neighborhoods: [] });
  const [prefs, setPrefs] = useState({
    cuisine: "",
    min_grade: "",
    neighborhood: "",
    max_miles: "1",
    latitude: "",
    longitude: "",
  });
  const [placeLabel, setPlaceLabel] = useState("");
  const [locError, setLocError] = useState("");
  const [recs, setRecs] = useState(null);
  const [optionsError, setOptionsError] = useState("");

  useEffect(() => {
    let ignore = false;
    let timer;
    fetch("/api/travelers")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("sample failed"))))
      .then((rows) => {
        if (!ignore) setTravelers(rows);
      })
      .catch(() => {
        if (!ignore) setTravelers([]);
      });

    async function loadOptions() {
      try {
        const res = await fetch("/api/restaurants/options");
        if (!res.ok) throw new Error("options failed");
        const options = await res.json();
        if (ignore) return;
        setRestaurantOptions(options);
        setOptionsError("");
      } catch {
        if (ignore) return;
        setOptionsError("Loading cuisines and neighborhoods…");
        timer = setTimeout(loadOptions, 2000);
      }
    }
    loadOptions();
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, []);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function setPref(name, value) {
    setPrefs((current) => ({ ...current, [name]: value }));
  }

  function chooseNeighborhood(name) {
    const neighborhood = restaurantOptions.neighborhoods.find((item) => item.name === name);
    setPrefs((current) => ({
      ...current,
      neighborhood: name,
      latitude: neighborhood ? String(neighborhood.latitude) : "",
      longitude: neighborhood ? String(neighborhood.longitude) : "",
    }));
    setPlaceLabel(name ? name : "");
    setLocError("");
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setLocError("This browser has no location service. Pick a neighborhood.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPrefs((current) => ({
          ...current,
          neighborhood: "",
          latitude: String(position.coords.latitude),
          longitude: String(position.coords.longitude),
        }));
        setPlaceLabel("your location");
        setLocError("");
      },
      () => setLocError("Location permission denied. Pick a neighborhood.")
    );
  }

  async function findRestaurants() {
    if (prefs.latitude === "" || prefs.longitude === "") {
      setRecs({ error: "Share your location or pick a neighborhood." });
      return;
    }
    const res = await fetch("/api/restaurants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cuisine: prefs.cuisine,
        min_grade: prefs.min_grade,
        max_miles: prefs.max_miles,
        latitude: prefs.latitude,
        longitude: prefs.longitude,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setRecs({ error: data.error });
      return;
    }
    setRecs(data);
  }

  async function findPool() {
    const body = {};
    FIELDS.forEach((name) => {
      body[name] = form[name];
    });

    const res = await fetch("/api/pool", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      setResult({ error: data.error });
      return;
    }
    setResult(data);
  }

  return (
    <>
      <div className="mesa-mark">
        <svg className="burger" viewBox="0 0 64 48" aria-hidden="true">
          <path d="M6 22C6 12 16 6 32 6s26 6 26 16v2H6z" fill="#f6c445" />
          <ellipse cx="22" cy="14" rx="2.2" ry="1.3" fill="#fff6d5" />
          <ellipse cx="32" cy="11" rx="2.2" ry="1.3" fill="#fff6d5" />
          <ellipse cx="43" cy="15" rx="2.2" ry="1.3" fill="#fff6d5" />
          <path d="M4 26c4 4 7-3 11 1s7-4 11 1 7-4 11 1 7-4 11 1 6-3 12 0v3H4z" fill="#63b84a" />
          <path d="M8 31h48l-5 5H13z" fill="#ffd24a" />
          <rect x="8" y="36" width="48" height="6" rx="2" fill="#8a4b22" />
          <path d="M8 44h48c0 5-8 8-24 8S8 49 8 44z" fill="#e39b16" />
        </svg>
        MESA
      </div>
      <h1>Traveler Pools (v1)</h1>

      <h2>Database sample: travelers</h2>
      <table>
        <tbody>
          <tr>
            <th>user_id</th>
            <th>age</th>
            <th>diet_strictness</th>
          </tr>
          {travelers.map((traveler) => (
            <tr key={traveler.user_id}>
              <td>{traveler.user_id}</td>
              <td>{traveler.age}</td>
              <td>{traveler.diet_strictness}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Find your pool</h2>
      <label>
        Age{" "}
        <input
          id="age"
          type="number"
          min="18"
          max="70"
          value={form.age}
          onChange={(event) => setField("age", event.target.value)}
        />
      </label>
      <label>
        Drinks (0–5){" "}
        <select
          id="drinks"
          value={form.drinks}
          onChange={(event) => setField("drinks", event.target.value)}
        >
          <option value="">not given</option>
          {range(0, 5).map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label>
        Smokes (0–2){" "}
        <select
          id="smokes"
          value={form.smokes}
          onChange={(event) => setField("smokes", event.target.value)}
        >
          <option value="">not given</option>
          {range(0, 2).map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label>
        Education level (1–5){" "}
        <select
          id="education_level"
          value={form.education_level}
          onChange={(event) => setField("education_level", event.target.value)}
        >
          <option value="">not given</option>
          {range(1, 5).map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label>
        Diet{" "}
        <select
          id="diet_strictness"
          value={form.diet_strictness}
          onChange={(event) => setField("diet_strictness", event.target.value)}
        >
          <option>flexible</option>
          <option>mostly</option>
          <option>strict</option>
          <option>unknown</option>
        </select>
      </label>
      <button type="button" onClick={findPool}>
        Find my pool
      </button>

      <div id="result">
        {result?.error ? (
          result.error
        ) : result ? (
          <>
            <h3>Pool {result.pool}</h3>
            <table>
              <tbody>
                <tr>
                  <th>pool average</th>
                  <th>value</th>
                </tr>
                {Object.entries(result.averages).map(([name, value]) => (
                  <tr key={name}>
                    <td>{name}</td>
                    <td>{Number(value).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              <strong>Rule:</strong> {result.rule}
            </p>
          </>
        ) : null}
      </div>

      <h2>Restaurant recommendations</h2>
      {optionsError ? <p>{optionsError}</p> : null}
      <label>
        Cuisine{" "}
        <select
          id="cuisine"
          value={prefs.cuisine}
          onChange={(event) => setPref("cuisine", event.target.value)}
        >
          <option value="">any</option>
          {restaurantOptions.cuisines.map((cuisine) => (
            <option key={cuisine}>{cuisine}</option>
          ))}
        </select>
      </label>
      <label>
        Minimum grade{" "}
        <select
          id="min_grade"
          value={prefs.min_grade}
          onChange={(event) => setPref("min_grade", event.target.value)}
        >
          <option value="">any</option>
          <option value="A">A only</option>
          <option value="B">A or B</option>
        </select>
      </label>
      <label>
        Max distance (miles){" "}
        <input
          id="max_miles"
          type="number"
          min="0.2"
          max="25"
          step="0.1"
          value={prefs.max_miles}
          onChange={(event) => setPref("max_miles", event.target.value)}
        />
      </label>
      <label>
        Neighborhood{" "}
        <select
          id="neighborhood"
          value={prefs.neighborhood}
          onChange={(event) => chooseNeighborhood(event.target.value)}
        >
          <option value="">pick one</option>
          {restaurantOptions.neighborhoods.map((neighborhood) => (
            <option key={neighborhood.name}>{neighborhood.name}</option>
          ))}
        </select>
      </label>
      <button type="button" onClick={useMyLocation}>
        Use my location
      </button>
      <button type="button" onClick={findRestaurants}>
        Recommend restaurants
      </button>
      {placeLabel ? <p>Searching from {placeLabel}.</p> : null}
      {locError ? <p>{locError}</p> : null}

      <div id="restaurants">
        {recs?.error ? (
          recs.error
        ) : recs ? (
          <>
            {recs.note ? <p>{recs.note}</p> : null}
            <ol className="recs">
              {recs.results.map((restaurant) => (
                <li key={restaurant.restaurant_id}>
                  <strong>{restaurant.name}</strong>
                  <div>
                    {restaurant.cuisine} · {restaurant.miles.toFixed(2)} mi · grade{" "}
                    {restaurant.grade || "n/a"}
                  </div>
                  <div>
                    {restaurant.address}
                    {restaurant.neighborhood ? `, ${restaurant.neighborhood}` : ""}
                  </div>
                </li>
              ))}
            </ol>
          </>
        ) : null}
      </div>
    </>
  );
}
