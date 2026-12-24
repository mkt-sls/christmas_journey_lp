// Browser check of the final page (src/render/ended.js, from 4 January): every market x width.
//
//   node scripts/check-ended.mjs [--widths=320x568,390x844] [--markets=DE,RU] [--shots=DIR]
//
// Fails when: the page scrolls sideways; a text leaves the screen or is wider than its box; the title takes more than 2 lines; the
// button wraps, is under 44px, is below the fold or has a wrong link; Santa covers a text or the button or is cut off; the middle of
// his board's underside is more than 2px off the golden line; a gift, a step or the old message is still there.
// Then, once, on EN_GBP: the live switch at midnight of 4 January with a card open, a resize across 1024px, a language change.
// Playwright is not a project dependency: PLAYWRIGHT_MODULE / CHROME as in scripts/check-santa.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW = process.env.PLAYWRIGHT_MODULE || path.join(process.env.LOCALAPPDATA || '', 'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright/index.mjs');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  ({ chromium } = await import(pathToFileURL(PW).href));
}

const arg = (name) => process.argv.slice(2).find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const SIZES = (arg('widths') || '320x568,360x740,390x844,430x932,768x1024,1024x768,1366x768,1440x900,1920x930,2560x1440').split(',').map((s) => s.split('x').map(Number));
const ONLY = arg('markets')?.split(',');
const SHOTS = arg('shots');
const MARKETS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/markets.json'), 'utf8')).map((m) => m.id).filter((m) => !ONLY || ONLY.includes(m));

/** Runs in the page: list of problems + a few numbers. */
function measure() {
  const bad = [];
  const vw = document.documentElement.clientWidth;
  const q = (s) => document.querySelector(s);
  const box = (el) => el.getBoundingClientRect();
  const lines = (el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    return [...r.getClientRects()].filter((x) => x.width && x.height);
  };
  if (document.documentElement.scrollWidth > vw) bad.push(`scrolls sideways ${document.documentElement.scrollWidth} > ${vw}`);
  for (const s of ['.gift', '.step', '.route-stage', '.intro__ended', '.overlay']) if (q(s)) bad.push(`${s} still on the page`);
  const page = q('.page');
  const z = Number(getComputedStyle(page).zoom) || 1;
  const texts = ['.ended__campaign', '.ended__title', '.ended__thanks', '.ended__cta', '.legal p'].map((s) => [s, q(s), lines(q(s))]);
  for (const [s, el, ls] of texts) {
    if (!el.textContent.trim() || /undefined/.test(el.textContent)) bad.push(`${s} empty`);
    for (const l of ls) if (l.left < 8 || l.right > vw - 8) bad.push(`${s} leaves the screen ${Math.round(l.left)}..${Math.round(l.right)}`);
  }
  // inline boxes of one line can have different tops (the gold span has padding): count lines by their middles, 10px apart
  const count = (ls) => ls.map((l) => (l.top + l.bottom) / 2).sort((a, b) => a - b).filter((y, i, a) => i === 0 || y - a[i - 1] > 10 * z).length;
  if (count(texts[0][2]) > 2) bad.push(`title on ${count(texts[0][2])} lines`);
  if (count(texts[3][2]) > 1) bad.push('button text wraps');
  const cta = q('.ended__cta');
  const c = box(cta);
  if (c.height < 44) bad.push(`button ${c.height}px high`);
  if (c.bottom > innerHeight) bad.push(`button below the fold (${Math.round(c.bottom)} > ${innerHeight})`);
  if (cta.href !== 'https://jack-pot.cc/' || cta.target) bad.push(`button link ${cta.href} ${cta.target}`);
  // Santa: opaque area is about the image box; the sack starts ~10% in, so 10% is taken off each side
  const s = box(q('.ended__santa'));
  if (s.left < 0 || s.right > vw + 1) bad.push(`Santa cut off ${Math.round(s.left)}..${Math.round(s.right)}`);
  for (const [n, , ls] of texts.concat([['button', null, [c]]])) {
    for (const l of ls) if (l.right > s.left + s.width * 0.1 && l.left < s.right - s.width * 0.1 && l.bottom > s.top && l.top < s.bottom) bad.push(`Santa over ${n}`);
  }
  // middle of the board's underside (198,288.5 of 440x327) to the nearest point of the drawn path
  const p = q('.ended__ride path');
  const svg = box(q('.ended__ride svg'));
  const vb = q('.ended__ride svg').viewBox.baseVal;
  const bx = s.left + s.width * 0.45;
  const by = s.top + s.height * 0.882;
  let gap = Infinity;
  for (let d = 0, len = p.getTotalLength(); d < len; d += 0.5) {
    const t = p.getPointAtLength(d);
    gap = Math.min(gap, Math.hypot(svg.left + (t.x * svg.width) / vb.width - bx, svg.top + (t.y * svg.height) / vb.height - by));
  }
  if (gap > 2) bad.push(`board ${gap.toFixed(1)}px off the line`);
  return { bad: [...new Set(bad)], gap: +gap.toFixed(2), scroll: document.documentElement.scrollHeight - innerHeight };
}

const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5199, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: CHROME });
let fails = 0;
let runs = 0;
const report = (name, bad) => {
  runs++;
  if (bad.length) fails++;
  if (bad.length) console.log(`FAIL ${name}: ${bad.join('; ')}`);
};
const settle = async (page) => {
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]));
  await page.waitForTimeout(150);
};
try {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const checkSize = async ([width, height]) => {
    const phone = width < 1024;
    const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone });
    const errors = [];
    page.on('pageerror', (e) => errors.push(`page error ${e.message}`));
    let maxGap = 0;
    let maxScroll = 0;
    for (const market of MARKETS) {
      await page.goto(`${base}?date=2027-01-04&market=${market}`, { waitUntil: 'load' });
      await page.waitForSelector('.ended');
      await settle(page);
      const r = await page.evaluate(measure);
      maxGap = Math.max(maxGap, r.gap);
      maxScroll = Math.max(maxScroll, r.scroll);
      report(`${market} ${width}x${height}`, r.bad.concat(errors.splice(0)));
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${width}-${market}.png`) });
    }
    console.log(`${width}x${height}: ${MARKETS.length} markets, board max ${maxGap}px off the line, vertical scroll max ${maxScroll}px`);
    await page.close();
  };
  // three light pages at a time in one browser (this machine is short on RAM: do not raise it)
  const queue = [...SIZES];
  await Promise.all([0, 1, 2].map(async () => {
    while (queue.length) await checkSize(queue.shift());
  }));

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}?date=2027-01-03T23:59:54&market=EN_GBP`, { waitUntil: 'networkidle' });
  const before = await page.$('.ended');
  await page.click('.gift--active');
  await page.waitForSelector('.card');
  await page.waitForSelector('.ended', { timeout: 15000 });
  await settle(page);
  report('live switch at midnight, card open', [...(before ? ['final page already on 3 January'] : []), ...(await page.evaluate(measure)).bad, ...((await page.evaluate(() => document.getElementById('app').inert)) ? ['page left inert'] : []), ...errors.splice(0)]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForSelector('.page[data-layout="mobile"] .ended');
  await settle(page);
  report('resize 1440 -> 390', [...(await page.evaluate(measure)).bad, ...errors.splice(0)]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForSelector('.page[data-layout="desktop"] .ended');
  await page.click('#market-btn');
  await page.click('[data-market="DE"]');
  await page.waitForFunction(() => document.querySelector('.ended__cta')?.textContent === 'Zu Jackpot');
  await settle(page);
  report('language change to DE', [...(await page.evaluate(measure)).bad, ...errors.splice(0)]);
  await page.close();
} finally {
  await browser.close();
  await server.close();
}
console.log(`${runs - fails}/${runs} pass`);
process.exitCode = fails ? 1 : 0;
