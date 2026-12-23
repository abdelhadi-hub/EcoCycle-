import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  ArrowUpRight,
  MapPin,
  Factory,
  Recycle,
  Truck,
  PackageOpen,
} from "lucide-react";
const missing = "Not available";
const show = (v) => (v && v !== "Not specified" ? v : missing);
const norm = (v) =>
  String(v || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const same = (a, b) => a && b && norm(a) === norm(b);
const unique = (a) => [...new Set(a.filter(Boolean))].sort();
const grade = { Clean: "A", Mixed: "B", Damaged: "C" };
export function field(k, title, val = "", type = "text", required = true) {
  return (
    <label>
      {title}
      <input
        name={k}
        defaultValue={val}
        type={type}
        required={required}
        step="any"
        min={type === "number" ? 0 : undefined}
      />
    </label>
  );
}
function choice(k, label, list, val) {
  return (
    <label>
      {label}
      <select name={k} defaultValue={val} required>
        {list.map((x) =>
          typeof x === "string" ? (
            <option key={x}>{x}</option>
          ) : (
            <option key={x[0]} value={x[0]}>
              {x[1]}
            </option>
          ),
        )}
      </select>
    </label>
  );
}
function checks(materials, ids = [], key = "preferences") {
  return (
    <div className="checks">
      {materials.map((m) => (
        <label key={m.id}>
          <input
            type="checkbox"
            name={key}
            value={m.id}
            defaultChecked={ids.includes(m.id)}
          />
          {m.name}
        </label>
      ))}
    </div>
  );
}
export function Profile({ s, signup = false }) {
  let [role, set] = useState(signup ? "contributor" : s.me.role),
    pro = role !== "contributor",
    industry = role === "industry",
    r = s.regions?.find((x) => x.owner === s.me.id),
    v = r?.info || {},
    prefs = s.collectors?.find((x) => x.owner === s.me.id)?.preferences;
  return (
    <>
      {signup && (
        <label>
          Choose an account
          <select
            name="role"
            value={role}
            onChange={(e) => set(e.target.value)}
          >
            <option value="contributor">Visitor / Contributor</option>
            <option value="collector">Collector / Worker</option>
            <option value="industry">Industry</option>
          </select>
        </label>
      )}
      <div key={role}>
        <div className="filters">
          {field(
            "name",
            industry ? "Account name" : "Full name or organization",
            s.me?.name,
          )}
          {field(
            "phone",
            pro ? "Phone" : "Phone (optional)",
            v.phone,
            "tel",
            pro,
          )}
          {field("wilaya", "Wilaya", v.wilaya)}
          {field("commune", "Commune", v.commune)}
          {pro && (
            <>
              {field(
                "address",
                industry ? "Business address" : "Service area",
                v.address,
              )}
              {!industry &&
                field(
                  "nearby",
                  "Nearby communes served (comma separated)",
                  v.nearby,
                  "text",
                  false,
                )}
              {field(
                "capacity",
                "Capacity kg (optional)",
                v.capacity,
                "number",
                false,
              )}
              {field(
                "notes",
                "Profile notes (optional)",
                v.notes,
                "text",
                false,
              )}
            </>
          )}
          {industry && (
            <>
              {field("company", "Company name", v.company)}
              {field("responsible", "Responsible person", v.responsible)}
              {field("sector", "Industry type", v.sector)}
              {field("description", "Company description", v.description)}
            </>
          )}
        </div>
        {pro && (
          <>
            <h3>{industry ? "Accepted materials" : "Preferred materials"}</h3>
            {checks(s.materials, v.preferences || prefs)}
            <p>Special handling materials are directory-only.</p>
          </>
        )}
        {industry && (
          <>
            <h3>Purchase needs</h3>
            {checks(s.materials, v.needs, "needs")}
            <p>
              {r?.verified
                ? "Verified by platform admin"
                : "Unverified · profile edits require review"}
            </p>
          </>
        )}
      </div>
    </>
  );
}
export function Ads({ s, placement }) {
  return s.campaigns
    .filter((x) => x.active && x.info.placement === placement)
    .map(({ id, info: x }) => (
      <a
        className="advert"
        key={id}
        href={x.url}
        target="_blank"
        rel="noreferrer"
      >
        {x.photo && <img src={"/api/image/" + x.photo} />}
        <small>Sponsored</small>
        {x.advertiser} ↗
      </a>
    ));
}
export function Directory({ s, form, admin }) {
  const [q, set] = useState({}),
    [id, open] = useState(null);
  let o = s.orgs.find((x) => x.id === id);
  if (o)
    return (
      <article>
        <button className="light" onClick={() => open(null)}>
          ← All organizations
        </button>
        <h1>{o.company}</h1>
        <p>
          {o.facility_type} · {o.wilaya}
        </p>
        <strong>{o.validation_status || missing}</strong>
        {[
          "material",
          "commune",
          "address",
          "contact",
          "accepted_conditions",
          "capacity",
          "buying_price_dzd_kg",
          "source",
          "verified",
          "operation",
          "review",
        ].map((k) => (
          <section key={k}>
            <small>
              {k === "verified"
                ? "Last admin verification"
                : k.replaceAll("_", " ")}
            </small>
            <div>{show(o[k])}</div>
          </section>
        ))}
        <details>
          <summary>Original record</summary>
          {Object.entries(o.original).map(([k, v]) => (
            <p key={k}>
              {k} · {show(v)}
            </p>
          ))}
        </details>
        {admin &&
          form(
            "organization",
            "Save review",
            <div className="filters">
              {[
                "company",
                "wilaya",
                "commune",
                "facility_type",
                "material",
                "address",
                "contact",
                "accepted_conditions",
                "capacity",
                "review",
              ].map((k) => (
                <div key={k}>
                  {field(
                    k,
                    k,
                    o[k],
                    k === "capacity" ? "number" : "text",
                    false,
                  )}
                </div>
              ))}
              {choice(
                "operation",
                "Operational status",
                ["Unknown", "Active", "Inactive"],
                o.operation,
              )}
              {choice(
                "grade",
                "Minimum grade",
                ["Unknown", "A", "B", "C"],
                o.grade,
              )}
              {choice(
                "verified",
                "Verified by admin",
                ["No", "Yes"],
                o.verified ? "Yes" : "No",
              )}
            </div>,
            o.id,
          )}
      </article>
    );
  let rows = s.orgs.filter((o) =>
    Object.entries(q).every(
      ([k, v]) =>
        !v ||
        (k === "company" || k === "material" || k === "commune"
          ? norm(o[k]).includes(norm(v))
          : o[k] === v),
    ),
  );
  return (
    <>
      <h2>Recycling Directory</h2>
      <p>
        {rows.length} organizations · Official list entries still require
        confirmation of current operations.
      </p>
      <article className="filters">
        {[
          "company",
          "material",
          "wilaya",
          "commune",
          "facility_type",
          "validation_status",
        ].map((k) => {
          let props = {
            value: q[k] || "",
            onChange: (e) => set({ ...q, [k]: e.target.value }),
          };
          return (
            <label key={k}>
              {k.replaceAll("_", " ")}
              {["company", "material", "commune"].includes(k) ? (
                <input {...props} />
              ) : (
                <select {...props}>
                  <option value="">All</option>
                  {unique(s.orgs.map((o) => o[k])).map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              )}
            </label>
          );
        })}
        <button onClick={() => set({})}>Clear filters</button>
      </article>
      <div className="cols">
        {rows.map((o) => (
          <article key={o.id}>
            <small>
              {o.wilaya} · {o.facility_type}
            </small>
            <h3>{o.company}</h3>
            {o.material}
            <p>{show(o.validation_status)}</p>
            <button
              onClick={() => {
                open(o.id);
                window.scrollTo(0, 0);
              }}
            >
              View record ↗
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
export function Public({ s, logo, route, auth }) {
  const join = (
    <button onClick={() => auth(true)}>
      Explore demo <ArrowUpRight size={16} />
    </button>
  );
  return (
    <div className="public">
      <div className="top">
        <NavLink to="/">{logo}</NavLink>
        {[
          "Home",
          "How It Works",
          "Marketplace",
          "Recycling Directory",
          "About Us",
        ].map((x) => (
          <NavLink
            key={x}
            to={x === "Home" ? "/" : "/" + x.replaceAll(" ", "")}
          >
            {x}
          </NavLink>
        ))}
        <div>
          <button className="light" onClick={() => auth(false)}>
            Demo roles
          </button>
          {join}
        </div>
      </div>
      {!s ? (
        <p>Loading marketplace…</p>
      ) : (
        <main>
          {route === "RecyclingDirectory" ? (
            <Directory s={s} />
          ) : (
            <>
              {!route && (
                <div className="hero">
                  <div>
                    <small>ALGERIA / RECYCLABLE MATERIALS</small>
                    <h1>
                      Turning Waste Into
                      <br />
                      <em>Economic Opportunity.</em>
                    </h1>
                    <p>
                      List a load, find a local collector or source materials
                      for your factory. Compare offers before arranging pickup.
                    </p>
                    {join}
                    <NavLink to="/Marketplace">Browse opportunities →</NavLink>
                  </div>
                  <div className="heroSide">
                    <Recycle size={112} />
                    <b>{s.orgs.length} organizations</b>
                    <span>
                      Across {unique(s.orgs.map((o) => o.wilaya)).length}{" "}
                      wilayas in the directory
                    </span>
                  </div>
                </div>
              )}
              <Ads
                s={s}
                placement={route === "Marketplace" ? "Marketplace" : "Home"}
              />
              {route !== "Marketplace" && (
                <>
                  <h2>
                    {route === "AboutUs" ? "About EcoCycle AI" : "How it works"}
                  </h2>
                  <div className="stats">
                    {[
                      [
                        MapPin,
                        "01   Citizens",
                        "Report a polluted area or list recyclable materials. Review offers and agree on pickup.",
                      ],
                      [
                        Truck,
                        "02   Collectors",
                        "Find nearby loads, estimate costs and share compatible transport.",
                      ],
                      [
                        Factory,
                        "03   Industries",
                        "Publish purchase requirements or sell surplus. Inspect weight and grade on receipt.",
                      ],
                    ].map(([Icon, h, t]) => (
                      <article key={h}>
                        <Icon />
                        <h3>{h}</h3>
                        {t}
                      </article>
                    ))}
                  </div>
                </>
              )}
              <h2>Latest opportunities</h2>
              <p>
                {s.demo
                  ? "Simulated marketplace activity · Directory sourced separately."
                  : "Open listings"}
              </p>
              <div className="cols">
                {s.listings
                  .slice(0, route === "Marketplace" ? undefined : 4)
                  .map((l) => (
                    <article key={l.id}>
                      <small>
                        {l.kind} / {l.region}
                      </small>
                      <h2>{l.title}</h2>
                      <p>
                        {l.kg == null
                          ? "Site report · assessment needed"
                          : l.materials.join(" + ") + " · " + l.kg + " kg"}
                      </p>
                      <button className="light" onClick={() => auth(false)}>
                        Open demo to respond ↗
                      </button>
                    </article>
                  ))}
              </div>
              <h2>From the national directory</h2>
              <div className="stats">
                {s.orgs
                  .filter((o) => norm(o.material).includes("plastic"))
                  .slice(0, 3)
                  .map((o) => (
                    <article key={o.id}>
                      <h3>{o.company}</h3>
                      {o.wilaya} · {o.facility_type}
                      <p>{o.validation_status}</p>
                    </article>
                  ))}
              </div>
              <NavLink to="/RecyclingDirectory">
                Explore the directory →
              </NavLink>
              <div className="banner">
                <h2>{s.demo ? "Demo activity" : "Recorded activity"}</h2>
                {s.completed} completed deals · {s.kg} kg recorded · {s.volume}{" "}
                DZD confirmed volume<div>{join}</div>
              </div>
            </>
          )}
          <footer>
            EcoCycle AI · Algeria · Contact listing owners through the
            marketplace inbox.
          </footer>
        </main>
      )}
    </div>
  );
}
export function ranked(s, rows) {
  let region = s.regions.find((r) => r.owner === s.me.id)?.info || {},
    prefs =
      s.me.role === "industry"
        ? [...(region.needs || []), ...(region.preferences || [])]
        : region.preferences ||
          s.collectors.find((c) => c.owner === s.me.id)?.preferences ||
          [];
  let history = s.listings
    .filter((l) =>
      s.offers.some(
        (o) =>
          o.bidder === s.me.id && o.listing === l.id && o.status === "Accepted",
      ),
    )
    .flatMap((l) => l.terms.items.map((x) => x.material));
  return rows
    .filter(
      (l) =>
        l.owner !== s.me.id && !s.dismissals.some((x) => x.listing === l.id),
    )
    .map((l) => {
      let t = l.terms,
        e = l.estimate,
        why = [],
        score = 0;
      function boost(ok, n, reason) {
        if (ok) {
          score += n;
          why.push(reason);
        }
      }
      let local = same(region.wilaya, t.wilaya || l.location);
      boost(local, 35, "same wilaya");
      let nearby =
        local && region.nearby?.split(",").some((x) => same(x, t.commune));
      boost(nearby, 15, "served commune");
      boost(
        t.distance > 0 && t.distance <= 20,
        3,
        "short declared route (≤20 km)",
      );
      boost(local && same(t.commune, region.commune), 32, "same commune");
      let match = e.lines.filter((x) => prefs.includes(x.material));
      boost(match.length, 45, "matches " + match.map((x) => x.name).join(", "));
      boost(
        e.kg != null && region.capacity && region.capacity >= e.kg,
        15,
        "fits capacity",
      );
      boost(
        history.length >= 2 &&
          t.items.some((x) => history.includes(x.material)),
        10,
        "previously accepted material",
      );
      boost(
        t.items.length > 0 && t.items.every((x) => x.quality === "Clean"),
        6,
        "declared grade A",
      );
      boost(e.profit > 0, 4, "positive demo estimate");
      score += Math.max(
        0,
        8 - (Date.now() - Date.parse(t.published || l.created)) / 86400000,
      );
      return {
        ...l,
        score,
        local,
        why: why.join(" · ") || "Other open listing",
      };
    })
    .sort((a, b) => b.score - a.score);
}
export function Facilities({ s, l }) {
  let rows = s.orgs
    .filter(
      (o) =>
        o.operation !== "Inactive" &&
        !/producer\/distributor/i.test(o.facility_type) &&
        (!o.capacity || Number(o.capacity) >= l.estimate.kg) &&
        l.estimate.lines.every((x) => {
          let m = norm(o.material),
            n = norm(x.name);
          return (
            (!["A", "B", "C"].includes(o.grade) ||
              grade[x.quality] <= o.grade) &&
            (m.includes(n) ||
              (["iron", "steel"].includes(n) &&
                m.replaceAll("non-ferrous", "").includes("ferrous")) ||
              (["copper", "aluminum"].includes(n) && m.includes("non-ferrous")))
          );
        }),
    )
    .sort(
      (a, b) =>
        Number(!!same(b.wilaya, l.terms.wilaya)) -
        Number(!!same(a.wilaya, l.terms.wilaya)),
    );
  return (
    <details>
      <summary>Possible destinations ({rows.length})</summary>
      <p>
        Preliminary material matches only. Confirm activity, capacity, grade,
        handling and buying terms first.
      </p>
      {rows.slice(0, 5).map((o) => (
        <section key={o.id}>
          <b>{o.company}</b> · {o.wilaya} · {o.facility_type}
          <p>
            Listed for {o.material} · {o.validation_status}
          </p>
          {show(o.contact)}
        </section>
      ))}
    </details>
  );
}

export function Logistics({ s, form, button, admin }) {
  let mat = s.materials.filter((m) =>
      [
        "Plastic",
        "PET",
        "HDPE",
        "Steel",
        "Iron",
        "Copper",
        "Aluminum",
        "Paper",
        "Glass",
        "Cardboard",
      ].includes(m.name),
    ),
    providers = s.providers.filter((p) => p.info.available === "Yes");
  function editor(p = {}) {
    let v = p.info || {};
    return (
      <details>
        <summary>{p.id ? "Edit vehicle" : "Add provider"}</summary>
        {form(
          "provider",
          "Save vehicle",
          <>
            {["company", "vehicle", "regions", "restriction", "pricing"].map(
              (k) => (
                <div key={k}>
                  {field(
                    k,
                    k === "regions" ? "Service regions (comma separated)" : k,
                    v[k],
                  )}
                </div>
              ),
            )}
            {field("capacity", "Capacity kg", v.capacity, "number")}
            {choice("verified", "Verified", ["No", "Yes"], v.verified)}
            {choice("available", "Available", ["Yes", "No"], v.available)}
            {checks(mat, v.allowed)}
          </>,
          p.id,
        )}
      </details>
    );
  }
  return (
    <>
      <Ads s={s} placement="Logistics" />
      <h2>Shared transport</h2>
      <p>
        Only identical routes, dates, materials and handling can share a
        vehicle. Restricted cargo is excluded. Quotes are entered by
        administrators on behalf of carriers.
      </p>
      {admin && editor()}
      <div className="cols">
        {s.providers.map((p) => (
          <article key={p.id}>
            <small>
              {p.info.verified === "Yes" ? "Verified" : "Unverified"} ·
              Available {p.info.available}
            </small>
            <h3>
              {p.info.company} · {p.info.vehicle}
            </h3>
            {p.info.regions} · {p.info.capacity} kg
            <p>
              {p.info.restriction} · {p.info.pricing} ·{" "}
              {mat
                .filter((m) => p.info.allowed.includes(m.id))
                .map((m) => m.name)
                .join(", ")}
            </p>
            {admin && editor(p)}
          </article>
        ))}
      </div>
      {!admin && providers.length > 0 && (
        <article>
          {form(
            "requestTrip",
            "Request transport",
            <div className="filters">
              {choice(
                "provider",
                "Carrier",
                providers.map((p) => [p.id, p.info.company]),
              )}
              {choice(
                "cargoType",
                "Material",
                mat.map((m) => [m.id, m.name]),
              )}
              {field("weight", "Load kg", "", "number")}
              {field("origin", "Origin region")}
              {field("destination", "Destination region")}
              {field("handling", "Handling requirements")}
              {field("delivery", "Delivery date", "", "date")}
              <label>
                Apply quote to estimate
                <select name="link">
                  <option value="">Standalone</option>
                  {s.listings.map((l) => (
                    <option key={l.id} value={l.id}>
                      #{l.id} {l.terms.title || l.location}
                    </option>
                  ))}
                </select>
              </label>
            </div>,
          )}
        </article>
      )}
      <div className="cols">
        {s.shipments.map((x) => {
          let loads = s.cargo.filter((c) => c.shipment === x.id),
            mine = loads.find((c) => c.owner === s.me.id),
            total = loads.reduce((a, b) => a + b.kg, 0);
          if (!admin && !mine && x.status !== "Gathering participants")
            return null;
          return (
            <article key={x.id}>
              <small>
                #{x.id} · {x.status}
              </small>
              <h3>
                {x.origin} → {x.destination}
              </h3>
              {s.providers.find((p) => p.id === x.provider).info.company} ·{" "}
              {x.delivery} · {x.handling}
              <p>
                {loads.length} loads · {total} kg{" "}
                {s.materials.find((m) => m.id === x.material).name}
              </p>
              {x.quote > 0 && (
                <>
                  Carrier {x.quote} + extras {x.extra} + coordination {x.fee}{" "}
                  DZD
                  {loads.map((c) => (
                    <p key={c.id}>
                      {c === mine
                        ? "Your share"
                        : admin
                          ? "User " + c.owner
                          : "Participant"}{" "}
                      · {c.kg}/{total} kg · {c.share} DZD{" "}
                      {c.accepted ? "✓" : ""}
                    </p>
                  ))}
                </>
              )}
              {(mine || admin) &&
                x.status === "Gathering participants" &&
                button("advance", x.id, "Ready for quotation")}
              {admin &&
                x.status === "Ready for quotation" &&
                form(
                  "quote",
                  "Issue quote",
                  <>
                    {field("quote", "Carrier DZD", "", "number")}
                    {field("extra", "Loading or pickup DZD", 0, "number")}
                  </>,
                  x.id,
                )}
              {mine &&
                !mine.accepted &&
                ["Quoted", "Awaiting confirmation"].includes(x.status) &&
                button("approveTrip", x.id, "Accept my share")}
              {admin &&
                ["Scheduled", "Loading", "In transit"].includes(x.status) &&
                button(
                  "advance",
                  x.id,
                  {
                    Scheduled: "Start loading",
                    Loading: "Dispatch",
                    "In transit": "Confirm carrier delivery",
                  }[x.status],
                )}
              {(admin || mine) &&
                [
                  "Gathering participants",
                  "Ready for quotation",
                  "Quoted",
                  "Awaiting confirmation",
                ].includes(x.status) &&
                button("cancelTrip", x.id, "Cancel shipment")}
            </article>
          );
        })}
      </div>
    </>
  );
}
export function Imports({ api, refresh, columns }) {
  let [csv, set] = useState(""),
    [mapping, map] = useState({}),
    [result, res] = useState(null),
    [status, msg] = useState("");
  async function run(confirm) {
    try {
      let r = await api("import", {
        csv,
        mapping,
        confirm: confirm ? result.token : null,
      });
      res(r);
      msg(confirm ? "Imported " + r.valid + " records" : "Preview");
      if (confirm) refresh();
    } catch (e) {
      msg(e.message);
    }
  }
  return (
    <article>
      <h2>Directory import</h2>
      <a
        download="directory.csv"
        href={
          "data:text/csv;charset=utf-8," +
          encodeURIComponent(columns.join(",") + "\n")
        }
      >
        Download CSV template ↓
      </a>
      <input
        type="file"
        accept=".csv"
        onChange={async (e) => {
          res(null);
          map({});
          msg("");
          set(await e.target.files[0].text());
        }}
      />
      {csv && (
        <>
          <details>
            <summary>Map columns</summary>
            <div className="filters">
              {columns.map((k) => (
                <label key={k}>
                  {k}
                  <select
                    value={mapping[k] || k}
                    onChange={(e) => {
                      map({ ...mapping, [k]: e.target.value });
                      res(null);
                    }}
                  >
                    <option>{k}</option>
                    {csv
                      .split(/\r?\n/)[0]
                      .split(",")
                      .filter((x) => x !== k)
                      .map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                  </select>
                </label>
              ))}
            </div>
          </details>
          <button onClick={() => run(false)}>Preview import</button>
        </>
      )}
      <p>{status}</p>
      {result && (
        <>
          <b>
            {result.rows.length} rows · {result.valid} new · duplicates and
            errors skipped
          </b>
          {status === "Preview" && (
            <button onClick={() => run(true)}>Confirm import</button>
          )}
          {result.rows.map((r) => (
            <section key={r.row}>
              Row {r.row} · {r.name} · {r.error || "Valid"}
              <p>
                {r.status} · Missing {r.missing.join(", ")}
              </p>
            </section>
          ))}
        </>
      )}
    </article>
  );
}
export function Business({ s, form, button, Photo }) {
  let industries = s.users.filter((u) => u.role === "industry");
  return (
    <div className="cols">
      <article>
        <h2>Industry subscriptions</h2>
        {s.plans.map((p) => (
          <section key={p.id}>
            {p.info.name} · {p.info.price} DZD / {p.info.days} days ·{" "}
            {p.info.features}{" "}
            {button(
              "togglePlan",
              p.id,
              p.active ? "Pause plan" : "Enable plan",
            )}
          </section>
        ))}
        {form(
          "plan",
          "Create plan",
          <>
            {field("name", "Plan")}
            {field("features", "Features")}
            {field("price", "DZD", 0, "number")}
            {field("days", "Duration in days", 30, "number")}
          </>,
        )}
        <section>
          <h3>Manual activation · no payment</h3>
          {form(
            "enroll",
            "Update subscription",
            <>
              {choice(
                "industry",
                "Industry",
                industries.map((u) => [u.id, u.name]),
              )}
              {choice(
                "plan",
                "Plan",
                s.plans.filter((p) => p.active).map((p) => [p.id, p.info.name]),
              )}
              {choice("enabled", "Active", ["Yes", "No"])}
            </>,
          )}
          {s.enrollments.map((e) => (
            <p key={e.id}>
              {industries.find((u) => u.id === e.owner)?.name} ·{" "}
              {s.subscriptions.find((x) => x.owner === e.owner)?.active
                ? "Until " + e.expires
                : "Inactive"}
            </p>
          ))}
        </section>
      </article>
      <article>
        <h2>Advertising</h2>
        {form(
          "campaign",
          "Create campaign",
          <>
            {field("advertiser", "Advertiser")}
            {field("url", "Destination URL", "", "url")}
            <Photo />
            {choice("placement", "Placement", [
              "Home",
              "Marketplace",
              "Logistics",
            ])}
            {choice("audience", "Audience", [
              "All",
              "Public",
              "collector",
              "industry",
              "contributor",
            ])}
            {field("start", "Start", "", "date")}
            {field("end", "End", "", "date")}
            {field("price", "Price DZD", 0, "number")}
          </>,
        )}
        {s.campaigns.map((c) => (
          <section key={c.id}>
            {c.info.advertiser} · {c.info.placement}{" "}
            {button("toggleAd", c.id, c.active ? "Pause" : "Resume")}
          </section>
        ))}
      </article>
      <article>
        <h2>Transport & grade policy</h2>
        {form(
          "policy",
          "Save policy",
          <>
            {field("rate", "DZD/km", s.policy.rate, "number")}
            {field(
              "coordination",
              "Coordination DZD per shipment",
              s.policy.coordination,
              "number",
            )}
            {choice("scope", "Material", [
              "All",
              ...s.materials.map((m) => m.name),
            ])}
            {Object.entries(s.policy.grades.All).map(([k, v]) => (
              <div key={k}>{field(k, "Grade " + k, v)}</div>
            ))}
          </>,
        )}
      </article>
      <article>
        <h2>Industry review</h2>
        {s.regions
          .filter((r) => industries.some((u) => u.id === r.owner))
          .map((r) => (
            <section key={r.id}>
              {s.industries.find((x) => x.owner === r.owner)?.company} ·{" "}
              {r.info.sector} · {r.info.wilaya}
              <p>{r.info.description}</p>
              {button(
                "verifyCompany",
                r.id,
                r.verified ? "Revoke verification" : "Verify company",
              )}
            </section>
          ))}
      </article>
    </div>
  );
}
