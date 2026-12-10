import { useState } from "react";
import { api } from "./api.js";
import { Logo, Sheet } from "./ui.jsx";
import { Credit, useDiscover } from "./Discover.jsx";

export default function Welcome({ setUser }) {
  const [mode, setMode] = useState(null); // "signup" | "login" | "terms"
  const [photoOk, setPhotoOk] = useState(true);
  const photo = useDiscover(false)?.photos?.[0];

  return (
    <div className="welcome light">
      <Logo />
      <h1>Three stops.<br />Five strangers.<br /><em>One night</em> in New York.</h1>
      <p className="lede">Traveling alone? Join by 6 AM and we'll set your table, your route and your meeting spot.
        Each next stop is revealed as the night goes on.</p>
      {photo && photoOk && (
        <figure className="hero-photo">
          <img src={photo.src} alt={photo.caption} onError={() => setPhotoOk(false)} />
          <figcaption>{photo.caption}</figcaption>
        </figure>
      )}
      {photo && photoOk && <Credit photo={photo} />}
      <div className="menu-card">
        <div className="eyebrow">Tonight's menu</div>
        <ol>
          <li><b>6:30</b><span>Drinks & small plates<br /><small>Meet your table</small></span></li>
          <li><b>7:30</b><span>Main course<br /><small>Revealed at 6:40</small></span></li>
          <li><b>8:45</b><span>Dessert or a nightcap<br /><small>Revealed at 7:40</small></span></li>
        </ol>
        <p className="foot">Tables of 4 to 5 travelers, 21+, matched by our model.</p>
      </div>
      <div style={{ marginTop: 22 }} className="stack">
        <button className="btn accent block big" onClick={() => setMode("signup")}>Get started</button>
        <button className="btn ghost block" onClick={() => setMode("login")}>I already have an account</button>
        <button type="button" className="link small center" onClick={() => setMode("terms")}>Terms & Privacy</button>
      </div>
      {(mode === "signup" || mode === "login") && <AuthSheet mode={mode} setMode={setMode} setUser={setUser} />}
      {mode === "terms" && <Terms onClose={() => setMode(null)} />}
    </div>
  );
}

export function passwordHint(pw) {
  if (pw.length < 10) return `${10 - pw.length} more character${pw.length === 9 ? "" : "s"} (10 minimum)`;
  if (!/[a-z]/i.test(pw) || !/\d/.test(pw)) return "Add at least one letter and one number";
  return null;
}

function AuthSheet({ mode, setMode, setUser }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";
  const hint = signup ? passwordHint(password) : null;

  async function submit(e) {
    e.preventDefault();
    if (signup && hint) return setError("Your password doesn't meet the rules yet.");
    if (signup && !agree) return setError("Please agree to the Terms and Privacy note.");
    setBusy(true);
    setError("");
    try {
      const { user } = await api(signup ? "/signup" : "/login", { method: "POST", body: { email, password, agree } });
      setUser(user);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (terms) return <Terms onClose={() => setTerms(false)} />;

  return (
    <Sheet onClose={() => setMode(null)}>
      <form className="stack" onSubmit={submit}>
        <h2>{signup ? "Create your account" : "Welcome back"}</h2>
        <p className="muted">{signup ? "It takes about two minutes to set your place at the table." : "Log in to see tonight's table."}</p>
        <label className="field"><span>Email</span>
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field"><span>Password</span>
          <input className={`input${signup && password && hint ? " bad" : ""}`} type="password"
            autoComplete={signup ? "new-password" : "current-password"} required
            value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder={signup ? "10+ characters, a letter and a number" : ""} />
          {signup && password && (
            <span className={`pw-rule ${hint ? "bad" : "good"}`}>{hint || "Strong enough ✓"}</span>
          )}
        </label>
        {signup && (
          <label className="check">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>I'm 21 or older and I agree to the{" "}
              <button type="button" className="link" onClick={() => setTerms(true)}>Terms & Privacy note</button>.</span>
          </label>
        )}
        {error && <p className="error">{error}</p>}
        <button className="btn accent block big" disabled={busy || (signup && (!!hint || !agree))}>{signup ? "Create account" : "Log in"}</button>
        <p className="center small muted">
          {signup ? "Already have an account? " : "New to MESA? "}
          <button type="button" className="link" onClick={() => { setMode(signup ? "login" : "signup"); setError(""); }}>
            {signup ? "Log in" : "Create one"}
          </button>
        </p>
      </form>
    </Sheet>
  );
}

export function Terms({ onClose }) {
  return (
    <Sheet onClose={onClose}>
      <div className="terms">
        <div className="eyebrow">Draft · class project</div>
        <h2>Terms & Privacy</h2>
        <p>MESA is a student project. This is a plain-language draft, not reviewed legal terms.</p>
        <h3>Who can use MESA</h3>
        <ul>
          <li>You must be 21 or older. Stops can serve alcohol.</li>
          <li>Be kind and show up. You can block or report anyone, and reported people may be removed.</li>
          <li>You pay for your own food and drinks at each stop.</li>
        </ul>
        <h3>Your safety</h3>
        <ul>
          <li>You meet strangers in public places. Use your judgment and leave any time.</li>
          <li>MESA doesn't vet restaurants or guests and isn't responsible for what happens at a stop.</li>
        </ul>
        <h3>Your information</h3>
        <ul>
          <li>Your table sees your first name and only the details you choose to share (age, home city, languages, one-liner, interests).</li>
          <li>Gender is used only to balance tables. It is never shown.</li>
          <li>Your Instagram or Facebook is shared only if you and that person both choose to stay in touch.</li>
          <li>We don't sell your data. You can delete your account and data from Profile.</li>
        </ul>
        <h3>Photos and news</h3>
        <ul>
          <li>Food and city photos are openly licensed from Wikimedia Commons and credited under each photo.
            Stop photos show an example of the cuisine, not that restaurant's food.</li>
          <li>Restaurant website and menu links come from OpenStreetMap (© OpenStreetMap contributors).</li>
          <li>Food headlines link to Eater NY. MESA isn't affiliated with Eater or with any restaurant.</li>
        </ul>
        <button className="btn accent block" style={{ marginTop: 16 }} onClick={onClose}>Got it</button>
      </div>
    </Sheet>
  );
}
