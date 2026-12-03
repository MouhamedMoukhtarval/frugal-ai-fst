/**
 * Low-end phone simulation in Chrome: 6× slower CPU, slow 3G, 360×640 screen.
 * Measures the first visit, answers on the slow CPU, the built-in 200-search
 * test, memory, scrolling under the glass header (blur vs solid) and an
 * airplane-mode reopen. Not a substitute for a real phone (the GPU is not
 * slowed down), but repeatable by anyone.
 *
 *   npm run build && npm run preview          (in another terminal)
 *   npm i --no-save playwright-core
 *   CHROME=/path/to/chrome node scripts/measure-low-end.mjs [url] [out.json]
 */
/* global console, document, performance, process, requestAnimationFrame */
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const URL = process.argv[2] ?? 'http://localhost:4173/';
const OUT = process.argv[3] ?? 'docs/measurements/simulated-low-end.json';
const CPU = 6;
// Chrome DevTools "Slow 3G"-like profile.
const NET = { offline: false, latency: 400, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8 };
const Q = ['Comment créer un mot de passe solide ?', 'arnaque par SMS', 'économiser mes données mobiles', 'utiliser hors ligne', 'mettre à jour mon téléphone', 'Wi-Fi public', 'sauvegarder mes photos', 'harcèlement en ligne'];

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: true });
const ctx = await browser.newContext({
  viewport: { width: 360, height: 640 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'fr-FR',
  userAgent: 'Mozilla/5.0 (Linux; Android 11; Go) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36',
});
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Network.enable');
await cdp.send('Performance.enable');
let bytes = 0;
let requests = 0;
cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; requests++; });
const throttle = async (net) => {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  if (net) await cdp.send('Network.emulateNetworkConditions', net);
};
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

const state = () => page.evaluate(() => {
  const s = document.querySelector('dalil-assistant').store.state;
  return { status: s.status, offlineReady: s.offlineReady, perf: s.perf, turns: s.turns.length };
});
const waitFor = (fn, arg, timeout = 60000) => page.waitForFunction(fn, arg, { timeout, polling: 50 });
const readyCheck = () => document.querySelector('dalil-assistant')?.store?.state.status === 'ready';

async function askTimed(q) {
  const input = page.locator('dalil-assistant').locator('#dl-question');
  const before = (await state()).turns;
  await input.fill(q);
  const t0 = await page.evaluate(() => performance.now());
  await input.press('Enter');
  // Until the reply is in the DOM and painted.
  await waitFor((n) => document.querySelector('dalil-assistant').shadowRoot.querySelectorAll('.turn').length > n, before);
  const t1 = await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(performance.now())))));
  return t1 - t0;
}

const r = { measuredAt: new Date().toISOString(), chrome: browser.version(), profile: { cpuSlowdown: CPU, network: 'slow 3G (400 ms RTT, 400 kbit/s)', screen: '360×640 @2x' } };

// 1. First visit online, slow 3G.
await throttle(NET);
const t0 = Date.now();
await page.goto(URL, { waitUntil: 'commit' });
await waitFor(readyCheck);
const tReady = Date.now() - t0;
await waitFor(() => document.querySelector('dalil-assistant').store.state.offlineReady);
const tOffline = Date.now() - t0;
const fcp = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null);
r.firstVisit = { firstPaintMs: Math.round(fcp), readyToAnswerMs: tReady, offlineReadyMs: tOffline, pageRequests: requests, pageBytes: bytes, note: 'pageBytes excludes the service worker precache download (not visible to the page)' };

// 2. Answers on the slow CPU (UI included).
await page.waitForTimeout(1500);
const answers = [];
for (const q of Q) answers.push(await askTimed(q));
answers.sort((a, b) => a - b);
r.answerWithRenderMs = { first: Math.round(answers[0]), median: Math.round(answers[Math.floor(answers.length / 2)]), max: Math.round(answers.at(-1)) };

// 3. Built-in benchmark (search only) and memory.
await page.evaluate(() => document.querySelector('dalil-assistant').store.benchmark(200));
r.benchmark = (await state()).perf.benchmark;
const metrics = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
r.memory = { jsHeapUsedMB: +(metrics.JSHeapUsedSize / 1048576).toFixed(1), domNodes: metrics.Nodes };

// 4. Scrolling under the glass header, with and without blur.
async function scrollFrames() {
  return page.evaluate(() => new Promise((resolve) => {
    const log = document.querySelector('dalil-assistant').shadowRoot.querySelector('.log');
    log.scrollTop = 0;
    const times = [];
    let last = performance.now();
    let dir = 1;
    const end = last + 3000;
    const step = (now) => {
      times.push(now - last);
      last = now;
      if (log.scrollTop + log.clientHeight >= log.scrollHeight - 2) dir = -1;
      if (log.scrollTop <= 0) dir = 1;
      log.scrollTop += dir * 12;
      if (now < end) requestAnimationFrame(step);
      else {
        times.shift();
        times.sort((a, b) => a - b);
        const p = (q) => times[Math.min(times.length - 1, Math.floor(q * times.length))];
        resolve({ frames: times.length, fps: Math.round(1000 / (times.reduce((s, t) => s + t, 0) / times.length)), medianMs: +p(0.5).toFixed(1), p95Ms: +p(0.95).toFixed(1), over50ms: times.filter((t) => t > 50).length });
      }
    };
    requestAnimationFrame(step);
  }));
}
r.scroll = { glass: await scrollFrames() };
await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
r.scroll.solid = await scrollFrames();
await cdp.send('Emulation.setEmulatedMedia', { features: [] });

// 5. Airplane mode: close and reopen.
await ctx.setOffline(true);
await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
const t2 = Date.now();
await page.reload({ waitUntil: 'commit' });
await waitFor(readyCheck);
const offReady = Date.now() - t2;
await page.waitForTimeout(500);
const offAnswer = await askTimed('Comment créer un mot de passe solide ?');
const kind = await page.evaluate(() => document.querySelector('dalil-assistant').store.state.turns.at(-1).answer.kind);
r.offlineReopen = { readyToAnswerMs: offReady, answerWithRenderMs: Math.round(offAnswer), answerKind: kind };

r.errors = errors;
writeFileSync(OUT, JSON.stringify(r, null, 2));
console.log(JSON.stringify(r, null, 2));
await browser.close();
