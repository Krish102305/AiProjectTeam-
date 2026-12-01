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

  return (
    <>
      <div className="mesa-mark">MESA</div>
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
    </>
  );
}
