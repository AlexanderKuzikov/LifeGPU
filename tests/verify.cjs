"use strict";

let puppeteer;
try {
  puppeteer = require("puppeteer-core");
} catch (e) {
  puppeteer = require("D:/GitHub/node_modules/puppeteer-core");
}

const fs = require("fs");
const EDGE_CANDIDATES = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe"
];
const EDGE = EDGE_CANDIDATES.find(p => fs.existsSync(p));
if (!EDGE) { console.error("No Edge/Chrome found"); process.exit(2); }

const URL = "file:///" + __dirname.replace(/\\/g, "/").replace(/^([A-Za-z]):/, (_, d) => d.toUpperCase() + ":") + "/../index.html";
const SHOT = require("path").join(__dirname, "..", "docs", "screenshot.png");

const results = [];
function check(name, ok, extra = "") {
  results.push({ name, ok: !!ok, extra: String(extra) });
  console.log((ok ? "PASS" : "FAIL") + "  " + name + (extra ? "  [" + extra + "]" : ""));
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: true,
    args: [
      "--use-angle=d3d11",
      "--enable-unsafe-swiftshader",
      "--window-size=1920,1080",
      "--force-color-profile=srgb"
    ]
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    const errors = [];
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", e => errors.push("PAGEERROR: " + e.message));

    await page.goto(URL, { waitUntil: "load", timeout: 30000 });
    await new Promise(r => setTimeout(r, 3000));

    const fatalVisible = await page.evaluate(() => document.getElementById("fatal").style.display === "flex");
    check("Инициализация без fatal", !fatalVisible, await page.evaluate(() => document.getElementById("fatal").textContent.slice(0, 200)));
    if (fatalVisible) throw new Error("fatal");

    try { await page.screenshot({ path: SHOT }); console.log("SHOT  " + SHOT); } catch (e) {}

    const s0 = await page.evaluate(() => __life.stats());
    check("GPU: симуляция идёт (gen > 100 за 3с)", s0.gen > 100, "gen=" + s0.gen + " rule=" + s0.rule);

    const pr = await page.evaluate(() => __life.probe());
    check("GPU: рендер не чёрный", pr.nonBlack > pr.w * pr.h * 0.02, "nonBlack=" + pr.nonBlack + "/" + (pr.w * pr.h));

    const rle = await page.evaluate(() => {
      const cnt = m => m.reduce((a, r) => a + r.reduce((x, v) => x + v, 0), 0);
      return PATTERNS.map(p => ({ name: p.name, h: p.mat.length, w: p.mat[0].length, cells: cnt(p.mat) }));
    });
    const expect = {
      "Глайдер": [3, 3, 5], "LWSS": [4, 5, 9], "Пушка Госпера": [9, 36, 36],
      "R-пентино": [3, 3, 5], "Жёлудь": [3, 7, 7], "Diehard": [3, 8, 7],
      "Пульсар": [13, 13, 48], "Пентадекатлон": [1, 10, 10], "Блок": [2, 2, 4]
    };
    for (const p of rle) {
      const e = expect[p.name];
      check("RLE: " + p.name, e && p.h === e[0] && p.w === e[1] && p.cells === e[2],
        p.h + "x" + p.w + " cells=" + p.cells + " want=" + (e ? e.join("x") : "?"));
    }

    const cpu = await page.evaluate(() => {
      function cpuLife(cells, N, gens, birth, surv, cx, cy) {
        let a = new Uint8Array(N * N), b = new Uint8Array(N * N);
        for (const [x, y] of cells) a[((cy + y) % N) * N + ((cx + x) % N)] = 1;
        const pop = arr => { let s = 0; for (let i = 0; i < arr.length; i++) s += arr[i]; return s; };
        const pops = [pop(a)];
        for (let g = 0; g < gens; g++) {
          for (let y = 0; y < N; y++) {
            const ym = ((y - 1 + N) % N) * N, y0 = y * N, yp = ((y + 1) % N) * N;
            for (let x = 0; x < N; x++) {
              const xm = (x - 1 + N) % N, xp = (x + 1) % N;
              const n = a[ym + xm] + a[ym + x] + a[ym + xp] + a[y0 + xm] + a[y0 + xp] + a[yp + xm] + a[yp + x] + a[yp + xp];
              b[y0 + x] = a[y0 + x] ? (surv >> n) & 1 : (birth >> n) & 1;
            }
          }
          const t = a; a = b; b = t;
          pops.push(pop(a));
        }
        const final = [];
        for (let i = 0; i < a.length; i++) if (a[i]) final.push([i % N, (i / N) | 0]);
        return { pops, final };
      }
      const cells = m => { const out = []; m.forEach((r, y) => r.forEach((v, x) => { if (v) out.push([x, y]); })); return out; };
      const P = Object.fromEntries(PATTERNS.map(p => [p.name, p.mat]));
      return {
        block: cpuLife(cells(P["Блок"]), 64, 10, 8, 12, 30, 30).pops,
        glider: cpuLife(cells(P["Глайдер"]), 64, 4, 8, 12, 10, 10),
        diehard: cpuLife(cells(P["Diehard"]), 200, 130, 8, 12, 100, 100).pops,
        gun: cpuLife(cells(P["Пушка Госпера"]), 512, 60, 8, 12, 200, 200).pops,
        lwss: cpuLife(cells(P["LWSS"]), 128, 20, 8, 12, 30, 30).pops
      };
    });

    check("CPU: блок — still life", cpu.block.every(p => p === 4), cpu.block.join(","));
    const glCells = cpu.glider.final.map(c => c[0] + "," + c[1]).sort();
    const wantGl = ["12,11", "13,12", "11,13", "12,13", "13,13"].sort();
    check("CPU: глайдер — период 4, сдвиг (1,1)",
      cpu.glider.pops.every(p => p === 5) && JSON.stringify(glCells) === JSON.stringify(wantGl),
      glCells.join(" "));
    check("CPU: diehard вымирает к поколению 130", cpu.diehard[130] === 0 && cpu.diehard[129] > 0,
      "pop129=" + cpu.diehard[129] + " pop130=" + cpu.diehard[130]);
    check("CPU: пушка Госпера стреляет", cpu.gun[0] === 36 && cpu.gun[30] >= 41 && cpu.gun[60] > cpu.gun[30],
      "pop0=" + cpu.gun[0] + " pop30=" + cpu.gun[30] + " pop60=" + cpu.gun[60]);
    check("CPU: LWSS — корабль (pop 9 каждые 4 поколений)",
      cpu.lwss[0] === 9 && cpu.lwss[4] === 9 && cpu.lwss[8] === 9 && cpu.lwss[16] === 9 && cpu.lwss[20] === 9,
      "pops4=" + cpu.lwss[4] + " pops20=" + cpu.lwss[20]);

    await page.evaluate(() => { __life.setPaused(true); __life.setGrid(1024); });

    await page.evaluate(() => { __life.clear(); __life.stampAt("Блок", 500, 500); __life.step(10); });
    const popBlock = await page.evaluate(() => __life.countPop());
    check("GPU: блок — still life", popBlock === 4, "pop=" + popBlock);

    await page.evaluate(() => { __life.stampAt("Глайдер", 800, 800); __life.step(4); });
    const popGl = await page.evaluate(() => __life.countPop());
    check("GPU: глайдер живёт", popGl === 9, "pop=" + popGl);

    await page.evaluate(() => { __life.clear(); __life.stampAt("Diehard", 512, 512); __life.step(130); });
    const popDh = await page.evaluate(() => __life.countPop());
    check("GPU: diehard вымер", popDh === 0, "pop=" + popDh);

    await page.evaluate(() => { __life.clear(); __life.stampAt("Пушка Госпера", 512, 512); __life.step(60); });
    const popGun = await page.evaluate(() => __life.countPop());
    check("GPU: пушка стреляет", popGun >= 46, "pop=" + popGun);

    await page.evaluate(() => { __life.clear(); __life.paint(0.5, 0.5, 1); });
    const paintCells = await page.evaluate(() => __life.cells());
    const pcx = paintCells.reduce((s, c) => s + c[0], 0) / Math.max(1, paintCells.length);
    const pcy = paintCells.reduce((s, c) => s + c[1], 0) / Math.max(1, paintCells.length);
    check("GPU: кисть ставится в центр (0.5, 0.5)",
      paintCells.length > 30 && Math.abs(pcx - 512) < 6 && Math.abs(pcy - 512) < 6,
      "n=" + paintCells.length + " center=(" + Math.round(pcx) + "," + Math.round(pcy) + ")");

    await page.evaluate(() => { __life.setRule("B36/S23"); __life.randomize(0.2); __life.setPaused(false); });
    await new Promise(r => setTimeout(r, 1200));
    const s2 = await page.evaluate(() => __life.stats());
    check("Переключение правила и сетки", s2.grid === 1024 && s2.rule === "B36/S23" && s2.gen > 0,
      "grid=" + s2.grid + " rule=" + s2.rule + " gen=" + s2.gen);

    check("Ошибок консоли нет", errors.length === 0, errors.slice(0, 3).join(" | "));
  } finally {
    await browser.close();
  }

  const failed = results.filter(r => !r.ok);
  console.log("\n=== " + (results.length - failed.length) + "/" + results.length + " passed ===");
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error("FATAL: " + e.message); process.exit(2); });
