import { Suppliers } from "./localai";
import {
  Nearby,
  Outlook,
  ReportForm,
  Example,
  OfferInfo,
  LocalQuote,
} from "./local";
import Planning from "./planning";
import {
  Public,
  Profile,
  Directory,
  Ads,
  Logistics,
  Imports,
  Business,
  ranked,
  Facilities,
  field,
} from "./platform";
import "./platform.css";
import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Recycle,
  MapPin,
  LayoutDashboard,
  Truck,
  Scale,
  Store,
  Trophy,
  LogOut,
  RefreshCw,
  Leaf,
  ArrowUpRight,
} from "lucide-react";

import "./style.css";
async function api(path, d) {
  let file = d instanceof FormData;
  let r = await fetch("/api/" + path, {
    method: d ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + (sessionStorage.token || ""),
      ...(file ? {} : { "Content-Type": "application/json" }),
    },
    body: file ? d : JSON.stringify(d),
  });
  if (r.status === 401 && path !== "auth") {
    sessionStorage.clear();
    location.reload();
  }
  if (!r.ok) {
    let d = (await r.json().catch(() => ({}))).detail;
    throw Error(
      Array.isArray(d)
        ? d.map((x) => x.loc.slice(1).join(" ") + " " + x.msg).join(", ")
        : d || "Request failed",
    );
  }
  return r.json();
}
let find = (a, id) => a.find((x) => x.id === id),
  sum = (a, f) => a.reduce((s, x) => s + f(x), 0),
  fmt = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 3 });
function input(name, title, value, type = "number", min = 0) {
  return (
    <label>
      {title}
      <input
        required
        name={name}
        type={type}
        defaultValue={value}
        min={min}
        step="any"
      />
    </label>
  );
}
function select(name, title, list) {
  return (
    <label>
      {title}
      <select name={name}>
        {list.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
function Photo() {
  let [data, set] = useState(null),
    [uploading, setUploading] = useState(false);
  return (
    <div>
      <label>
        Optional photograph · up to 8 MB
        <input
          type="file"
          accept="image/*"
          onChange={async (e) => {
            set(null);
            if (!e.target.files.length) return;
            setUploading(true);
            let f = new FormData();
            f.append("file", e.target.files[0]);
            try {
              set(await api("photo", f));
            } catch (e) {
              alert(e.message);
              e.target.value = "";
            } finally {
              setUploading(false);
            }
          }}
        />
      </label>
      {uploading && <progress aria-label="Uploading photo" />}
      {data && (
        <>
          <input type="hidden" name="photo" value={data.photo} />
          <img className="thumb" src={"/api/image/" + data.photo} />
        </>
      )}
    </div>
  );
}
const logo = (
  <h2 className="flex items-center gap-2">
    <Recycle color="#9ae888" size={32} /> EcoCycle <small>AI</small>
  </h2>
);
function App() {
  const [pub, publicData] = useState(null),
    [login, setLogin] = useState(false);
  useEffect(() => {
    api("public")
      .then(publicData)
      .catch((e) => msg(e.message));
  }, []);
  const [filter, filters] = useState({}),
    [count, setCount] = useState(1),
    [busy, loading] = useState(false);
  let [s, set] = useState(),
    [reg, toggle] = useState(false),
    [notice, msg] = useState(""),
    [epoch, bump] = useState(0);
  let nav = useNavigate(),
    route = useLocation().pathname.slice(1);
  async function refresh() {
    try {
      set(await api("state"));
    } catch (e) {
      msg(e.message);
    }
  }
  useEffect(() => {
    if (sessionStorage.token) refresh();
  }, []);
  async function send(action, d) {
    if (busy) return;
    loading(true);
    try {
      if (action === "auth") {
        sessionStorage.token = await api("auth", d);
        nav("/");
      } else if (action === "site") {
        const { purpose, wilaya, commune, location, preferred, photo } = d;
        await api("site", {
          purpose,
          wilaya,
          commune,
          location,
          preferred,
          photo,
        });
        nav("/Listings");
      } else if (action === "draft") {
        await api("draft", d);
        setCount(1);
        nav("/Listings");
      } else await api("do/" + action, d);
      await refresh();
      bump((x) => x + 1);
      msg(action === "auth" ? "" : "Saved successfully");
      setTimeout(() => msg(""), 3500);
    } catch (e) {
      msg(e.message);
    }
    loading(false);
  }
  function form(action, label, children, id) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (e.target.querySelector("progress"))
            return msg("Wait for photo upload");
          let f = new FormData(e.target);
          send(action, {
            ...Object.fromEntries(f),
            id,
            needs: f.getAll("needs"),
            preferences: f.getAll("preferences"),
            items: f.getAll("material").map((material, i) => ({
              material,
              kg: f.getAll("kg")[i],
              quality: f.getAll("quality")[i],
              expected: f.getAll("expected")[i],
            })),
            register: reg,
          });
        }}
      >
        {children}
        <button disabled={busy}>
          {busy ? "Saving…" : label}
          <ArrowUpRight size={16} />
        </button>
      </form>
    );
  }
  let toast = notice && (
    <div className="toast" onClick={() => msg("")}>
      {notice} ×
    </div>
  );
  if (!s && sessionStorage.token && !notice) return <p>Loading dashboard…</p>;
  if (!s && !login)
    return (
      <>
        {toast}
        <Public
          s={pub}
          route={route}
          logo={logo}
          auth={(r) => {
            toggle(r);
            setLogin(true);
          }}
        />
      </>
    );
  if (!s)
    return (
      <div className="login">
        {toast}
        <section>
          {logo}
          <h1>
            Turning Waste Into
            <br />
            Economic Opportunity.
          </h1>
          <p>Algeria’s recyclable materials marketplace</p>
        </section>
        <article>
          <button className="light" onClick={() => setLogin(false)}>
            ← Home
          </button>
          <h2>{reg ? "Create account" : "Welcome back"}</h2>
          {form(
            "auth",
            reg ? "Register" : "Sign in",
            <>
              {reg && pub && <Profile signup s={pub} />}
              {input("email", "Email", "", "email")}
              {input("password", "Password", "", "password")}
            </>,
          )}
          <button className="light" onClick={() => toggle(!reg)}>
            {reg ? "Back to login" : "Create account"}
          </button>
        </article>
      </div>
    );
  const {
    me,
    listings,
    users,
    materials,
    offers,
    transactions,
    fees,
    industries,
    collectors,
    subscriptions,
    threads,
    messages,
  } = s;
  const role = me.role,
    admin = role === "admin",
    industry = role === "industry",
    collector = role === "collector",
    citizen = role === "contributor",
    publisher = !admin;
  const profile = collectors.find((x) => x.owner === me.id),
    company = industries.find((x) => x.owner === me.id);
  const pages = [
    "Overview",
    "Marketplace",
    "Intelligence",
    ...(!admin ? ["Outlook"] : []),
    ...(publisher ? ["Publish", "Listings"] : []),
    "Deals",
    "Inbox",
    "Directory",
    ...(collector || admin ? ["Logistics"] : []),
    ...(admin ? ["Business", "Imports"] : ["Profile"]),
    ...(industry ? ["Collectors"] : []),
    ...(admin ? ["Prices", "Settings", "Moderation"] : []),
  ];
  const page = pages.includes(route) ? route : "Overview";
  const name = (id) =>
    industries.find((x) => x.owner === id)?.company || find(users, id)?.name;
  const button = (a, id, label) => (
    <button onClick={() => send(a, { id })}>{label}</button>
  );
  const open = (l) => ["Published", "Under negotiation"].includes(l.status);
  const mine = listings.filter((l) => l.owner === me.id),
    active = listings.filter(open),
    done = transactions.filter((t) => t.amount > 0);
  const region = s.regions.find((r) => r.owner === me.id),
    info = region?.info || {},
    rankedRows = ranked(s, active);
  const cash = (v) => fmt(Math.round(v * 100) / 100) + " DZD";
  const oBid = (d) => find(offers, d.offer)?.bidder === me.id;
  const earned = (t) =>
    !oBid(t)
      ? 0
      : t.proceeds -
        t.costs -
        t.fee -
        (find(listings, t.listing).kind === "Demand" ? 0 : t.amount);
  const stats = admin
    ? {
        Users: users.length,
        "Live listings": active.length,
        Materials: materials.length,
        Completed: done.length,
        "Deal fees": cash(sum(done, (t) => t.fee)),
      }
    : collector
      ? {
          Available: active.length,
          "Pending requests": offers.filter(
            (o) => o.bidder === me.id && o.status === "Pending",
          ).length,
          Accepted: transactions.length - done.length,
          Completed: done.length,
          "Reported net": cash(sum(done, earned)),
        }
      : {
          ...(industry
            ? {
                Supply: mine.filter((l) => l.kind === "Supply").length,
                Demand: mine.filter((l) => l.kind === "Demand").length,
              }
            : {
                Listings: mine.length,
                "Confirmed payouts": cash(sum(done, (t) => t.amount)),
              }),
          "Pending offers": offers.filter((o) => o.status === "Pending").length,
          Completed: done.length,
        };
  const quality = ["Clean", "Mixed", "Damaged"];
  const hidden = (l) => s.dismissals.some((x) => x.listing === l.id);
  const preferred = (l) =>
    l.terms.items.some((x) => profile?.preferences.includes(x.material));
  const market = active
    .filter((l) => {
      let e = l.estimate;
      return (
        (!e.pending ||
          (!filter.profit &&
            !filter.kg &&
            !filter.distance &&
            !filter.price)) &&
        (!filter.wilaya || l.terms.wilaya === filter.wilaya) &&
        (!filter.commune || l.terms.commune === filter.commune) &&
        (!filter.distance || l.terms.distance <= +filter.distance) &&
        (!filter.date || (l.terms.published || l.created) >= filter.date) &&
        (!filter.kind || l.kind === filter.kind) &&
        (!filter.material || e.lines.some((x) => x.name === filter.material)) &&
        (!filter.quality ||
          e.lines.some((x) => x.quality === filter.quality)) &&
        (!filter.kg || e.kg >= +filter.kg) &&
        (!filter.profit || e.profit >= +filter.profit) &&
        (!filter.price || l.terms.ask <= +filter.price) &&
        [l.location, l.description, name(l.owner)]
          .join(" ")
          .toLowerCase()
          .includes((filter.search || "").toLowerCase()) &&
        (!collector || hidden(l) === !!filter.hidden)
      );
    })
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || b.id - a.id);
  function card(l) {
    const e = l.estimate,
      t = l.terms,
      own = l.owner === me.id,
      os = offers.filter((o) => o.listing === l.id),
      deal = transactions.find((x) => x.listing === l.id),
      demand = l.kind === "Demand";
    return (
      <article key={l.id} className="lot">
        <div className="flex justify-between">
          <small>
            #{l.id} · {l.kind} {!!l.featured ? "Sponsored" : ""}
          </small>
          <span className="pill">{l.status}</span>
        </div>
        <h2>
          {t.title && <div>{t.title}</div>}
          {!t.site && (
            <>
              {e.lines.map((x) => x.name).join(" + ")} · {fmt(e.kg)} kg{" "}
              {demand ? "minimum" : ""}
            </>
          )}
        </h2>
        <p>
          <MapPin size={15} className="inline" /> {l.location} · {name(l.owner)}{" "}
          · {l.created.slice(0, 10)}
        </p>
        {l.photo && <img src={"/api/image/" + l.photo} className="thumb" />}
        <div>{l.description}</div>
        {own && open(l) && (
          <small>
            {os.some((x) => x.status === "Pending")
              ? "Offers received"
              : threads.some((x) => x.listing === l.id)
                ? "Negotiation"
                : "Awaiting offers"}
          </small>
        )}
        <b>
          {t.purpose === "Polluted area" ? "Polluted area · " : ""}
          {t.commune} {t.wilaya}
        </b>
        <p>
          {t.delivery} {t.preferred} {t.scheduled && "Scheduled " + t.scheduled}
        </p>
        {l.why && <p className="demo">{l.why}</p>}
        {t.verifiedGrade && (
          <b>
            Received {t.received} kg · Verified grade {t.verifiedGrade}
          </b>
        )}
        {!t.site && (
          <>
            <p>
              {e.lines
                .map(
                  (x) =>
                    ({ Clean: "A", Mixed: "B", Damaged: "C" })[x.quality] +
                    " · " +
                    x.quality,
                )
                .join(" / ")}{" "}
              · {demand ? "Budget" : "Asking price"} {cash(t.ask)}
            </p>
            <div className="figures">
              <div>
                Est. gross<b>{cash(e.gross)}</b>
              </div>
              <div>
                Est. collector profit<b>{cash(e.profit)}</b>
              </div>
            </div>
            <details open={l.status === "Draft"}>
              <summary>Estimation agent</summary>
              <p>
                Simulated references · Rule-based estimate only. No quality
                discount without verified adjustment data. Prices and profit are
                not guaranteed.
              </p>
              {e.lines.map((x, i) => (
                <div key={i}>
                  {x.name} · {x.kg} kg × {x.price} DZD/kg × {x.factor} (
                  {x.quality}) = {cash(x.value)}{" "}
                  <small>
                    {x.expected
                      ? "User forecast"
                      : "Reference " + x.updated.slice(0, 10)}
                  </small>
                </div>
              ))}
              <p>
                {Object.entries(e.costs)
                  .map(([k, v]) => k + " " + cash(v))
                  .join(" · ")}
              </p>
              <b>
                {cash(e.gross)} − {cash(e.expenses)} expenses − {cash(e.fee)}{" "}
                projected fee = {cash(e.profit)}
              </b>
              <p>
                Fee preview uses {fees.commission}% of gross + {fees.fixed} DZD.
                Settlement uses the accepted total instead.{" "}
                {l.kind === "Collection" &&
                  "Subtract any negotiated owner payment from profit."}
              </p>
              <p>
                {e.quoted
                  ? "Using your carrier quote including fees. Fallback only: "
                  : "Distance assumption: "}
                {t.distance} round-trip km from {l.location} × {e.trips} trips ×{" "}
                {s.policy.rate}
                DZD/km. Up to 1 tonne per trip. {t.workers} workers × {e.hours}{" "}
                hours × 250 DZD. At 100 kg per person-hour, {t.complexity}{" "}
                handling multiplies time by{" "}
                {{ Easy: 1, Standard: 1.5, Difficult: 2 }[t.complexity]},
                rounded up.
              </p>
              <p>
                Recommended for an 8-hour shift · {e.team} workers · {e.gear}
              </p>
            </details>
            {collector && <Facilities s={s} l={l} />}
          </>
        )}
        {t.site && own && (
          <div className="demo">
            Site assessment · See collector offers below for payout, expenses
            and time.{" "}
            <button className="light" onClick={() => nav("/Outlook")}>
              Estimate separately
            </button>
          </div>
        )}
        {own &&
          l.status === "Draft" &&
          button("publish", l.id, "Publish listing")}
        {(own || admin) &&
          (open(l) || l.status === "Draft") &&
          button("cancel", l.id, "Cancel listing")}
        {own &&
          industry &&
          open(l) &&
          !l.featured &&
          button(
            "feature",
            l.id,
            subscriptions[0]?.active
              ? "Feature with premium"
              : "Feature · " + cash(fees.featured),
          )}
        {!own && open(l) && !admin && (
          <>
            {collector && (
              <>
                {button("dismiss", l.id, hidden(l) ? "Restore" : "Pass")}
                {!hidden(l) &&
                  !os.some((o) => o.status === "Pending") &&
                  form(
                    "offer",
                    "Submit offer",
                    <>
                      {t.site && <LocalQuote s={s} />}
                      {field(
                        "bidKg",
                        t.site ? "Assessed kg" : "Offered kg",
                        e.kg ?? "",
                        "number",
                      )}
                      {select("bidGrade", "Offered grade", ["A", "B", "C"])}
                      {field(
                        "bidDelivery",
                        "Delivery terms",
                        "",
                        "text",
                        false,
                      )}
                      {input(
                        "amount",
                        demand
                          ? "Total requested from factory (DZD)"
                          : "Total payable to owner (DZD)",
                        undefined,
                        "number",
                        0.01,
                      )}
                    </>,
                    l.id,
                  )}
              </>
            )}
            <details>
              <summary>Contact owner</summary>
              {form(
                "contact",
                "Send message",
                input("body", "Message", "", "text"),
                l.id,
              )}
            </details>
            <details>
              <summary>Report listing</summary>
              {form(
                "report",
                "Submit report",
                input("reason", "Reason", "", "text"),
                l.id,
              )}
            </details>
          </>
        )}
        {os.map((o) => (
          <section key={o.id}>
            <b>
              {name(o.bidder)} · {cash(o.amount)}
            </b>{" "}
            · {o.status}
            <OfferInfo s={s} o={o} />
            {s.bid_details
              .filter((b) => b.offer === o.id)
              .map((b) => (
                <p key={b.id}>
                  {b.kg} kg · Grade {b.grade} · {b.delivery}
                  {industry && (
                    <strong>
                      {" "}
                      · {b.kg >= e.kg
                        ? "Meets quantity"
                        : "Partial quantity"} ·{" "}
                      {e.lines.every(
                        (x) =>
                          b.grade <=
                          { Clean: "A", Mixed: "B", Damaged: "C" }[x.quality],
                      )
                        ? "Meets declared grade"
                        : "Check grade"}{" "}
                      ·{" "}
                      {t.delivery && t.delivery === b.delivery
                        ? "Delivery terms match"
                        : "Confirm delivery"}
                    </strong>
                  )}
                </p>
              ))}
            {own && o.status === "Pending" && (
              <div>
                {button("accept", o.id, "Accept offer")}
                {button("reject", o.id, "Reject offer")}
              </div>
            )}
          </section>
        ))}
        {deal && (
          <section>
            Agreed commission {deal.rate}% + {deal.fixed} DZD
            {collector &&
              oBid(deal) &&
              l.status === "Accepted" &&
              form(
                "schedule",
                "Schedule collection",
                field("scheduled", "Collection date", "", "date"),
                l.id,
              )}
            {collector &&
              oBid(deal) &&
              l.status === "Collection scheduled" &&
              button("start", l.id, "Start collection")}
            {collector &&
              l.status === "In progress" &&
              oBid(deal) &&
              !deal.kg &&
              form(
                "complete",
                "Record collection",
                <>
                  {input(
                    "kg",
                    "Actual kg",
                    deal.kg || undefined,
                    "number",
                    0.01,
                  )}
                  {!demand &&
                    input(
                      "proceeds",
                      "Actual resale proceeds (DZD)",
                      deal.proceeds,
                    )}
                  {input(
                    "costs",
                    "Operating costs excluding purchase (DZD)",
                    deal.costs,
                  )}
                </>,
                l.id,
              )}
            {deal.kg > 0 && (
              <div>
                {t.actualMinutes && (
                  <b>
                    Recorded {t.actualMinutes} min · Expenses{" "}
                    {cash(t.actualExpense)} · Net{" "}
                    {cash(deal.amount - t.actualExpense)}
                    <br />
                  </b>
                )}
                {deal.kg} kg recorded
                {own &&
                  l.status === "In progress" &&
                  (industry
                    ? form(
                        "confirm",
                        "Confirm completion",
                        <>
                          {field(
                            "received",
                            "Actual received kg",
                            deal.kg,
                            "number",
                          )}
                          {select("grade", "Verified grade", ["A", "B", "C"])}
                        </>,
                        l.id,
                      )
                    : t.site
                      ? form(
                          "confirm",
                          "Confirm completion",
                          <>
                            {field(
                              "actualMinutes",
                              "Your actual time in minutes (optional)",
                              "",
                              "number",
                              false,
                            )}
                            {field(
                              "actualExpense",
                              "Your actual expenses in DZD (required with time)",
                              "",
                              "number",
                              false,
                            )}
                            <p>
                              Optional figures support aggregated local
                              estimates.
                            </p>
                          </>,
                          l.id,
                        )
                      : button("confirm", l.id, "Confirm completion"))}
              </div>
            )}
            {deal.amount > 0 && (
              <b>
                Confirmed value {cash(deal.amount)} · Platform fee{" "}
                {cash(deal.fee)}{" "}
                {collector &&
                  oBid(deal) &&
                  " · Net earnings " + cash(earned(deal))}
              </b>
            )}
          </section>
        )}
      </article>
    );
  }
  function grid(rows) {
    return rows.length ? (
      <div className="cols">{rows.map(card)}</div>
    ) : (
      <article>No listings here yet.</article>
    );
  }
  function materialEditor(m = {}) {
    return (
      <article key={m.id || 0}>
        <details>
          <summary>
            {m.name ? m.name + " · " + m.price + " DZD/kg" : "Add material"}
          </summary>
          {m.updated && <p>Updated {m.updated.slice(0, 10)}</p>}
          {form(
            "material",
            "Save reference",
            <>
              {input("name", "Material", m.name, "text")}
              {input("category", "Category", m.category, "text")}
              {select("unit", "Preferred trade unit", [
                m.unit || "kg",
                m.unit === "tonne" ? "kg" : "tonne",
              ])}
              {input("minimum", "Minimum kg", m.minimum || 0)}
              {input("price", "Reference DZD/kg", m.price)}
              {select(
                "active",
                "Active",
                m.active === false ? ["no", "yes"] : ["yes", "no"],
              )}
            </>,
            m.id,
          )}
        </details>
      </article>
    );
  }
  let icons = [LayoutDashboard, Store, Leaf, Scale, Truck];
  return (
    <div className="shell">
      {toast}
      <aside>
        {logo}
        <nav>
          {pages.map((x, i) => {
            let Icon = icons[i % icons.length];
            return (
              <NavLink
                key={x}
                className={page === x ? "selected" : ""}
                to={"/" + x}
              >
                <Icon size={17} />
                {citizen && x === "Publish"
                  ? "Report"
                  : citizen && x === "Listings"
                    ? "My reports"
                    : x}
              </NavLink>
            );
          })}
        </nav>
        <button
          onClick={() => {
            sessionStorage.clear();
            location.reload();
          }}
        >
          <LogOut size={17} />
          Sign out
        </button>
      </aside>
      <main key={epoch}>
        <header>
          <div>
            <small>ALGERIA / {role.toUpperCase()}</small>
            <h1>
              {citizen && page === "Publish"
                ? "Report waste"
                : citizen && page === "Listings"
                  ? "My reports"
                  : page}
            </h1>
          </div>
          <button className="light" onClick={refresh}>
            <RefreshCw size={16} />
            {me.name}
          </button>
        </header>
        {s.demo && (
          <p className="demo">
            Simulation · Demo companies, listings, reference prices and
            settlements. No money moves.
          </p>
        )}
        {page === "Directory" && <Directory s={s} form={form} admin={admin} />}
        {page === "Logistics" && <Logistics {...{ s, form, button, admin }} />}
        {page === "Business" && <Business {...{ s, form, button, Photo }} />}
        {page === "Imports" && (
          <Imports {...{ api, refresh }} columns={pub?.columns || []} />
        )}
        {page === "Marketplace" && <Ads s={s} placement="Marketplace" />}
        {page === "Intelligence" && <Planning api={api} />}
        {page === "Overview" && (
          <>
            <Ads s={s} placement="Home" />
            <h2>Welcome, {name(me.id)}</h2>
            <p>
              {info.wilaya} {info.commune} ·{" "}
              {(info.preferences || profile?.preferences || [])
                .map((i) => find(materials, i)?.name)
                .join(", ")}{" "}
              {industry && (region?.verified ? "Verified" : "Unverified")}
            </p>
            {!admin && (
              <>
                <Example {...{ role, nav }} />
                <div className="quick-actions">
                  {citizen && (
                    <button onClick={() => nav("/Publish")}>
                      Report waste +
                    </button>
                  )}
                  <button className="light" onClick={() => nav("/Outlook")}>
                    {industry
                      ? "Regional supply & budget"
                      : "Regional outlook · value & time"}
                  </button>
                </div>
              </>
            )}
            {industry && <Suppliers {...{ s, info, form }} />}
            {citizen && <Nearby {...{ s, info, form, nav }} />}
            {s.notifications.slice(0, 2).map((n) => (
              <p key={n.id}>{n.body}</p>
            ))}
            <>
              <div className="stats">
                {Object.entries(stats).map(([k, v]) => (
                  <article key={k}>
                    <small>{k}</small>
                    <h2>{v}</h2>
                  </article>
                ))}
              </div>
              {!citizen && (
                <div className="banner">
                  <h2>Turning Waste Into Economic Opportunity.</h2>
                  <button onClick={() => nav("/Marketplace")}>
                    Explore marketplace ↗
                  </button>
                  {publisher && (
                    <button onClick={() => nav("/Publish")}>
                      New listing +
                    </button>
                  )}
                </div>
              )}
              <h2>
                {publisher
                  ? "My recent listings"
                  : collector
                    ? "Open opportunities"
                    : "Market activity"}
              </h2>
              {grid((publisher ? mine : active).slice(0, 4))}
            </>
            {collector && (
              <>
                <h2>Top opportunities near you</h2>
                {grid(
                  rankedRows
                    .filter((l) => l.local && l.kind === "Collection")
                    .slice(0, 4),
                )}
                <h2>Recommended collections</h2>
                {grid(
                  rankedRows
                    .filter((l) => !l.local && l.kind === "Collection")
                    .slice(0, 4),
                )}
                <h2>Industrial opportunities</h2>
                {grid(
                  rankedRows.filter((l) => l.kind !== "Collection").slice(0, 4),
                )}
                <button onClick={() => nav("/Logistics")}>
                  Shared transport · {s.providers.length} providers
                </button>
              </>
            )}
            {industry && (
              <>
                <h2>Purchase needs</h2>
                <p>
                  {info.needs?.map((id) => find(materials, id).name).join(", ")}
                </p>
                <h2>Relevant opportunities</h2>
                {grid(
                  rankedRows
                    .filter((l) =>
                      l.terms.items.some(
                        (x) =>
                          info.needs?.includes(x.material) ||
                          info.preferences?.includes(x.material),
                      ),
                    )
                    .slice(0, 4),
                )}
              </>
            )}
            {admin && (
              <article>
                <h2>Active listings by material</h2>
                {materials.map((m) => {
                  let n = active.filter((l) =>
                    l.terms.items.some((x) => x.material === m.id),
                  ).length;
                  return (
                    <p key={m.id}>
                      {m.name} · {n}
                      <progress max={active.length || 1} value={n} />
                    </p>
                  );
                })}
              </article>
            )}
          </>
        )}
        {page === "Marketplace" && (
          <>
            <article className="filters">
              {Object.entries({
                search: "Location or keyword",
                wilaya: [
                  ...new Set(active.map((l) => l.terms.wilaya).filter(Boolean)),
                ],
                commune: [
                  ...new Set(
                    active.map((l) => l.terms.commune).filter(Boolean),
                  ),
                ],
                distance: "Max route km",
                date: "Published since",
                kind: ["Collection", "Supply", "Demand"],
                material: materials.map((m) => m.name),
                quality,
                kg: "Min kg",
                price: "Max total price",
                profit: "Min est. profit",
              }).map(([key, opt]) => (
                <label key={key}>
                  {typeof opt === "string" ? opt : key}
                  {typeof opt === "string" ? (
                    <input
                      type={
                        key === "date"
                          ? "date"
                          : key === "search"
                            ? "text"
                            : "number"
                      }
                      value={filter[key] || ""}
                      onChange={(e) =>
                        filters({ ...filter, [key]: e.target.value })
                      }
                    />
                  ) : (
                    <select
                      value={filter[key] || ""}
                      onChange={(e) =>
                        filters({ ...filter, [key]: e.target.value })
                      }
                    >
                      <option value="">All</option>
                      {opt.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  )}
                </label>
              ))}
              {collector && (
                <label>
                  <input
                    type="checkbox"
                    checked={!!filter.hidden}
                    onChange={(e) =>
                      filters({ ...filter, hidden: e.target.checked })
                    }
                  />{" "}
                  Passed
                </label>
              )}
              <button onClick={() => filters({})}>Reset</button>
            </article>
            <p>{market.length} listings · All prices in DZD</p>
            {grid(market)}
          </>
        )}
        {page === "Listings" && grid(mine)}
        {page === "Deals" && (
          <>
            <p>
              Completed volume {cash(sum(done, (t) => t.amount))} · Recorded
              platform fees {cash(sum(done, (t) => t.fee))}
            </p>
            {grid(
              listings.filter((l) => offers.some((o) => o.listing === l.id)),
            )}
          </>
        )}

        {page === "Publish" && citizen && (
          <ReportForm {...{ info, form, Photo }} />
        )}
        {page === "Outlook" && !admin && <Outlook {...{ s, info, api }} />}
        {page === "Publish" && !citizen && (
          <article>
            <h2>Describe your materials</h2>
            <p>
              Supply sells materials. Demand requests a minimum weight. All
              inputs use kg and DZD.
            </p>
            {form(
              "draft",
              "Estimate & save draft",
              <>
                {select(
                  "kind",
                  "Listing type",
                  industry ? ["Supply", "Demand"] : ["Collection"],
                )}
                {!industry &&
                  select("purpose", "Report type", [
                    "Available waste",
                    "Polluted area",
                  ])}
                {field("title", "Report title")}
                {field("wilaya", "Wilaya", info.wilaya)}
                {field("commune", "Commune", info.commune)}
                {input("location", "Precise location", "", "text")}
                {field(
                  "delivery",
                  "Collection or delivery conditions · 0 DZD invites offers",
                  "",
                  "text",
                  false,
                )}
                {field("preferred", "Preferred date", "", "date", false)}
                {select("unit", "Quantity unit", ["kg", "tonnes"])}
                {input("description", "Condition and access", "", "text")}
                {Array.from({ length: count }, (_, i) => (
                  <section className="filters" key={i}>
                    <label>
                      Material
                      <select required name="material">
                        {materials
                          .filter((m) => m.active)
                          .map((m) => (
                            <option value={m.id} key={m.id}>
                              {m.name} · {m.price} DZD/kg · min {m.minimum} kg
                            </option>
                          ))}
                      </select>
                    </label>
                    {input("kg", "Quantity", undefined, "number", 0.01)}
                    <label>
                      Declared grade
                      <select name="quality">
                        {quality.map((x, j) => (
                          <option value={x} key={x}>
                            {"ABC"[j]} · {s.policy.grades.All["ABC"[j]]}
                          </option>
                        ))}
                      </select>
                    </label>
                    {input("expected", "Forecast DZD/kg (0 uses reference)", 0)}
                  </section>
                ))}
                <button type="button" onClick={() => setCount(count + 1)}>
                  + Material
                </button>
                {count > 1 && (
                  <button type="button" onClick={() => setCount(count - 1)}>
                    Remove last
                  </button>
                )}
                <div className="filters">
                  {input("ask", "Total ask or budget", 0)}
                  {input("distance", "Round-trip km", 15)}
                  {input("workers", "Workers", 2)}
                  {select("complexity", "Complexity", [
                    "Standard",
                    "Easy",
                    "Difficult",
                  ])}
                  {input("equipment", "Equipment cost", 200)}
                  {input("other", "Other costs", 0)}
                </div>
                <details>
                  <summary>Marketplace grades</summary>
                  {Object.entries(s.policy.grades).map(([k, v]) => (
                    <p key={k}>
                      {k} · A {v.A} · B {v.B} · C {v.C}
                    </p>
                  ))}
                </details>
                <Photo />
              </>,
            )}
          </article>
        )}
        {page === "Inbox" && (
          <div className="cols">
            <article>
              <h2>Conversations</h2>
              {!threads.length && <p>No messages yet.</p>}
              {threads.map((t) => (
                <section key={t.id}>
                  <b>
                    {name(me.id === t.sender ? t.recipient : t.sender)} ·{" "}
                    {t.listing ? "Listing #" + t.listing : "Direct"}
                  </b>
                  {messages
                    .filter((m) => m.thread === t.id)
                    .reverse()
                    .map((m) => (
                      <p key={m.id}>
                        {name(m.author)} — {m.body}
                      </p>
                    ))}
                  {form(
                    "reply",
                    "Reply",
                    input("body", "Message", "", "text"),
                    t.id,
                  )}
                </section>
              ))}
            </article>
            <article>
              <h2>Notifications</h2>
              {s.notifications.map((x) => (
                <p key={x.id}>{x.body}</p>
              ))}
              <p>Refresh to load updates.</p>
            </article>
          </div>
        )}
        {page === "Profile" && (
          <article>
            {form("region", "Save profile", <Profile s={s} />)}
            {industry && (
              <section>
                <h2>Industry plans</h2>
                {s.plans
                  .filter((p) => p.active)
                  .map((p) => (
                    <p key={p.id}>
                      {p.info.name} · {p.info.features} · {p.info.price} DZD /{" "}
                      {p.info.days} days
                    </p>
                  ))}
                {subscriptions[0]?.active
                  ? "Admin activation through " +
                    (s.enrollments[0]?.expires || "manual review")
                  : "No active subscription"}
              </section>
            )}
          </article>
        )}
        {page === "Collectors" && (
          <div className="cols">
            {users
              .filter((x) => x.role === "collector" && !x.disabled)
              .map((x) => {
                let b = collectors.find((y) => y.owner === x.id);
                return (
                  <article key={x.id}>
                    <h2>{x.name}</h2>
                    <p>{b?.bio}</p>
                    {mine
                      .filter(open)
                      .filter((l) =>
                        l.terms.items.some((y) =>
                          b?.preferences.includes(y.material),
                        ),
                      )
                      .map((l) => {
                        let r = s.regions.find((r) => r.owner === x.id)?.info;
                        return (
                          <p className="demo" key={l.id}>
                            Matches #{l.id} ·{" "}
                            {l.estimate.lines
                              .filter((y) => b.preferences.includes(y.material))
                              .map((y) => y.name)
                              .join(", ")}{" "}
                            · {r?.wilaya || "Region unknown"} ·{" "}
                            {r?.capacity
                              ? r.capacity >= l.estimate.kg
                                ? "Fits capacity"
                                : "Multiple trips needed"
                              : "Capacity unknown"}{" "}
                            · Confirm delivery and grade
                          </p>
                        );
                      })}
                    {b?.preferences
                      .map((id) => find(materials, id).name)
                      .join(", ")}
                    {form(
                      "direct",
                      "Contact collector",
                      input("body", "Message", "", "text"),
                      x.id,
                    )}
                  </article>
                );
              })}
          </div>
        )}
        {page === "Settings" && (
          <article>
            <h2>Platform pricing</h2>
            {form(
              "fees",
              "Save fees",
              <>
                {input("commission", "Completed deal %", fees.commission)}
                {input("fixed", "Fixed DZD", fees.fixed)}
                <p>Configure industry plans in Business.</p>
                {input("featured", "Featured listing DZD", fees.featured)}
              </>,
            )}
            <p>
              {subscriptions.filter((x) => x.active).length} premium accounts ·{" "}
              {listings.filter((x) => x.featured).length} featured listings
            </p>
          </article>
        )}
        {page === "Prices" && (
          <div className="cols">
            {materialEditor()}
            {materials.map(materialEditor)}
          </div>
        )}
        {page === "Moderation" && (
          <>
            <div className="cols">
              <article>
                <h2>Accounts</h2>
                {users.map((x) => (
                  <div key={x.id}>
                    {x.name} · {x.role}{" "}
                    {x.role !== "admin" && (
                      <details>
                        <summary>Change role</summary>
                        <p>
                          Only before marketplace activity. Changing roles
                          clears the former profile.
                        </p>
                        {form(
                          "changeRole",
                          "Apply role",
                          select("role", "Role", [
                            x.role,
                            ...["contributor", "industry", "collector"].filter(
                              (r) => r !== x.role,
                            ),
                          ]),
                          x.id,
                        )}
                      </details>
                    )}
                    {x.role !== "admin" &&
                      button(
                        "disable",
                        x.id,
                        x.disabled ? "Enable" : "Suspend",
                      )}
                  </div>
                ))}
              </article>
              <article>
                <h2>Content reports</h2>
                {!s.reports.length && <p>No reports</p>}
                {s.reports.map((r) => (
                  <p key={r.id}>
                    #{r.listing} · {r.reason}{" "}
                    {r.resolved
                      ? "Reviewed"
                      : button("resolve", r.id, "Mark reviewed")}
                  </p>
                ))}
              </article>
            </div>
            {grid(listings)}
          </>
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <HashRouter>
    <App />
  </HashRouter>,
);
import "./market.css";
