import React, { useState } from "react";
// Fit a TF-IDF index to the visible directory or supplier profiles. Query expansion
// bridges common French, English and Arabic material labels.
const groups = [
  [
    "plastic",
    "plastique",
    "بلاستيك",
    "pet",
    "hdpe",
    "pehd",
    "bottles",
    "bouteilles",
    "قوارير",
  ],
  ["cardboard", "carton", "كرتون"],
  ["paper", "papier", "ورق"],
  ["glass", "verre", "زجاج"],
  ["steel", "iron", "acier", "fer", "ferraille", "حديد", "ferrous"],
  ["aluminum", "aluminium", "ألمنيوم"],
  ["copper", "cuivre", "نحاس"],
];
function terms(s) {
  let tokens =
    (s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/non[- ]ferrous/g, "nonferrous")
      .match(/[\p{L}\d]+/gu) || [];
  return tokens.map((t) => groups.find((g) => g.includes(t))?.[0] || t);
}
export function rankByMaterial(rows, query) {
  if (!query.trim()) return rows;
  const docs = rows.map((r) => terms(r.material)),
    df = new Map();
  for (let doc of docs)
    for (let t of new Set(doc)) df.set(t, (df.get(t) || 0) + 1);
  function vector(tokens) {
    const v = new Map();
    for (let t of tokens) v.set(t, (v.get(t) || 0) + 1);
    for (let [t, n] of v)
      v.set(
        t,
        (1 + Math.log(n)) *
          (1 + Math.log((1 + rows.length) / (1 + (df.get(t) || 0)))),
      );
    let length = Math.hypot(...v.values());
    for (let [t, n] of v) v.set(t, n / length);
    return v;
  }
  const q = vector(terms(query));
  return rows
    .map((r, i) => {
      let score = 0;
      for (let [t, w] of vector(docs[i])) score += w * (q.get(t) || 0);
      return { ...r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => Number(!!b.local) - Number(!!a.local) || b.score - a.score);
}
export function Suppliers({ s, info, form }) {
  let names = (ids) =>
    (ids || [])
      .map((id) => s.materials.find((m) => m.id === id)?.name)
      .filter(Boolean)
      .join(" ");
  const [query, set] = useState(
    names(info.needs?.length ? info.needs : info.preferences) || "PET",
  );
  const rows = s.collectors
    .filter((c) => s.users.some((u) => u.id === c.owner && !u.disabled))
    .map((c) => {
      const r = s.regions.find((r) => r.owner === c.owner)?.info;
      return {
        ...c,
        material: names(c.preferences),
        area: r?.wilaya,
        local:
          !!r?.wilaya && r.wilaya.toLowerCase() === info.wilaya?.toLowerCase(),
      };
    });
  const ranked = rankByMaterial(rows, query);
  return (
    <article className="local">
      <small>Industry · Supplier matching</small>
      <h2>Which collectors handle your materials?</h2>
      <label>
        Materials to source
        <input
          value={query}
          onChange={(e) => set(e.target.value)}
          placeholder="PET, carton, verre"
        />
      </label>
      <p>
        Matches material terms in collector profiles. Same wilaya first, then
        TF-IDF similarity. Confirm grade and stock directly.
      </p>
      {!ranked.length && <p>No matching collector profile yet.</p>}
      {ranked.slice(0, 4).map((c) => (
        <section key={c.id}>
          <b>
            {s.users.find((u) => u.id === c.owner)?.name} ·{" "}
            {c.area || "Region unknown"}
          </b>
          <p>
            {c.material} · {c.bio}
          </p>
          <details>
            <summary>Contact collector</summary>
            {form(
              "direct",
              "Send message",
              <label>
                Message
                <input name="body" required />
              </label>,
              c.owner,
            )}
          </details>
        </section>
      ))}
    </article>
  );
}
