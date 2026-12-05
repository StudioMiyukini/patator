// Polish a11y : contrastes WCAG des textes visibles (titre, ferme, réglages, nuit) + parcours clavier. Liste les textes < 4,5:1 (3:1 si gros).
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/pwa.cjs
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', (x) => erreurs.push(String(x)));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const mesure = () => page.evaluate(() => {
    const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const fond = (el) => { for (let x = el; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c.length === 3 || (c[3] ?? 1) > 0.5) return c.slice(0, 3); if (getComputedStyle(x).backgroundImage !== 'none') return null; } return [255, 255, 255]; };
    const r = []; let n = 0, saute = 0;
    for (const el of document.querySelectorAll('body *')) {
      if (!el.offsetParent && el.tagName !== 'DIALOG') continue;
      const txt = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
      if (!txt) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity < 0.5) continue;
      const b = fond(el); if (!b) { saute++; continue; } n++;
      const a = lum(rgb(cs.color).slice(0, 3)), c = lum(b);
      const ratio = (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05);
      const gros = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700);
      if (ratio < (gros ? 3 : 4.5)) r.push(`${ratio.toFixed(2)} ${el.tagName}#${el.id}.${el.className} « ${txt.slice(0, 30)} » ${cs.color} / ${b}`);
    }
    return { mesures: n, sautes: saute, echecs: r };
  });
  await page.goto(base);
  const res = {};
  res.titre = await mesure();
  await page.click('#btn-reglages-titre'); await page.waitForTimeout(200);
  res.reglages = await mesure();
  await page.keyboard.press('Escape');
  // T286 : argument « contraste » = mesures en haut contraste + texte très grand + repères daltoniens
  const reglages = process.argv[2] === 'contraste' ? { son: false, musique: false, texte: 1.3, contraste: true, daltonien: true } : undefined;
  await page.evaluate((r) => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 60000, temps: 5000, patates: 5000, cumul: 1e6, clics: 200, nuits: 3, xp: 1e6, objets: { 'OBJ-01': 10, 'OBJ-02': 3 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'], ...(r ? { reglages: r } : {}) })), reglages);
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ }); if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(400);
  res.ferme = await mesure();
  // clavier : Tab jusqu'à Récolter puis Entrée
  let atteint = false;
  for (let i = 0; i < 40 && !atteint; i++) { await page.keyboard.press('Tab'); atteint = await page.evaluate(() => document.activeElement?.id === 'btn-recolter'); }
  const avant = await page.textContent('#nb-patates'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  res.clavier = { atteint, recolte: avant !== await page.textContent('#nb-patates') };
  await page.click('#btn-nuit'); await page.waitForTimeout(300);
  res.nuit = await mesure();
  console.log(JSON.stringify({ res, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
