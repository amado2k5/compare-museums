const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("fs"),
  path = require("path"),
  url = process.env.TEST_URL || "http://127.0.0.1:4173/";
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage(),
      errors = [],
      foreign = [];
    p.setDefaultTimeout(4000);
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e.message);
    });
    p.on("request", (r) => {
      if (
        !r.url().startsWith("blob:" + url) &&
        !r.url().startsWith(url) &&
        !r.url().startsWith("data:")
      )
        foreign.push(r.url());
    });
    const go = (s) => p.goto(url + s),
      btn = (a) => p.locator('[data-act="' + a + '"]'),
      click = (a) => btn(a).first().click();
    await go("");
    const axe = async () => {
      await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      let r = await p.evaluate(async () =>
        (await axe.run()).violations.map((x) => [
          x.id,
          x.nodes[0].html.slice(0, 110),
        ]),
      );
      if (r.length) errors.push(r);
    };
    for (let [name, width, height] of [
      ["laptop", 1440, 960],
      ["phone", 390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      for (let theme of ["light", "dark"]) {
        await p.evaluate(() => document.fonts.ready);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        if (process.env.SHOTS)
          await p.screenshot({
            path: path.join(process.env.SHOTS, name + "-" + theme + ".png"),
          });
        await axe();
        await click("theme");
      }
    }
    await click("cell:0:0");
    assert.match(await p.locator("dialog").innerText(), /USCCB/);
    await p.keyboard.press("Escape");
    await click("add");
    await click("pick:Buddhism");
    assert.equal(await p.locator("thead th").count(), 5);
    await click("pivot");
    assert.equal(await p.locator("tbody tr").count(), 4);
    await click("undo");
    await click("redo");
    await click("pivot");
    await click("reading");
    assert.equal(await p.locator(".finding").count(), 12);
    await click("matrix");
    await p.selectOption("#Filter", "2");
    assert.equal(await p.locator("tbody tr").count(), 0);
    await p.selectOption("#Filter", "0");
    await click("table");
    await click("save");
    await p.fill("#name", "Test");
    await click("store");
    await click("close");
    await go("countries/egypt/yemen/");
    assert.equal(await p.locator("thead th").count(), 3);
    await click("map");
    await p.waitForSelector(".result");
    await click("table");
    await p.selectOption("#Topic", "3");
    await click("export");
    for (let i = 0; i < 22; i++) {
      if (i === 9) {
        await p.reload();
        await click("export");
        continue;
      }
      if (i === 18) {
        await p.reload();
        await click("export");
      }
      let [dl] = await Promise.all([
        p.waitForEvent("download"),
        click("file:" + i),
      ]);
      const f = await dl.path();
      assert(fs.statSync(f).size > 10);
      if (i === 16)
        assert.equal(fs.readFileSync(f).subarray(0, 4).toString(), "PAR1");
      if (i === 2) {
        let wb = new (require("exceljs").Workbook)();
        await wb.xlsx.readFile(f);
        assert.equal(wb.worksheets.length, 4);
      }
      if (i === 3)
        assert(JSON.parse(fs.readFileSync(f))[0].URL.startsWith("https://"));
    }
    await click("close");
    await go("faiths/#%3Cscript%3E");
    assert.equal(await p.locator("thead th").count(), 4);
    await go("what-if/journey/");
    assert.equal(await p.locator("tbody tr").count(), 8);
    await go("coverage/");
    assert.equal(await p.locator("tbody tr").count(), 15);
    await go("tours/");
    await p.locator("article a").first().click();
    await p.waitForSelector(".finding");
    console.log(JSON.stringify({ errors, foreign }));
    assert.equal(errors.length + foreign.length, 0);
  } finally {
    await browser.close();
  }
})();
