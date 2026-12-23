import React, { useState } from "react";
import {
  LocateFixed,
  MapPin,
  Phone,
  Calculator,
  Factory,
  Truck,
  ChartColumn,
} from "lucide-react";
import "./local.css";
import { rankByMaterial } from "./localai";
const composition =
  "https://e-biblio.univ-mosta.dz/bitstreams/43171fa9-7b48-45d6-a2b0-5ca8304ebe62/download#page=40";
const rates =
  "https://dspace.ummto.dz/server/api/core/bitstreams/cf30bc3b-a865-4774-a92c-711d28169ccf/content#page=74";
const pet =
  "https://www.calec-dz.org/wp-content/uploads/2023/04/Mr-A.ZELMATI-31-01-2023.pdf#page=26";
const types = ["Plastic", "Paper & cardboard", "Metals", "Glass"];
const places = {
  Alger: [16.4, 13.4, 1.7, 1.7],
  Oran: [24.9, 7.2, 1.7, 1.7],
  Sétif: [9.65, 12.2, 1.75, 1.25],
  "Tizi Ouzou": [12, 13.5, 1.4, 1.3],
  Batna: [10.9, 17.7, 1.8, 1.8],
  Djelfa: [2.4, 8.44, 1.9, 2.06],
  Blida: [16.51, 10.65, 2.52, 0.86],
  Chlef: [12.7, 13.2, 0.6, 1.9],
  "M'Sila": [15.6, 10.7, 2.7, 1],
};
const prices = {
  PET: [25, 35],
  Cardboard: [10, 15],
  Paper: [10, 15],
  Aluminum: [100, 130],
  "Scrap iron": [50, 70],
  Glass: [5, 8],
};
const alias = {
  algiers: "alger",
  الجزائر: "alger",
  البليدة: "blida",
  وهران: "oran",
  سطيف: "setif",
  تيزيوزو: "tiziouzou",
  المسيلة: "msila",
  الجلفة: "djelfa",
  الشلف: "chlef",
  باتنة: "batna",
};
function norm(v) {
  let a = (v || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9\u0600-\u06ff]/g, "");
  return alias[a] || a;
}
const same = (x, y) => !!norm(x) && norm(x) === norm(y);
const fmt = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
function source(url, txt) {
  return (
    <a className="source" href={url} rel="noopener noreferrer" target="_blank">
      {txt} ↗
    </a>
  );
}
function today() {
  let d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function ReportForm({ form, Photo, info }) {
  let [location, set] = useState(""),
    [status, msg] = useState("");
  function locate() {
    if (!navigator.geolocation)
      return msg("GPS unavailable. Type a location instead.");
    msg("Locating…");
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        set(c.latitude.toFixed(6) + ", " + c.longitude.toFixed(6));
        msg(
          "GPS accuracy about " +
            Math.round(c.accuracy) +
            " m. Check or edit before publishing.",
        );
      },
      () => msg("Could not locate you. Enter a street or landmark manually."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }
  return (
    <article className="quick">
      <small>Contributor / New report</small>
      <h2>Where is the waste?</h2>
      <p>
        Publish a site for local collectors to assess. You can review their
        offers before agreeing.
      </p>
      {form(
        "site",
        "Publish report",
        <>
          <label>
            Report type
            <select name="purpose">
              <option>Available waste</option>
              <option>Polluted area</option>
            </select>
          </label>
          <div className="filters">
            <label>
              Wilaya
              <input
                name="wilaya"
                required
                minLength="2"
                defaultValue={info.wilaya}
              />
            </label>
            <label>
              Commune
              <input
                name="commune"
                required
                minLength="2"
                defaultValue={info.commune}
              />
            </label>
          </div>
          <label>
            Location
            <input
              required
              name="location"
              placeholder="Street, landmark or GPS coordinates"
              value={location}
              onChange={(e) => set(e.target.value)}
              minLength="2"
              maxLength="120"
            />
          </label>
          <button type="button" className="light" onClick={locate}>
            <LocateFixed size={16} />
            Use my location
          </button>
          <p role="status">{status}</p>
          <label>
            Date observed
            <input
              required
              name="preferred"
              type="date"
              max={today()}
              defaultValue={today()}
            />
          </label>
          <Photo />
          <p>
            Signed-in users can see the photo. Your exact location is shared
            with the accepted collector and administrators. Avoid personal
            details in the photo.
          </p>
        </>,
      )}
    </article>
  );
}
export function Nearby({ s, info, form, nav }) {
  const [all, more] = useState(false),
    [query, setQuery] = useState("");
  if (!info.wilaya)
    return (
      <article>
        <h3>Find local industry contacts</h3>
        <button onClick={() => nav("/Profile")}>
          Set your wilaya and commune
        </button>
      </article>
    );
  const candidates = [
    ...s.regions
      .filter((r) =>
        s.users.some(
          (u) => u.id === r.owner && u.role === "industry" && !u.disabled,
        ),
      )
      .map((r) => ({
        ...r.info,
        owner: r.owner,
        company: s.industries.find((x) => x.owner === r.owner)?.company,
        material: r.info.preferences
          ?.map((id) => s.materials.find((m) => m.id === id)?.name)
          .join(", "),
        validation_status: r.verified
          ? "Platform verified"
          : "Unverified industry account",
        facility_type: r.info.sector,
      })),
    ...s.orgs.filter((o) => o.operation !== "Inactive"),
  ]
    .filter((o) => same(o.wilaya, info.wilaya))
    .map((o) => ({ ...o, local: same(o.commune, info.commune) }))
    .sort(
      (a, b) =>
        Number(b.local) - Number(a.local) ||
        Number(!!b.owner) - Number(!!a.owner) ||
        Number(!!b.contact) - Number(!!a.contact),
    );
  const rows = rankByMaterial(candidates, query);
  return (
    <div className="local">
      <h2>
        <Factory />
        Industry & recovery contacts
      </h2>
      <p>
        {info.commune} · {info.wilaya} · {rows.length} matches. Same commune
        first, then wilaya. Confirm activity and acceptance directly.
      </p>
      <label>
        Find a local contact by material
        <input
          placeholder="Try PET, plastique or carton"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            more(false);
          }}
        />
      </label>
      <p>
        Material suggestions use TF-IDF similarity and related terms. Check the
        exact type with each contact.
      </p>
      {rows.length === 0 && (
        <p>
          No matching record here yet. Search the national directory for other
          regions.
        </p>
      )}
      <div className="cols">
        {rows.slice(0, all ? undefined : 2).map((o, i) => (
          <article key={i}>
            <small>
              {o.local ? "Same commune" : "Same wilaya"} · {o.facility_type}
            </small>
            <h3>{o.company}</h3>
            <p>
              {o.commune || o.wilaya} · {o.material || "Materials unknown"}
            </p>
            {o.description}
            <p>{o.validation_status}</p>
            {o.owner ? (
              <details>
                <summary>Message industry</summary>
                {form(
                  "direct",
                  "Send message",
                  <label>
                    Message
                    <input name="body" required maxLength="600" />
                  </label>,
                  o.owner,
                )}
              </details>
            ) : (
              <>
                {o.contact ? (
                  <a
                    className="source"
                    href={
                      "tel:" +
                      o.contact.split(/[;,/]/)[0].replace(/[^+0-9]/g, "")
                    }
                  >
                    <Phone size={16} />
                    {o.contact}
                  </a>
                ) : (
                  "Contact not available"
                )}
                <p>{o.source}</p>
              </>
            )}
          </article>
        ))}
      </div>
      {rows.length > 2 && (
        <button className="light" onClick={() => more(!all)}>
          {all ? "Show fewer" : "Show all local contacts"}
        </button>
      )}
      <button className="light" onClick={() => nav("/Directory")}>
        National directory ↗
      </button>
    </div>
  );
}
function Regional({ s, info, wilaya,select }) {
  const local = Object.keys(places).find((k) => same(k, wilaya));
  let values = places[local] || [15.31, 6.76, 1.72, 1.04];
  const sorted = types
    .map((name, i) => ({ name, value: values[i] }))
    .sort((a, b) => b.value - a.value);
  let live = s.listings
    .filter(
      (l) =>
        same(l.terms.wilaya, wilaya) &&
        ["Published", "Under negotiation"].includes(l.status) &&
        l.kind !== "Demand",
    )
    .flatMap((l) => l.estimate.lines);
  let kg = {};
  live.forEach((x) => (kg[x.name] = (kg[x.name] || 0) + x.kg));
  return (
    <article>
      <small>Regional outlook · Household waste</small>
      <h2>What might I find?</h2>
      <label>
        Explore a wilaya
        <select value={wilaya} onChange={(e) => select(e.target.value)}>
          {[
            ...new Set([info.wilaya, ...Object.keys(places)].filter(Boolean)),
          ].map((w) => (
            <option key={w}>{w}</option>
          ))}
        </select>
      </label>
      <p>
        {local
          ? local + " · Historical composition by weight"
          : "No regional sample. Showing Algeria’s national reference only."}
      </p>
      <h3>{sorted[0].name} leads these four groups</h3>
      {sorted.map((x) => (
        <div className="mix" key={x.name}>
          <span>{x.name}</span>
          <progress value={x.value} max={25} />
          <b>{x.value}%</b>
        </div>
      ))}
      <p>
        Shares of all household waste. This cannot establish the contents of an
        individual site.
      </p>
      {local
        ? source(composition, "Mostaganem University · Table 3, 2021")
        : source(
            "https://datacatalog.worldbank.org/infrastructure-data/search/dataset/0039597/what-a-waste-global-database",
            "World Bank · What a Waste 3.0",
          )}
      <section>
        <small>
          {s.demo ? "Demo listings" : "Open listings"} · {wilaya}
        </small>
        <p>
          {live.length
            ? Object.entries(kg)
                .sort((a, b) => b[1] - a[1])
                .map(([k, v]) => k + " " + fmt(v) + " kg")
                .join(" · ")
            : "No quantified listings in this wilaya yet."}
        </p>
      </section>
    </article>
  );
}
function CalculatorPanel({ s, info, api }) {
  let [m, mat] = useState("PET"),
    [units, mode] = useState("bottles"),
    [v, set] = useState({
      amount: 100,
      rate: "",
      expense: 0,
      speed: 100,
      travel: 0,
    }),
    [out, result] = useState("");
  let bottles = m === "PET" && units === "bottles",
    kg = bottles ? v.amount * 0.03 : +v.amount;
  let [lo, hi] = v.rate === "" ? prices[m] : [+v.rate, +v.rate];
  let range = (a, b) => fmt(a) + (a === b ? "" : " – " + fmt(b)) + " DZD";
  function number(k, label) {
    return (
      <label>
        {label}
        <input
          type="number"
          min={k === "speed" || k === "amount" ? 0.01 : 0}
          step={bottles && k === "amount" ? 1 : "any"}
          value={v[k]}
          placeholder={k === "rate" ? "Use 2023 range" : ""}
          onChange={(e) => {
            set({ ...v, [k]: e.target.value });
            result("");
          }}
        />
      </label>
    );
  }
  async function predict() {
    try {
      let id = s.materials.find(
        (x) => x.name === (m === "Scrap iron" ? "Iron" : m),
      )?.id;
      let r = await api(
        "local-estimate?" +
          new URLSearchParams({ material: id, kg, wilaya: info.wilaya }),
      );
      result(
        r.demo
          ? "Local prediction disabled for demo activity. Five comparable non-demo pickups are needed."
          : r.estimate
            ? "Nearest five similar pickups · " +
              r.estimate.payout +
              " DZD payout, " +
              r.estimate.expense +
              " DZD costs, " +
              r.estimate.minutes +
              " min."
            : r.n + " comparable pickups. Five needed for a local prediction.",
      );
    } catch (e) {
      result(e.message);
    }
  }
  const usable =
    kg > 0 &&
    (!bottles || Number.isInteger(+v.amount)) &&
    v.speed > 0 &&
    v.expense !== "" &&
    v.travel !== "" &&
    Math.min(+v.expense, +v.travel, +v.rate) >= 0;
  return (
    <article>
      <small>Optional planning tool · separate from reports</small>
      <h2>
        {s.me.role === "industry" ? "Purchase budget" : "What could I earn?"}
      </h2>
      <p>Try the example or enter your measured weight and actual costs.</p>
      <div className="filters">
        <label>
          Material
          <select
            value={m}
            onChange={(e) => {
              mat(e.target.value);
              mode("kg");
              result("");
              set({ ...v, amount: "", rate: "" });
            }}
          >
            {Object.keys(prices).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        {m === "PET" && (
          <label>
            Measure by
            <select
              value={units}
              onChange={(e) => {
                mode(e.target.value);
                result("");
                set({ ...v, amount: "" });
              }}
            >
              <option value="bottles">1.5 L bottles</option>
              <option value="kg">Weighed kg</option>
            </select>
          </label>
        )}
        {number("amount", bottles ? "Empty bottles" : "Weight in kg")}
        {number("rate", "Buyer quote DZD/kg (optional)")}
        {number("expense", "Your expenses DZD")}
        {number("speed", "Handling kg/hour")}
        {number("travel", "Travel minutes")}
      </div>
      {usable ? (
        <>
          <p>
            {fmt(kg)} kg × {lo}
            {lo !== hi ? "–" + hi : ""} DZD/kg ·{" "}
            {v.rate === "" ? "2023 reference" : "your quote"}
          </p>
          <div className="figures">
            <div>
              {s.me.role === "industry" ? "Purchase" : "Gross resale"}
              <b>{range(kg * lo, kg * hi)}</b>
            </div>
            <div>
              {s.me.role === "industry" ? "Including costs" : "After expenses"}
              <b>
                {s.me.role === "industry"
                  ? range(kg * lo + +v.expense, kg * hi + +v.expense)
                  : range(kg * lo - v.expense, kg * hi - v.expense)}
              </b>
            </div>
            <div>
              Time<b>{Math.ceil((kg / v.speed) * 60 + +v.travel)} min</b>
            </div>
          </div>
        </>
      ) : (
        <p>
          Enter a positive quantity and handling speed, and nonnegative costs
          and travel time.
        </p>
      )}
      <p>
        Historical resale ranges are not current buyer offers. Default count,
        handling speed, zero costs and travel are editable examples. A
        collector’s offer determines your payout.
      </p>
      {bottles && (
        <p>
          {source(pet, "PET reference · about 30 g per empty 1.5 L bottle")}
        </p>
      )}
      {source(rates, "UMMTO · 2023 resale ranges, Table 16")}
      {s.me.role === "contributor" && info.wilaya && usable && (
        <div>
          <button type="button" onClick={predict}>
            Check local pickup history
          </button>
          <p>{out}</p>
        </div>
      )}
    </article>
  );
}
export function Outlook({ s, info, api }) {
 const [wilaya,select]=useState(info.wilaya||"Blida");
  return (
    <div className="local cols">
      <Regional {...{s,info,wilaya,select}}/>
      <CalculatorPanel key={wilaya} {...{s,info:{...info,wilaya},api}}/>
    </div>
  );
}

export function Example({ role, nav }) {
  const tips = {
    contributor: [
      "Report empty bottles",
      "In Blida, a resident spots empty bottles and shares a location and photo. A collector can assess the load and quote a pickup.",
      "Report a site",
      "Publish",
    ],
    collector: [
      "Quote a pickup",
      "A collector checks a Blida report, counts 100 empty 1.5 L PET bottles and estimates about 3 kg. They quote the owner a payout and time.",
      "Find reports",
      "Marketplace",
    ],
    industry: [
      "Source PET locally",
      "A Blida buyer compares PET supplies with its needs and posts a purchase request. The buyer confirms grade and weight on arrival.",
      "Post a requirement",
      "Publish",
    ],
  };
  let [title, text, cta, page] = tips[role];
  return (
    <details className="example">
      <summary>Example · {title}</summary>
      <p>{text}</p>
      <p>
        Illustration only · 100 × 30 g ≈ 3 kg. The 2023 PET resale range implies
        75–105 DZD gross before costs. This is not an executed trade.
      </p>
      <button onClick={() => nav("/" + page)}>{cta}</button>
    </details>
  );
}
export function OfferInfo({ s, o }) {
  let a = s.assessments.find((x) => x.offer === o.id);
  return a ? (
    <div className="demo">
      {s.materials.find((m) => m.id === a.material)?.name} · Estimated
      contributor cost {fmt(a.expense)} DZD · {a.minutes} min
      <br />
      <b>Estimated contributor net {fmt(o.amount - a.expense)} DZD</b>
    </div>
  ) : null;
}
export function LocalQuote({ s }) {
  return (
    <>
      <p>
        Confirm material and estimated weight with the owner first. Do not bid
        on unidentified or restricted waste.
      </p>
      <label>
        Assessed material
        <select name="siteMaterial" required defaultValue="">
          <option disabled value="">
            Select ordinary recyclables
          </option>
          {s.materials
            .filter(
              (m) =>
                m.active &&
                [
                  "Plastic",
                  "PET",
                  "HDPE",
                  "Cardboard",
                  "Paper",
                  "Steel",
                  "Iron",
                  "Aluminum",
                  "Copper",
                  "Glass",
                ].includes(m.name),
            )
            .map((m) => (
              <option value={m.id} key={m.id}>
                {m.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        Estimated contributor expenses (DZD)
        <input name="siteExpense" required type="number" min="0" step=".01" />
      </label>
      <label>
        Estimated contributor time (minutes)
        <input name="siteMinutes" required type="number" min="1" />
      </label>
    </>
  );
}
