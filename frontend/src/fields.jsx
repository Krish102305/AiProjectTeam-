// Profile form sections, shared by onboarding and the profile editor.
import { useState } from "react";
import { api, BUDGET, DRINKS, SMOKES, STRICT } from "./api.js";
import { Avatar, Chips, Icon, Seg, Spinner } from "./ui.jsx";

const GENDER_LABELS = { woman: "Woman", man: "Man", nonbinary: "Non-binary", undisclosed: "Prefer not to say" };
const DIET_LABELS = { none: "No restrictions", vegetarian: "Vegetarian", vegan: "Vegan", kosher: "Kosher",
  halal: "Halal", "gluten-free": "Gluten-free", other: "Other" };

const Req = () => <b className="req" aria-label="required">*</b>;

// Date of birth as three selects: easy on phones, no free-typing of ages.
function BirthDate({ value, onChange, minAge }) {
  const [y, m, d] = (value || "--").split("-");
  const now = new Date().getFullYear();
  const years = Array.from({ length: 80 }, (_, i) => now - minAge - i);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const put = (yy, mm, dd) => onChange(yy && mm && dd ? `${yy}-${mm}-${dd}` : `${yy || ""}-${mm || ""}-${dd || ""}`);
  return (
    <div className="dob">
      <select className="input" value={m || ""} aria-label="Month" onChange={(e) => put(y, e.target.value, d)}>
        <option value="" disabled>Month</option>
        {months.map((name, i) => <option key={name} value={String(i + 1).padStart(2, "0")}>{name}</option>)}
      </select>
      <select className="input" value={d || ""} aria-label="Day" onChange={(e) => put(y, m, e.target.value)}>
        <option value="" disabled>Day</option>
        {Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0")).map((v) => <option key={v} value={v}>{Number(v)}</option>)}
      </select>
      <select className="input" value={y || ""} aria-label="Year" onChange={(e) => put(e.target.value, m, d)}>
        <option value="" disabled>Year</option>
        {years.map((v) => <option key={v} value={v}>{v}</option>)}
      </select>
    </div>
  );
}

export function ageFrom(birth) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth || "")) return null;
  const [y, m, d] = birth.split("-").map(Number);
  const t = new Date();
  return t.getFullYear() - y - ((t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d)) ? 1 : 0);
}

export function AboutFields({ form, set, config }) {
  const age = ageFrom(form.birth_date);
  return (
    <div className="stack">
      <label className="field"><span>First name <Req /></span>
        <input className="input" value={form.first_name || ""} maxLength={30} autoComplete="given-name"
          onChange={(e) => set({ first_name: e.target.value })} placeholder="What your table calls you" />
      </label>
      <div className="field"><span>Date of birth <Req /></span>
        <BirthDate value={form.birth_date} minAge={config.min_age} onChange={(birth_date) => set({ birth_date })} />
        <p className="tiny muted" style={{ marginTop: 8 }}>
          {age != null && age < config.min_age ? <span className="error">MESA is for travelers {config.min_age} and over.</span>
            : `MESA is ${config.min_age}+ because most nights include bars. Your table sees your age only if you share it, never your birthday.`}
        </p>
      </div>
      <div className="field"><span>Gender <Req /></span>
        <div className="chips">
          {config.genders.map((g) => (
            <button type="button" key={g} className={`chip ${form.gender === g ? "on" : ""}`}
              onClick={() => set({ gender: g })}>{GENDER_LABELS[g]}</button>
          ))}
        </div>
        <p className="tiny muted" style={{ marginTop: 8 }}>Your gender is only used to balance tables and is never shown, not even to your table. Your first name is always shown.</p>
      </div>
    </div>
  );
}

export function PlaceFields({ form, set, config, notify }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  function locate() {
    if (!navigator.geolocation) { setMsg("Your browser can't share location. Pick a neighborhood below."); return; }
    setBusy(true);
    setMsg("");
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const r = await api("/location", { method: "POST", body: { lat: coords.latitude, lng: coords.longitude } });
        if (r.in_nyc) { set({ neighborhood: r.neighborhood }); notify?.(`You're near ${r.neighborhood}`); }
        else setMsg("MESA isn't in your city yet. We're New York only for now, but you can pick a neighborhood for your trip.");
      } catch (e) { setMsg(e.message); }
      setBusy(false);
    }, () => { setBusy(false); setMsg("Location is off. No problem, just pick a neighborhood."); },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  }

  return (
    <div className="stack">
      <button type="button" className="btn soft block" onClick={locate} disabled={busy}>
        {busy ? <Spinner /> : <Icon name="locate" className="ic" />} Use my location
      </button>
      <p className="tiny muted">We only save the neighborhood name, never your exact location.</p>
      {msg && <p className="small" style={{ color: "var(--accent)" }}>{msg}</p>}
      <label className="field"><span>Neighborhood you're staying in</span>
        <select className="input" value={form.neighborhood || ""} onChange={(e) => set({ neighborhood: e.target.value })}>
          <option value="" disabled>Pick a neighborhood</option>
          {["Manhattan", "Brooklyn", "Queens", "Bronx", "Staten Island"].map((b) => (
            <optgroup key={b} label={b}>
              {config.neighborhoods.filter(([, bb]) => bb === b).map(([n]) => <option key={n} value={n}>{n}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
    </div>
  );
}

export function FoodFields({ form, set, config }) {
  return (
    <div className="stack">
      <div className="field"><span>Diet</span>
        <div className="chips">
          {config.diets.map((d) => (
            <button type="button" key={d} className={`chip ${form.diet_type === d ? "on" : ""}`}
              onClick={() => set({ diet_type: d, diet_strict: d === "none" ? 0 : Math.max(form.diet_strict || 0, 1) })}>
              {DIET_LABELS[d]}
            </button>
          ))}
        </div>
      </div>
      {form.diet_type !== "none" && (
        <div className="field"><span>How strictly?</span>
          <Seg options={STRICT} value={form.diet_strict ?? 0} onChange={(v) => set({ diet_strict: v })} />
          <p className="tiny muted" style={{ marginTop: 8 }}>If it's strict, we pick a main course that suits it.</p>
        </div>
      )}
      <div className="field"><span>Budget per stop</span>
        <Seg options={BUDGET} value={(form.budget ?? 2) - 1} onChange={(v) => set({ budget: v + 1 })} />
        <p className="tiny muted" style={{ marginTop: 8 }}>You pay for yourself at each stop. We seat you with similar budgets.</p>
      </div>
    </div>
  );
}

export function LanguageFields({ form, set, config }) {
  const value = form.languages || [];
  const left = config.languages.filter((l) => !value.includes(l));
  return (
    <div className="field"><span>Languages you speak <Req /></span>
      <div className="chips">
        {value.map((l) => (
          <button type="button" key={l} className="chip on" aria-label={`Remove ${l}`}
            onClick={() => set({ languages: value.filter((x) => x !== l) })}>{l} <span aria-hidden="true">×</span></button>
        ))}
      </div>
      {value.length < 8 && (
        <select className="input" value="" style={{ marginTop: value.length ? 10 : 0 }}
          onChange={(e) => e.target.value && set({ languages: [...value, e.target.value] })}>
          <option value="">{value.length ? "Add another language" : "Pick a language"}</option>
          {left.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      )}
      <p className="tiny muted" style={{ marginTop: 8 }}>We make sure everyone at your table shares a language with someone. Your table sees your languages only if you share them.</p>
    </div>
  );
}

export function HabitsFields({ form, set, config }) {
  return (
    <div className="stack">
      <div className="field"><span>How often do you drink?</span>
        <div className="chips">
          {DRINKS.map((label, i) => (
            <button type="button" key={label} className={`chip ${form.drinks === i ? "on" : ""}`}
              onClick={() => set({ drinks: i })}>{label}</button>
          ))}
        </div>
      </div>
      <div className="field"><span>Do you smoke?</span>
        <Seg options={SMOKES} value={form.smokes ?? -1} onChange={(v) => set({ smokes: v })} />
      </div>
      <LanguageFields form={form} set={set} config={config} />
    </div>
  );
}

export function InterestsFields({ form, set, config }) {
  const value = form.interests || [];
  return (
    <div className="stack">
      <Chips options={config.interests} value={value} max={8} onChange={(v) => set({ interests: v })} />
      <p className="tiny muted">Optional · {value.length}/8 picked. Your table sees what you have in common.</p>
    </div>
  );
}

export function BioFields({ form, set }) {
  return (
    <div className="stack">
      <label className="field"><span>Home city <Req /></span>
        <input className="input" maxLength={40} value={form.home_city || ""} placeholder="Where you're visiting from"
          onChange={(e) => set({ home_city: e.target.value })} />
      </label>
      <label className="field"><span>Your one-liner</span>
        <textarea className="input" maxLength={160} value={form.bio || ""} placeholder="e.g. Will travel for dumplings. Ask me about Lisbon."
          onChange={(e) => set({ bio: e.target.value })} />
        <span className="tiny muted" style={{ fontWeight: 400, marginTop: 6 }}>{(form.bio || "").length}/160</span>
      </label>
    </div>
  );
}

export function TableSees({ user }) {
  // A preview of the card your tablemates get, built from your share settings.
  const share = new Set(user.share);
  const me = { id: user.id, first_name: user.first_name };
  const bits = [share.has("age") && user.age, share.has("home_city") && user.home_city && `From ${user.home_city}`,
    share.has("languages") && (user.languages || []).join(", ")].filter(Boolean);
  return (
    <div className="preview">
      <div className="eyebrow" style={{ marginBottom: 12 }}><Icon name="eye" className="ic" /> What your table sees</div>
      <div className="row">
        <Avatar person={me} size={52} />
        <div className="grow">
          <h3>{user.first_name}</h3>
          <p className="small muted">{bits.join(" · ") || "Just your first name"}</p>
        </div>
      </div>
      {share.has("bio") && user.bio && <p className="serif italic" style={{ marginTop: 12 }}>“{user.bio}”</p>}
      {share.has("interests") && user.interests.length > 0 && (
        <div className="chips" style={{ marginTop: 12 }}>
          {user.interests.map((i) => <span key={i} className="pill">{i}</span>)}
        </div>
      )}
    </div>
  );
}

export function SocialFields({ form, set }) {
  return (
    <div className="stack">
      <label className="field"><span><Icon name="insta" className="ic" /> Instagram</span>
        <input className="input" value={form.instagram || ""} placeholder="@username" autoCapitalize="none" autoCorrect="off"
          onChange={(e) => set({ instagram: e.target.value })} />
      </label>
      <label className="field"><span><Icon name="fb" className="ic" /> Facebook</span>
        <input className="input" value={form.facebook || ""} placeholder="username or profile link" autoCapitalize="none" autoCorrect="off"
          onChange={(e) => set({ facebook: e.target.value })} />
      </label>
      <p className="tiny muted">Optional. Never on your profile. At the end of the night you pick who you'd like to stay in touch with; only people who pick you back see these.</p>
    </div>
  );
}

export function Socials({ person, light = false }) {
  if (!person.instagram && !person.facebook) return null;
  const color = light ? "var(--accent)" : "var(--accent-2)";
  return (
    <div className="socials row wrap" style={{ gap: 14, justifyContent: "center" }}>
      {person.instagram && <a href={`https://instagram.com/${person.instagram}`} target="_blank" rel="noreferrer" style={{ color }}>
        <Icon name="insta" className="ic" />@{person.instagram}</a>}
      {person.facebook && <a href={`https://facebook.com/${person.facebook}`} target="_blank" rel="noreferrer" style={{ color }}>
        <Icon name="fb" className="ic" />{person.facebook}</a>}
    </div>
  );
}

const PLAN_EMOJI = { classic: "🍷", bars: "🍸", foodie: "🥟", sober: "🍵" };

export function AgeRange({ lo, hi, onChange }) {
  const MIN = 21, MAX = 80;
  const pct = (v) => ((v - MIN) / (MAX - MIN)) * 100;
  return (
    <div>
      <div className="row between"><span className="range-label">{lo} – {hi >= MAX ? `${MAX}+` : hi}</span>
        <span className="small muted">years old</span></div>
      <div className="range">
        <div className="track"><div className="fill" style={{ left: `${pct(lo)}%`, width: `${pct(Math.min(hi, MAX)) - pct(lo)}%` }} /></div>
        <input type="range" min={MIN} max={MAX} value={lo} aria-label="Youngest"
          onChange={(e) => onChange(Math.min(Number(e.target.value), hi - 4), hi)} />
        <input type="range" min={MIN} max={MAX} value={Math.min(hi, MAX)} aria-label="Oldest"
          onChange={(e) => { const v = Number(e.target.value); onChange(lo, Math.max(v === MAX ? 99 : v, lo + 4)); }} />
      </div>
    </div>
  );
}

export function NightFields({ form, set, config }) {
  return (
    <div className="stack">
      <div className="field"><span>What would you like to do?</span>
        <div className="plans">
          {config.plans.map((p) => (
            <button type="button" key={p.id} className={`plan ${form.plan === p.id ? "on" : ""}`} onClick={() => set({ plan: p.id })}>
              <span className="emoji">{PLAN_EMOJI[p.id]}</span><b>{p.name}</b><span>{p.blurb}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="field"><span>Who you'd like at your table</span>
        <AgeRange lo={Math.max(form.age_min ?? 21, 21)} hi={form.age_max ?? 99} onChange={(age_min, age_max) => set({ age_min, age_max })} />
        <p className="tiny muted" style={{ marginTop: 6 }}>We only seat you with people in your range, who also have you in theirs.</p>
      </div>
    </div>
  );
}
