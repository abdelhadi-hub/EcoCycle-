module.exports = async ({ br, admin, click, go, fill, publish }) => {
  const assert = require("node:assert/strict");
  const visit = async () => {
    let p = await br.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(5500);
    p.on("pageerror", (e) => console.error(e));
    p.on("response", async (r) => {
      if (r.status() >= 400) console.error(await r.text());
    });
    await p.goto("http://127.0.0.1:8126");
    await p.locator(".hero").waitFor();
    console.log(
      "Mobile width",
      await p.evaluate(() => document.body.scrollWidth),
    );
    return p;
  };
  let guest = await visit();
  await click(guest, "Recycling Directory");
  await guest.getByLabel("material", { exact: true }).fill("plastic");
  await guest.getByText(/4 organizations/).waitFor();
  await click(guest, "View record ↗");
  await guest.getByText("Original record").waitFor();
  console.log("Directory OK");
  async function signup(role) {
    let p = await visit();
    await click(p, "Sign Up");
    await p.selectOption("[name=role]", role);
    for (let [k, v] of Object.entries({
      name: role,
      phone: "0555000000",
      wilaya: "Blida",
      commune: "Blida",
      email: role + "@example.test",
      password: "test-only",
    }))
      await fill(p, k, v);
    if (role !== "contributor") {
      await fill(p, "address", "Blida Centre");
      for (let id of [1, 4, 6, 10])
        await p.locator('[name=preferences][value="' + id + '"]').check();
    }
    if (role === "industry")
      for (let k of ["company", "responsible", "sector", "description"])
        await fill(p, k, "Example " + k);
    await click(p, "Register");
    await p.locator("aside").waitFor();
    console.log(role, "registered");
    return p;
  }
  const c = await signup("collector"),
    a = await signup("contributor"),
    i = await signup("industry");
  await go(a, "Overview");
  await a
    .getByText(/SARL SOCAPLAST/)
    .first()
    .waitFor();
  await a.getByPlaceholder(/Try PET/).fill("plastique");
  await a.getByText("Message industry").first().click();
  await fill(a, "body", "Can you accept PET?");
  await click(a, "Send message");
  await a.getByText(/Saved successfully/).waitFor();
  await go(i, "Inbox");
  await i.getByText(/Can you accept PET/).waitFor();
  await go(a, "Outlook");
  await a.getByText("16.51%").waitFor();
  await a
    .getByText(/75 – 105 DZD/)
    .first()
    .waitFor();
  await go(a, "Report");
  assert.equal(await a.locator("form input,form select").count(), 6);
  await a.context().grantPermissions(["geolocation"]);
  await a.context().setGeolocation({ latitude: 36.47, longitude: 2.83 });
  await click(a, "Use my location");
  await a.getByText(/GPS accuracy/).waitFor();
  await a.selectOption("[name=purpose]", "Polluted area");
  await click(a, "Publish report");
  await firstSite(a);
  async function firstSite(p) {
    await p
      .getByText("Polluted area in Blida", { exact: true })
      .first()
      .waitFor();
  }
  console.log("Contributor GPS, direct message and regional figures OK");
  await go(c, "Overview");
  await c
    .getByText(/same commune/)
    .first()
    .waitFor();
  await publish(c, "Collection", "1", 300);
  await c
    .getByText(/Possible destinations/)
    .first()
    .click();
  await c
    .getByText(/Preliminary material/)
    .first()
    .waitFor();
  await go(i, "Publish");
  await i.selectOption("[name=kind]", "Demand");
  await i.selectOption("[name=unit]", "tonnes");
  await i.selectOption("[name=material]", "10");
  for (let [k, v] of Object.entries({
    title: "PET needed",
    kg: "2",
    location: "Blida",
    description: "Clean PET",
  }))
    await fill(i, k, v);
  await click(i, "Estimate & save draft");
  await i
    .getByText(/2,000 kg/)
    .first()
    .waitFor();
  await click(i, "Publish listing");
  await i.getByText("Published", { exact: true }).first().waitFor();
  await go(c, "Overview");
  await c.getByText("PET needed", { exact: true }).first().waitFor();
  await go(admin, "Imports");
  await admin
    .locator("input[type=file]")
    .setInputFiles("algeria_recycling_clean.csv");
  await click(admin, "Preview import");
  await admin.getByText(/50 rows/).waitFor();
  await click(admin, "Confirm import");
  await admin.getByText(/Imported 0 records/).waitFor();
  console.log("New registration, regional matching, destinations, PET, CSV OK");
};
