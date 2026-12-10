import { useEffect, useState } from "react";
import { api } from "./api.js";

const cache = {}; // one fetch per app load (with and without news)

export function useDiscover(news = true) {
  const key = news ? "news" : "photos";
  const [data, setData] = useState(cache[key] || null);
  useEffect(() => {
    if (cache[key]) return;
    api(`/discover?news=${news ? 1 : 0}&n=8`).then((d) => { cache[key] = d; setData(d); })
      .catch(() => setData({ photos: [], headlines: [] }));
  }, [key, news]);
  return data;
}

// Every photo carries its author, license and a link to its source page.
export function Credit({ photo, note }) {
  return (
    <p className="credit">
      {note && <>{note} · </>}
      Photo: <a href={photo.source} target="_blank" rel="noreferrer">{photo.author}</a>
      {" "}·{" "}
      {photo.license_url ? <a href={photo.license_url} target="_blank" rel="noreferrer">{photo.license}</a> : photo.license}
      , via Wikimedia Commons
    </p>
  );
}

export function StopPhoto({ photo, cuisine }) {
  const [ok, setOk] = useState(true);
  if (!photo || !ok) return null;
  return (
    <figure className="stop-photo">
      <img src={photo.src} alt={`Example of ${cuisine || "the"} food`} loading="lazy" onError={() => setOk(false)} />
      <Credit photo={photo} note={`Example photo (${photo.caption}), not this restaurant`} />
    </figure>
  );
}

function ago(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function Discover() {
  const data = useDiscover(true);
  if (!data || (!data.photos.length && !data.headlines.length)) return null;
  return (
    <>
      {data.photos.length > 0 && (
        <div className="card stack discover">
          <span className="eyebrow">Eat like a New Yorker</span>
          <p className="small muted">Iconic places and bites to try while you're in town.</p>
          <div className="photo-row">
            {data.photos.map((p) => (
              <figure key={p.key} className="photo-tile">
                <img src={p.src} alt={p.caption} loading="lazy" />
                <figcaption>{p.caption}</figcaption>
                <Credit photo={p} />
              </figure>
            ))}
          </div>
        </div>
      )}
      {data.headlines.length > 0 && (
        <div className="card stack discover">
          <span className="eyebrow">Food news from Eater NY</span>
          <ul className="news">
            {data.headlines.slice(0, 5).map((h) => (
              <li key={h.url}>
                <a href={h.url} target="_blank" rel="noreferrer">
                  <b>{h.title}</b>
                  <span className="tiny muted">{h.author ? `${h.author} · ` : ""}{ago(h.published)} · {h.source} ↗</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="tiny muted">Headlines link to the full stories on ny.eater.com. MESA isn't affiliated with Eater.</p>
        </div>
      )}
    </>
  );
}
