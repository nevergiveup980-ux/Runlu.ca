const assert = require("node:assert/strict");
const { chromium, devices } = require(process.env.FOS_PLAYWRIGHT || "playwright");
const base = process.env.FOS_TEST_URL || "http://127.0.0.1:3000";
const options = process.env.FOS_CHROMIUM ? {executablePath: process.env.FOS_CHROMIUM} : {};

(async () => {
  const browser = await chromium.launch(options);
  try {
    for (const [name, settings] of [
      ["desktop", {viewport:{width:1440,height:950}}],
      ["iPhone 13 profile", {...devices["iPhone 13"], defaultBrowserType: undefined}],
      ["iPad profile", {...devices["iPad Mini"], defaultBrowserType: undefined}]
    ]) {
      const page = await browser.newPage(settings);
      const errors = [];
      const forbidden = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route("**/*", route => {
        const url = new URL(route.request().url());
        if (url.origin === base && url.pathname.startsWith("/flooring-demo/")) return route.continue();
        forbidden.push(url.pathname);
        return route.abort();
      });
      page.on("dialog", dialog => dialog.accept());
      await page.addInitScript(() => { window.print = () => { window.printCalled = true; }; });
      await page.goto(base + "/flooring-demo/");
      const click = label => page.getByRole("button", {name: label, exact:true}).first().click();
      const field = label => page.getByLabel(label, {exact:true});
      assert.equal(await page.getByText("RUNLU FLOORING OS V1.0 Public Beta", {exact:true}).count(), 1);
      assert.equal(await page.getByText("DEMO MODE", {exact:true}).count(), 1);
      assert.equal(await page.locator("#guide").evaluate(node => node.open), true);
      await click("Close quick start");
      assert.equal(await page.locator("#guide").evaluate(node => node.open), false);
      await page.reload();
      assert.equal(await page.locator("#guide").evaluate(node => node.open), false);
      await page.locator("#guide summary").click();
      assert.equal(await page.locator("#guide").evaluate(node => node.open), true);
      await click("Add");
      await field("Name").fill("Fictional Test Client");
      await field("Inquiry or fictional contact").fill("fixture@example.invalid");
      await click("Save");
      const client = page.locator("article").filter({hasText:"Fictional Test Client"});
      await client.getByRole("button", {name:"Edit"}).click();
      await field("Name").fill("Edited Fictional Client");
      await click("Save");
      await page.locator("article").filter({hasText:"Edited Fictional Client"}).getByRole("button", {name:"Start quote"}).click();
      await field("Units").fill("2");
      await field("Unit price (CAD)").fill("34.25");
      await field("Room or zone").fill("Demo kitchen");
      await field("Site conditions and prep").fill("Fictional subfloor preparation");
      await click("Add material line");
      await page.locator('[name="material1"]').selectOption("2");
      await page.locator('[name="unit1"]').fill("5");
      await click("Save");
      const job = page.locator("article").filter({hasText:"Edited Fictional Client"});
      const step = label => job.getByRole("button", {name: label, exact:true}).click();
      await step("Print / Save PDF");
      assert.equal(await page.evaluate(() => window.printCalled), true);
      assert.match(await page.locator("#print-sheet").textContent(), /Demo kitchen.*Fictional subfloor preparation/s);
      assert.equal(await page.locator("#print-sheet tbody tr").count(), 2);
      if (name === "desktop") {
        const pdf = await page.pdf({format:"A4"});
        assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
      }
      await page.locator("#attention-list li").filter({hasText:"Edited Fictional Client"}).getByRole("button").click();
      assert.equal(await page.getByRole("heading", {name:"Quotes",exact:true}).count(), 1);
      await step("Convert to order");
      await step("Create purchase order");
      await step("Send to receiving");
      await page.locator('[name="source1"]').selectOption("2");
      await click("Save");
      await step("Receive materials");
      await page.locator('[name="receipt0"]').fill("1");
      await page.locator('[name="receipt1"]').fill("0");
      await click("Save");
      assert.match(await job.innerText(), /1\/2/);
      await page.getByRole("button", {name:/Materials pending · 1/}).click();
      assert.match(await page.locator("#attention-list").innerText(), /Edited Fictional Client/);
      await click("Purchasing");
      await step("Print / Save PDF");
      assert.match(await page.locator("#print-sheet").textContent(), /Supplier.*Pending|Supplier.*Remaining/s);
      assert.doesNotMatch(await page.locator("#print-sheet").textContent(), /34\.25/);
      await click("Inventory");
      await step("Receive materials");
      await click("Save");
      await page.getByRole("button", {name:/Ready for installation · 1/}).click();
      assert.match(await page.locator("#attention-list").innerText(), /Edited Fictional Client/);
      await step("Complete installation");
      await field("Installation date").fill("2026-12-21");
      await click("Save");
      await step("Issue demo invoice");
      await step("Record payment");
      await field("Payment amount (CAD)").fill("20");
      await click("Save");
      assert.match(await job.innerText(), /53\.50/);
      assert.match(await page.locator("#metrics").innerText(), /Invoiced balance\s+[^\n]*53\.50/);
      await page.getByRole("button", {name:/Awaiting payment · 1/}).click();
      assert.match(await page.locator("#attention-list").innerText(), /Edited Fictional Client/);
      await step("Record payment");
      await click("Save");
      assert.match(await job.innerText(), /Paid.*0\.00/s);
      await click("Management");
      assert.match(await page.locator("#records").innerText(), /Session activity/);
      for (const locale of ["zh","zh-Hant","fr","es","en"]) {
        await page.locator("#language").selectOption(locale);
        assert.equal(await page.locator("html").getAttribute("lang"), locale === "zh" ? "zh-CN" : locale);
        const guide = await page.locator("#guide summary").innerText();
        assert.ok(guide.length);
        if (locale !== "en") assert.notEqual(guide, "Quick start and usage");
        for (const tab of await page.locator("#modules button").all()) {
          await tab.click();
          assert.ok(await page.locator("#heading").innerText());
          assert.ok(await page.locator("#description").innerText());
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
      }
      await page.reload();
      assert.equal(await page.getByText("Edited Fictional Client", {exact:true}).count(), 1);
      await click("Add");
      await field("Name").fill("Delete Fixture");
      await click("Save");
      await page.locator("article").filter({hasText:"Delete Fixture"}).getByRole("button", {name:"Delete"}).click();
      assert.equal(await page.getByText("Delete Fixture", {exact:true}).count(), 0);
      await click("Reset demo data");
      assert.equal(await page.getByText("Edited Fictional Client", {exact:true}).count(), 0);
      assert.deepEqual(errors, []);
      assert.deepEqual(forbidden, []);
      console.log("PASS", name, "nine modules, quote-to-payment, CRUD, five locales, reset, zero external requests");
      await page.close();
    }
    const page = await browser.newPage();
    await page.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    await page.goto(base + "/flooring-business-os.html");
    assert.equal(await page.locator('#flooringInterestForm').count(), 1);
    assert.equal(await page.locator('a[href="#interest"]').count() > 0, true);
    assert.equal(await page.locator('#workflow').count(), 1);
    assert.equal(await page.locator('#demo-editions').count(), 1);
    await page.locator("[data-runlu-language-select]").selectOption("fr");
    await page.getByRole("link", {name:"Lancer la démo gratuite"}).click();
    await page.waitForURL(url => url.pathname === "/flooring-demo/" && url.searchParams.get("lang") === "fr");
    await page.locator('html[lang="fr"]').waitFor();
    console.log("PASS existing product page, beta form and localized demo navigation");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
