const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  let br = await chromium.launch({ channel: "chrome" });
  async function login(role) {
    let p = await br.newPage();
    p.setDefaultTimeout(4000);
    p.on("pageerror", (e) => console.log("ERROR", e));
    p.on("response", async (r) => {
      if (r.status() >= 400)
        console.log(r.url(), await r.text().catch(() => ""));
    });
    await p.goto("http://127.0.0.1:8126");
    await click(p, "Login");
    await fill(p, "email", role + "@eco.test");
    await fill(p, "password", "test-only");
    await click(p, "Sign in");
    await p.locator("main").waitFor();
    return p;
  }
  const fill = (p, k, v) =>
    p
      .locator("[name=" + k + "]")
      .first()
      .fill(String(v));
  const click = (p, t) => p.getByText(t, { exact: true }).first().click();
  const go = async (p, t) => {
    await p.reload();
    await p.locator("aside").waitFor();
    await p.getByRole("link", { name: t, exact: true }).click();
  };
  const first = (p) => p.locator(".lot").first();
  async function publish(p, kind, mat, kg) {
    if ((await p.locator("aside").innerText()).includes("My reports")) {
      await go(p, "Report");
      for (const k of ["wilaya", "commune", "location"])
        await fill(p, k, "Blida");
      await click(p, "Publish report");
      await first(p).getByText("Published").waitFor();
      return;
    }
    await go(p, "Publish");
    await p.selectOption("[name=kind]", kind);
    await p.selectOption("[name=material]", mat);
    await fill(p, "kg", kg);
    await fill(p, "title", "Test load");
    await fill(p, "wilaya", "Blida");
    await fill(p, "commune", "Blida");
    await fill(p, "location", "Annaba");
    await fill(p, "description", "Test lot " + kg);
    await click(p, "Estimate & save draft");
    await p.getByText("Publish listing").waitFor();
    console.log((await first(p).innerText()).slice(0, 200));
    await click(p, "Publish listing");
    await first(p).getByText("Published").waitFor();
  }
  const a = await login("contributor"),
    c = await login("collector"),
    i = await login("industry");
  await publish(a, "Collection", "2", 500);
  await go(c, "Marketplace");
  assert.match(await first(c).innerText(), /Site report/);
  await c.selectOption("[name=siteMaterial]", "2");
  await fill(c, "bidKg", 500);
  await fill(c, "siteExpense", 100);
  await fill(c, "siteMinutes", 45);
  await fill(c, "amount", 10000);
  await click(c, "Submit offer");
  await first(c)
    .getByText(/Pending/)
    .waitFor();
  await go(a, "Deals");
  assert.match(await first(a).innerText(), /9,900 DZD/);
  await click(a, "Accept offer");
  await first(a).getByText("Accepted", { exact: true }).first().waitFor();
  await go(c, "Deals");
  await fill(c, "scheduled", "2030-10-12");
  await click(c, "Schedule collection");
  await click(c, "Start collection");
  await fill(c, "kg", 500);
  await fill(c, "proceeds", 32500);
  await fill(c, "costs", 3000);
  await click(c, "Record collection");
  await c.getByText(/kg recorded/).waitFor();
  await go(a, "Deals");
  await click(a, "Confirm completion");
  await a.getByText(/Confirmed value/).waitFor();
  await go(c, "Deals");
  assert.match(await first(c).innerText(), /19,500/);
  console.log("A OK");
  await publish(i, "Supply", "1", 2000);
  await go(c, "Marketplace");
  await click(first(c), "Contact owner");
  await fill(c, "body", "Plastic pickup today?");
  await click(first(c), "Send message");
  await c.getByText("Saved successfully", { exact: false }).waitFor();
  await go(i, "Inbox");
  await i.getByText(/Plastic pickup/).waitFor();
  console.log("B OK");
  await publish(i, "Demand", "6", 1000);
  await go(c, "Marketplace");
  await fill(c, "amount", 15000);
  await click(c, "Submit offer");
  await first(c)
    .getByText(/Pending/)
    .waitFor();
  await go(i, "Deals");
  assert.match(await first(i).innerText(), /15,000/);
  console.log("C OK");
  let admin = await login("admin");
  await go(admin, "Settings");
  await fill(admin, "commission", 5);
  await click(admin, "Save fees");
  await admin.getByText(/Saved successfully/).waitFor();
  await go(admin, "Prices");
  await admin.getByText("Add material").waitFor();
  await require("./journey.cjs")({ br, admin, click, go, fill, publish });
  await br.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
