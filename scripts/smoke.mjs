// Checks that the site really works and answers quickly.
// Usage: node scripts/smoke.mjs https://dishpulse.vercel.app
const base = process.argv[2];
const SAMPLES = 20;
const P95_LIMIT_MS = 1500;

async function get(path) {
  const started = performance.now();
  const res = await fetch(new URL(path, base), {
    signal: AbortSignal.timeout(10_000),
    headers: { 'cache-control': 'no-cache' },
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  return { body, type: res.headers.get('content-type') ?? '', ms: performance.now() - started };
}

const home = await get('/');
if (!home.body.includes('id="root"')) throw new Error('Home page is missing the app container');

const assets = [...home.body.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
if (!assets.some((a) => a.endsWith('.js'))) throw new Error('Home page does not load the app code');
for (const asset of assets) {
  const { type } = await get(asset);
  if (type.includes('text/html')) throw new Error(`${asset} is missing`);
}

const times = [];
for (let i = 0; i < SAMPLES; i++) times.push((await get('/')).ms);
times.sort((a, b) => a - b);
// p95: 95% of requests were at least this fast
const p95 = Math.round(times[Math.ceil(SAMPLES * 0.95) - 1]);
console.log(JSON.stringify({ event: 'smoke.ok', base, assets: assets.length, p95_ms: p95 }));

// Slowness is reported by the daily check, but is never a reason to undo a release
if (process.argv.includes('--check-speed') && p95 > P95_LIMIT_MS) {
  throw new Error(`p95 is ${p95} ms, above the ${P95_LIMIT_MS} ms limit`);
}
