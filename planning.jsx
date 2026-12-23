import React, { useState, useEffect } from "react";
import { BrainCircuit } from "lucide-react";
const fmt = (n, d = 2) =>
  n.toLocaleString("en-US", { maximumFractionDigits: d });
function Test({ m, unit }) {
  return (
    <section>
      <b>Mean absolute error · lower is better</b>
      {[
        ["Model", m.mae],
        ["Baseline", m.baseline],
      ].map(([label, v]) => (
        <div key={label}>
          <p>
            {label} · {fmt(v, 3)} {unit}
          </p>
          <div style={{ height: 9, background: "#e4ede8", borderRadius: 6 }}>
            <div
              style={{
                background: label === "Model" ? "#087654" : "#99afa7",
                width: (100 * v) / Math.max(m.mae, m.baseline) + "%",
                height: 9,
                borderRadius: 6,
              }}
            />
          </div>
        </div>
      ))}
      <p>
        {m.mae < m.baseline
          ? "Lower error than baseline"
          : "Baseline performed better"}{" "}
        · {m.n} training examples in final fit
      </p>
    </section>
  );
}
export default function Planning({ api }) {
  const [data, set] = useState(),
    [error, msg] = useState(""),
    [loading, busy] = useState(false);
  async function run(e) {
    e?.preventDefault();
    busy(true);
    msg("");
    try {
      let args = e
        ? new URLSearchParams(new FormData(e.target)).toString()
        : "";
      set(await api("planning?" + args));
    } catch (x) {
      msg(x.message);
    } finally {
      busy(false);
    }
  }
  useEffect(() => {
    run();
  }, []);
  if (!data) return <article>{error || "Loading trained models…"}</article>;
  return (
    <>
      <div className="banner">
        <BrainCircuit />
        <h2>Four trained models for planning</h2>Experimental estimates from
        World Bank data. Marketplace rankings and DZD calculations still use
        transparent rules.
      </div>
      <h2>Municipal waste scenarios</h2>
      <p>
        Algeria was held out of training. The default inputs come from its 2020
        generation record. Change the country-level assumptions to compare
        estimates.
      </p>
      <article>
        <form key={data.reset} onSubmit={run}>
          <div className="filters">
            <label>
              Population
              <input
                required
                name="population"
                type="number"
                min="10000"
                max="1600000000"
                defaultValue={data.inputs.population}
              />
            </label>
            <label>
              GDP per person · USD
              <input
                required
                name="income"
                type="number"
                min="100"
                max="300000"
                step="any"
                defaultValue={data.inputs.income}
              />
            </label>
            <label>
              Region
              <select name="region" defaultValue={data.inputs.region}>
                {data.regions.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <button disabled={loading}>Run models</button>
          </div>
        </form>
        {error && <p>{error}</p>}
      </article>
      <p>
        Results for {fmt(data.inputs.population)} people · {data.inputs.region}{" "}
        · {fmt(data.inputs.income)} USD per person
      </p>
      <div className="cols">
        {[
          ["generation", "Waste generation", "kg/person/day"],
          [
            "dryShare",
            "Glass, metal, paper, cardboard and plastic",
            "% of waste",
          ],
        ].map(([key, title, unit]) => {
          let m = data[key];
          return (
            <article key={key}>
              <small>{title}</small>
              <h1>{fmt(m.value, 3)}</h1>
              <b>{unit}</b>
              <p>
                Algeria reference · {fmt(m.observed, 3)} {unit}
              </p>
              <Test
                m={m}
                unit={key === "generation" ? unit : "percentage points"}
              />
            </article>
          );
        })}
      </div>
      <p>
        Five-fold cross-validation against the training-fold median. Reporting
        years vary. Material share measures composition, not recoverable supply.
        National estimates do not establish local demand.
      </p>
      <h2>Monthly metal benchmarks</h2>
      <p>
        Global commodity prices in USD per metric tonne. These experimental
        outputs never set Algerian scrap prices. Data ends{" "}
        {data.prices.Copper.last}.
      </p>
      <div className="cols">
        {Object.entries(data.prices).map(([name, m]) => (
          <article key={name}>
            <small>
              {name} · {m.month} estimate
            </small>
            <h1>{fmt(m.value)} USD/t</h1>
            <p>Previous month · {fmt(m.previous)} USD/t</p>
            <Test m={m} unit="USD/t" />
          </article>
        ))}
      </div>
      <p>
        One-month-ahead errors over the last 60 months versus carrying forward
        the previous price. A narrow improvement may not persist.
      </p>
      <article>
        <h3>Training sources</h3>Ridge regression · World Bank Group, What a
        Waste 3.0 country dataset (2026, CC BY 4.0), selected columns and
        derived values. World Bank Commodity Price Data, Pink Sheet, December
        2026 release.
      </article>
    </>
  );
}
