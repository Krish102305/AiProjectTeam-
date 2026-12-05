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
  const [availability, setAvailability] = useState({
    user_id: "",
    free_tonight: "no",
    time_window: "",
  });
  const [availabilityResult, setAvailabilityResult] = useState(null);

  useEffect(() => {
    let ignore = false;
    fetch("/api/travelers")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("sample failed"))))
      .then((rows) => {
        if (!ignore) setTravelers(rows);
      })
      .catch(() => {
        if (!ignore) setTravelers([]);
      });
    return () => {
      ignore = true;
    };
  }, []);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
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

  function setAvailabilityField(name, value) {
    setAvailability((current) => {
      const next = { ...current, [name]: value };
      if (name === "free_tonight" && value === "yes") next.time_window = "";
      if (name === "free_tonight" && value === "no") next.time_window = "";
      return next;
    });
  }

  async function saveAvailability() {
    const freeTonight = availability.free_tonight === "yes";
    const body = {
      user_id: availability.user_id === "" ? null : Number(availability.user_id),
      free_tonight: freeTonight,
      time_window: freeTonight && availability.time_window ? availability.time_window : null,
    };

    const res = await fetch("/api/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      setAvailabilityResult({ error: data.error });
      return;
    }
    setAvailabilityResult(data);
  }

  const windowLabel = {
    early_evening: "early evening",
    late_night: "late night",
  };

  return (
    <>
      <div className="mesa-mark">
        <svg className="fries" viewBox="0 0 40 48" aria-hidden="true">
          <path d="M12 20 L14 6 L18 18 L22 4 L26 18 L30 8 L32 20" fill="#ffd24a" />
          <path d="M8 20h24l-3 22H11z" fill="#e23b3b" />
          <path d="M9 20h22l-1 5H10z" fill="#ff6b6b" />
        </svg>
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
      <label>
        User ID{" "}
        <input
          id="user_id"
          type="number"
          value={availability.user_id}
          onChange={(event) => setAvailabilityField("user_id", event.target.value)}
        />
      </label>
      <label>
        Free tonight{" "}
        <select
          id="free_tonight"
          value={availability.free_tonight}
          onChange={(event) => setAvailabilityField("free_tonight", event.target.value)}
        >
          <option value="no">No</option>
          <option value="yes">Yes</option>
        </select>
      </label>
      {availability.free_tonight === "yes" ? (
        <label>
          Time window{" "}
          <select
            id="time_window"
            value={availability.time_window}
            onChange={(event) => setAvailabilityField("time_window", event.target.value)}
          >
            <option value="">select</option>
            <option value="early_evening">Early evening</option>
            <option value="late_night">Late night</option>
          </select>
        </label>
      ) : null}
      <button type="button" onClick={findPool}>
        Find my pool
      </button>
      <button type="button" onClick={saveAvailability}>
        Save availability
      </button>

      <div id="availability-result">
        {availabilityResult?.error ? (
          availabilityResult.error
        ) : availabilityResult?.free_tonight ? (
          `You're free tonight (${windowLabel[availabilityResult.time_window]}). ${availabilityResult.others_free} other travelers are free in that window.`
        ) : availabilityResult ? (
          "Saved. You're not free tonight."
        ) : null}
      </div>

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
    </>
  );
}
