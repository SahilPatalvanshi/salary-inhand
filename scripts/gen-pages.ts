// Build-time generator: static, crawlable pages for SEO / AEO / GEO.
// Runs after `vite build` with Node's built-in TypeScript support:
//   node scripts/gen-pages.ts
// Outputs into dist/: /salary/<n>-lpa-in-hand/ pages, /salary/ hub, sitemap.xml, robots.txt, llms.txt,
// and injects a static "popular salaries" section + FAQ schema into dist/index.html.

import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  calculate, oldRegimeTax, DEFAULT_INPUT, METRO_CITIES, CITY_PT,
  type SalaryInput, type SalaryResult,
} from '../src/tax.ts';
import { LAWS } from '../src/laws.ts';

// Change this once you have your final domain (or set SITE_URL in Vercel/Netlify env).
const SITE = (process.env.SITE_URL || 'https://inhand-salary.vercel.app').replace(/\/$/, '');
const TODAY = new Date().toISOString().slice(0, 10);
const TAX_YEAR = '2026-27';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

const LPAS = [...Array.from({ length: 48 }, (_, i) => i + 3), 60, 75, 100]; // 3..50, 60, 75, 100
const POPULAR = [5, 6, 8, 10, 12, 15, 18, 20, 25, 30, 40, 50];

// ---------- helpers ----------
const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const lakh = (n: number) => n >= 1e7 ? `${+(n / 1e7).toFixed(2)} crore` : `${+(n / 1e5).toFixed(2)} lakh`;
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const slug = (lpa: number) => `/salary/${lpa}-lpa-in-hand/`;
const url = (path: string) => SITE + path;

function write(rel: string, content: string) {
  const file = join(DIST, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content, 'utf8');
}

interface Row { lpa: number; ctc: number; r: SalaryResult; monthly: number; tax: number; regime: 'new' | 'old' }

function compute(lpa: number, over: Partial<SalaryInput> = {}): Row {
  const ctc = lpa * 100000;
  const r = calculate({ ...DEFAULT_INPUT, ctc, professionalTax: CITY_PT.Other, metroCity: false, ...over });
  const regime = r.best;
  return { lpa, ctc, r, regime, monthly: r.monthlyInHand[regime], tax: regime === 'new' ? r.newRegime.tax : r.oldRegime.tax };
}

// Deductions (beyond standard deduction + PT) needed for old regime to beat new regime.
function oldRegimeBreakEven(r: SalaryResult): number | null {
  const gross = r.fixedGross + r.variable;
  const base = Math.max(0, gross - 50000 - r.professionalTax);
  const target = r.newRegime.tax;
  if (oldRegimeTax(base) <= target) return 0;
  let lo = 0, hi = base;
  if (oldRegimeTax(base - hi) > target) return null;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (oldRegimeTax(base - mid) <= target) hi = mid; else lo = mid;
  }
  return Math.ceil(hi / 1000) * 1000;
}

// ---------- shared page chrome ----------
const THEME_SCRIPT = `<script>(function(){var t=localStorage.getItem('inhand.theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;})()</script>`;

const CSS = `
:root{--bg:#f5f4fb;--card:#fff;--text:#1e1b4b;--muted:#6b6a80;--line:#e5e3f0;--accent:#4338ca;--pos:#059669;--neg:#dc2626;--hero1:#1e1b4b;--hero2:#4338ca;--amt:#fde68a;--soft:#4338ca14;color-scheme:light;font-family:system-ui,-apple-system,'Segoe UI','Noto Sans','Noto Sans Devanagari',Roboto,sans-serif}
:root[data-theme=dark]{--bg:#0b0b17;--card:#15152a;--text:#ecebff;--muted:#9a99b8;--line:#2a2a48;--accent:#a5b4fc;--pos:#34d399;--neg:#f87171;--hero1:#312e81;--hero2:#6d28d9;--amt:#fcd34d;--soft:#a5b4fc1a;color-scheme:dark}
*{box-sizing:border-box}html{background:var(--bg);color:var(--text)}body{margin:0}
.wrap{max-width:880px;margin:0 auto;padding:16px}
a{color:var(--accent)}nav.crumbs{font-size:.82rem;color:var(--muted);margin:6px 0 14px}nav.crumbs a{text-decoration:none}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
.brand{font-weight:800;text-decoration:none;color:var(--text);display:flex;gap:8px;align-items:center}
.brand span{display:grid;place-items:center;width:32px;height:32px;border-radius:10px;background:var(--hero1);color:#fcd34d}
h1{font-size:clamp(1.4rem,4vw,2rem);letter-spacing:-.02em;margin:0 0 12px;line-height:1.2}
h2{font-size:1.15rem;margin:28px 0 10px}
.answer{background:linear-gradient(135deg,var(--hero1),var(--hero2));color:#fff;border-radius:18px;padding:20px}
.answer .big{font-size:clamp(2rem,7vw,3rem);font-weight:800;color:var(--amt);letter-spacing:-.03em}
.answer p{margin:6px 0 0;line-height:1.55;color:#e0e7ff}
.answer .hi{margin-top:10px;font-size:.95rem;color:#fde68a}
.cta{display:inline-block;margin-top:14px;background:#fff;color:#1e1b4b;font-weight:800;padding:10px 16px;border-radius:12px;text-decoration:none}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px}
table{width:100%;border-collapse:collapse;font-size:.92rem;font-variant-numeric:tabular-nums}
th{text-align:left;color:var(--muted);font-size:.76rem;text-transform:uppercase;letter-spacing:.04em;padding:6px 4px}
td{padding:8px 4px;border-top:1px solid var(--line)}td:not(:first-child),th:not(:first-child){text-align:right}
tr.neg td:not(:first-child){color:var(--neg)}tr.total td{font-weight:800;color:var(--pos);border-top:2px solid var(--text)}
tr.hl td{background:var(--soft);font-weight:700}
.kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.kv div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px}
.kv b{display:block;font-size:1.2rem;margin-top:2px}.kv small{color:var(--muted);font-size:.78rem}
ul.links{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:8px}
ul.links a{display:block;border:1px solid var(--line);background:var(--card);border-radius:999px;padding:6px 12px;text-decoration:none;font-weight:600;font-size:.88rem}
details{border-top:1px solid var(--line);padding:10px 0}summary{font-weight:700;cursor:pointer}details p{color:var(--muted);line-height:1.6;margin:8px 0 0}
p.note{color:var(--muted);font-size:.85rem;line-height:1.55}
ol{padding-left:20px}.laws ol{margin:0;padding-left:20px}.laws li{padding:8px 0;border-top:1px solid var(--line)}.laws li:first-child{border-top:0}.laws h3{font-size:.95rem;margin:0}.laws .cite{margin:2px 0 4px;font-size:.8rem;color:var(--accent);font-weight:600}.laws li p{margin:0;color:var(--muted);line-height:1.55;font-size:.9rem}
footer{text-align:center;color:var(--muted);font-size:.78rem;padding:30px 8px 40px}
`;

function layout(opts: { path: string; title: string; description: string; body: string; jsonld: object[] }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(opts.title)}</title>
<meta name="description" content="${esc(opts.description)}" />
<link rel="canonical" href="${url(opts.path)}" />
<meta name="robots" content="index,follow,max-snippet:-1" />
<meta property="og:title" content="${esc(opts.title)}" />
<meta property="og:description" content="${esc(opts.description)}" />
<meta property="og:url" content="${url(opts.path)}" />
<meta property="og:type" content="article" />
<meta name="twitter:card" content="summary" />
<meta name="theme-color" content="#1e1b4b" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
${THEME_SCRIPT}
<link rel="stylesheet" href="/salary/seo.css" />
${opts.jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body><div class="wrap">
<header class="top"><a class="brand" href="/"><span>₹</span>In-Hand Salary Calculator</a><a href="/salary/">All salaries</a></header>
${opts.body}
<footer>Estimates for Tax Year ${TAX_YEAR} (Income-tax Act 2025 &amp; Rules 2026) and the new Labour Codes. Not tax advice. Updated ${TODAY}.</footer>
</div></body></html>`;
}

const breadcrumb = (items: [string, string][]) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(path) })),
});
const faqLd = (faqs: [string, string][]) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

// Statutes applied, as schema.org Legislation objects (for search and AI answer engines).
const LEGISLATION = LAWS.map(l => ({
  '@type': 'Legislation', name: l.name, description: `${l.citation}. ${l.en}`,
  legislationJurisdiction: 'IN', inLanguage: 'en-IN',
}));
const lawsHtml = () => `
<h2 id="laws">Laws and rules applied</h2>
<div class="card laws"><ol>
${LAWS.map(l => `<li><h3>${esc(l.name)}</h3><p class="cite">${esc(l.citation)}</p><p>${esc(l.en)}</p></li>`).join('\n')}
</ol>
<p class="note">Provisions of the Income-tax Act, 2025 are referred to by their former 1961 Act section numbers for familiarity.</p></div>`;

const ASSUMPTIONS = `Assumptions: basic pay = 50% of CTC (new Labour Code minimum), HRA = 50% of basic, employer + employee PF at 12% of the ₹15,000 wage ceiling (₹1,800/month each), gratuity (4.81% of basic) included in CTC, ₹2,400/year professional tax, no variable pay. Your company's structure may differ.`;

// ---------- per-LPA page ----------
function lpaPage(lpa: number): string {
  const row = compute(lpa);
  const { r, ctc } = row;
  const label = `${lpa} LPA`;
  const regimeName = row.regime === 'new' ? 'new tax regime' : 'old tax regime';
  const yearly = row.monthly * 12;
  const fullPf = compute(lpa, { pfMode: 'full' });
  const basic40 = compute(lpa, { basicPct: 40 });
  const breakEven = oldRegimeBreakEven(r);
  const taxOnFixed = row.tax * (r.fixedGross / ((r.fixedGross + r.variable) || 1));

  const cityRows = [...METRO_CITIES, 'Other'].map(c => {
    const x = compute(lpa, { professionalTax: CITY_PT[c], metroCity: c !== 'Other' });
    return `<tr><td>${c === 'Other' ? 'Other cities' : c}</td><td>${inr(CITY_PT[c])}</td><td>${inr(x.monthly)}</td></tr>`;
  }).join('');

  const neighbours = [lpa - 2, lpa - 1, lpa + 1, lpa + 2].filter(n => LPAS.includes(n));

  const breakEvenText = breakEven === 0
    ? `The old regime gives equal or lower tax even without extra deductions.`
    : breakEven === null
      ? `At ${label}, the old regime cannot beat the new regime with normal deductions.`
      : `The old regime is better only if your total deductions (80C, 80D, HRA exemption, home-loan interest, NPS etc.) exceed about ${inr(breakEven)} a year. Otherwise choose the new regime.`;

  const faqs: [string, string][] = [
    [`What is the in-hand salary for ${label} in 2026?`,
      `For a CTC of ${inr(ctc)} (${label}), the in-hand salary is about ${inr(row.monthly)} per month, or ${inr(yearly)} a year, under the ${regimeName} for tax year ${TAX_YEAR}, assuming basic is 50% of CTC as per the new Labour Codes.`],
    [`How much income tax is payable on ${label} in ${TAX_YEAR}?`,
      row.tax === 0
        ? `Zero. With the ₹75,000 standard deduction your taxable income is ${inr(r.newRegime.taxableIncome)}, which is within the ₹12 lakh limit for the section 87A rebate in the new regime.`
        : `About ${inr(r.newRegime.tax)} a year (${inr(r.newRegime.tax / 12)} a month) in the new regime, including 4% cess, on a taxable income of ${inr(r.newRegime.taxableIncome)}. Without deductions the old regime tax would be ${inr(r.oldRegime.tax)}.`],
    [`Is the old or new tax regime better for ${label}?`, breakEvenText],
    [`How much PF is deducted from ${label} salary?`,
      `If PF is calculated on the ₹15,000 wage ceiling, ₹1,800 a month is deducted from your salary and your employer adds ₹1,800. If your company calculates PF on full basic (${inr(r.basic / 12)}/month), deduction rises to ${inr(fullPf.r.employeePf / 12)} a month and in-hand drops to about ${inr(fullPf.monthly)}.`],
    [`${lpa} लाख CTC पर हर महीने कितनी सैलरी हाथ में आएगी?`,
      `${lpa} लाख CTC पर नई टैक्स व्यवस्था (कर वर्ष ${TAX_YEAR}) में लगभग ${inr(row.monthly)} प्रति माह इन-हैंड सैलरी मिलेगी, यह मानते हुए कि बेसिक CTC का 50% है।`],
  ];

  const body = `
<nav class="crumbs"><a href="/">Home</a> / <a href="/salary/">Salaries</a> / ${label}</nav>
<h1>${label} In-Hand Salary 2026: ${inr(row.monthly)} per month</h1>

<section class="answer" id="answer">
  <div>Monthly in-hand on ₹${lpa} lakh CTC</div>
  <div class="big">${inr(row.monthly)}</div>
  <p><strong>Short answer:</strong> On a ${label} (${inr(ctc)}) CTC you take home about <strong>${inr(row.monthly)} per month</strong> (${inr(yearly)} a year) under the ${regimeName} for tax year ${TAX_YEAR}. Income tax is ${row.tax === 0 ? '<strong>zero</strong>' : `<strong>${inr(row.tax)}</strong> a year`}, and ${inr(r.employeePf / 12)} a month goes to your PF.</p>
  <p class="hi">${lpa} लाख CTC = लगभग ${inr(row.monthly)}/माह इन-हैंड (नई टैक्स व्यवस्था, 2026-27)</p>
  <a class="cta" href="/#ctc=${ctc}&city=Other">Customise this calculation</a>
</section>

<h2>Key numbers for ${label}</h2>
<div class="kv">
  <div><small>Monthly in-hand</small><b>${inr(row.monthly)}</b></div>
  <div><small>Yearly take-home</small><b>${inr(yearly)}</b></div>
  <div><small>Income tax / year</small><b>${inr(row.tax)}</b></div>
  <div><small>Effective tax rate</small><b>${((row.tax / ctc) * 100).toFixed(1)}%</b></div>
</div>

<h2>${label} salary breakup (monthly &amp; yearly)</h2>
<div class="card"><table>
<thead><tr><th>Component</th><th>Monthly</th><th>Yearly</th></tr></thead>
<tbody>
<tr><td>Basic (50% of CTC)</td><td>${inr(r.basic / 12)}</td><td>${inr(r.basic)}</td></tr>
<tr><td>HRA</td><td>${inr(r.hra / 12)}</td><td>${inr(r.hra)}</td></tr>
<tr><td>Special allowance</td><td>${inr(r.special / 12)}</td><td>${inr(r.special)}</td></tr>
<tr><td><strong>Gross salary</strong></td><td><strong>${inr(r.fixedGross / 12)}</strong></td><td><strong>${inr(r.fixedGross)}</strong></td></tr>
<tr class="neg"><td>Employee PF</td><td>−${inr(r.employeePf / 12)}</td><td>−${inr(r.employeePf)}</td></tr>
<tr class="neg"><td>Professional tax</td><td>−${inr(r.professionalTax / 12)}</td><td>−${inr(r.professionalTax)}</td></tr>
<tr class="neg"><td>Income tax (${row.regime} regime)</td><td>−${inr(taxOnFixed / 12)}</td><td>−${inr(taxOnFixed)}</td></tr>
<tr class="total"><td>In-hand salary</td><td>${inr(row.monthly)}</td><td>${inr(yearly)}</td></tr>
<tr><td>Employer PF (part of CTC)</td><td>${inr(r.employerPf / 12)}</td><td>${inr(r.employerPf)}</td></tr>
<tr><td>Gratuity (part of CTC)</td><td>${inr(r.gratuity / 12)}</td><td>${inr(r.gratuity)}</td></tr>
</tbody></table></div>

<h2>Old vs new tax regime for ${label}</h2>
<div class="card"><table>
<thead><tr><th></th><th>New regime</th><th>Old regime*</th></tr></thead>
<tbody>
<tr><td>Taxable income</td><td>${inr(r.newRegime.taxableIncome)}</td><td>${inr(r.oldRegime.taxableIncome)}</td></tr>
<tr><td>Income tax / year</td><td>${inr(r.newRegime.tax)}</td><td>${inr(r.oldRegime.tax)}</td></tr>
<tr class="total"><td>Monthly in-hand</td><td>${inr(r.monthlyInHand.new)}</td><td>${inr(r.monthlyInHand.old)}</td></tr>
</tbody></table>
<p class="note">*Old regime shown with only standard deduction, professional tax and PF under 80C. ${esc(breakEvenText)}</p></div>

<h2>${label} in-hand salary by city</h2>
<div class="card"><table>
<thead><tr><th>City</th><th>Prof. tax / yr</th><th>Monthly in-hand</th></tr></thead>
<tbody>${cityRows}</tbody></table>
<p class="note">Under the Income-tax Rules 2026, Mumbai, Delhi, Kolkata, Chennai, Bengaluru, Hyderabad, Pune and Ahmedabad get 50% HRA exemption (old regime only).</p></div>

<h2>New Labour Code impact on ${label}</h2>
<p>If your basic were 40% of CTC (common before the Labour Codes), in-hand would be about <strong>${inr(basic40.monthly)}</strong>/month. At 50% basic it is <strong>${inr(row.monthly)}</strong>/month, a difference of ${inr(Math.abs(basic40.monthly - row.monthly))}/month. Your gratuity rises by ${inr(r.gratuity - basic40.r.gratuity)} a year, which you get when you leave the job.</p>

<h2>Frequently asked questions</h2>
${faqs.map(([q, a]) => `<details open><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
${lawsHtml()}

<h2>Compare nearby salaries</h2>
<ul class="links">${neighbours.map(n => `<li><a href="${slug(n)}">${n} LPA in-hand</a></li>`).join('')}<li><a href="/salary/">All salaries</a></li></ul>

<p class="note">${esc(ASSUMPTIONS)}</p>`;

  return layout({
    path: slug(lpa),
    title: `${label} In-Hand Salary 2026-27: ${inr(row.monthly)}/month | New Labour Code`,
    description: `${label} CTC in-hand salary is about ${inr(row.monthly)} per month (${inr(yearly)}/yr) in tax year ${TAX_YEAR}. Tax: ${inr(row.tax)}. Full breakup, old vs new regime, city-wise in-hand and PF.`,
    body,
    jsonld: [
      faqLd(faqs),
      breadcrumb([['Home', '/'], ['Salaries', '/salary/'], [label, slug(lpa)]]),
      { '@context': 'https://schema.org', '@type': 'WebPage', name: `${label} In-Hand Salary 2026`, url: url(slug(lpa)), dateModified: TODAY, inLanguage: 'en-IN', citation: LEGISLATION },
    ],
  });
}

// ---------- hub page ----------
function tableRows(list: number[]) {
  return list.map(l => {
    const x = compute(l);
    return `<tr><td><a href="${slug(l)}">${l} LPA</a></td><td>${inr(x.ctc)}</td><td>${inr(x.monthly)}</td><td>${inr(x.tax)}</td></tr>`;
  }).join('');
}

function hubPage(): string {
  const faqs: [string, string][] = [
    ['How much salary is tax-free in 2026-27?', `Under the new regime, taxable income up to ₹12 lakh has zero tax because of the section 87A rebate. For salaried employees, adding the ₹75,000 standard deduction, gross salary up to about ₹12.75 lakh is tax-free.`],
    ['How do I calculate in-hand salary from CTC?', `In-hand = CTC − employer PF − gratuity − employee PF − professional tax − income tax. Under the new Labour Codes basic must be at least 50% of CTC, which raises PF and gratuity for many employees.`],
  ];
  const body = `
<nav class="crumbs"><a href="/">Home</a> / Salaries</nav>
<h1>CTC to In-Hand Salary Table 2026-27 (3 LPA to 1 Crore)</h1>
<p>Monthly in-hand salary for every CTC from 3 LPA to 100 LPA under the new tax regime for tax year ${TAX_YEAR} and the new Labour Codes. Click any row for the full breakup, city-wise numbers and old vs new regime comparison.</p>
<div class="card"><table>
<thead><tr><th>CTC</th><th>Yearly</th><th>Monthly in-hand</th><th>Tax / year</th></tr></thead>
<tbody>${tableRows(LPAS)}</tbody></table></div>
<h2>Frequently asked questions</h2>
${faqs.map(([q, a]) => `<details open><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
${lawsHtml()}
<p class="note">${esc(ASSUMPTIONS)}</p>
<p><a class="cta" style="background:var(--hero1);color:#fff" href="/">Open the full calculator</a></p>`;
  return layout({
    path: '/salary/',
    title: `CTC to In-Hand Salary Table 2026-27: 3 LPA to 1 Crore | India`,
    description: `Monthly in-hand salary for every CTC from 3 LPA to 1 crore in tax year ${TAX_YEAR}, with income tax under the new regime and new Labour Code (50% basic) rules.`,
    body,
    jsonld: [faqLd(faqs), breadcrumb([['Home', '/'], ['Salaries', '/salary/']]), { '@context': 'https://schema.org', '@type': 'WebPage', name: 'CTC to In-Hand Salary Table 2026-27', url: url('/salary/'), dateModified: TODAY, inLanguage: 'en-IN', citation: LEGISLATION }],
  });
}

// ---------- home page injection ----------
function injectHome() {
  const file = join(DIST, 'index.html');
  let html = readFileSync(file, 'utf8');
  const homeFaqs: [string, string][] = [
    ['Is income up to ₹12 lakh tax-free in 2026-27?', 'Yes. Under the new regime the section 87A rebate makes tax zero if taxable income is up to ₹12 lakh. With the ₹75,000 standard deduction, salaried employees pay no tax on gross salary up to about ₹12.75 lakh.'],
    ['Why can in-hand salary drop under the new Labour Codes?', 'Basic + DA must now be at least 50% of total pay. PF and gratuity are linked to basic, so more of the same CTC goes to retirement savings and less comes to your bank account each month.'],
    ['Which cities get 50% HRA exemption from April 2026?', 'Mumbai, Delhi, Kolkata, Chennai, Bengaluru, Hyderabad, Pune and Ahmedabad. Other cities get 40%. HRA exemption is available only in the old regime.'],
    ...POPULAR.slice(0, 6).map(l => {
      const x = compute(l);
      return [`What is the in-hand salary for ${l} LPA?`, `About ${inr(x.monthly)} per month in tax year ${TAX_YEAR} under the new regime, with ${inr(x.tax)} income tax a year.`] as [string, string];
    }),
  ];
  const section = `
<section class="seo-static" aria-label="Popular salaries">
  <h2>In-hand salary for popular CTCs (${TAX_YEAR})</h2>
  <table><thead><tr><th>CTC</th><th>Yearly</th><th>Monthly in-hand</th><th>Tax / year</th></tr></thead>
  <tbody>${tableRows(POPULAR)}</tbody></table>
  <p><a href="/salary/">See all salaries from 3 LPA to 1 crore</a></p>
</section>`;
  html = html.replace('<!--SEO_STATIC-->', section);
  const app = { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'In-Hand Salary Calculator 2026-27', url: `${SITE}/`, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, inLanguage: ['en-IN', 'hi-IN'], citation: LEGISLATION };
  html = html.replace('</head>', `<script type="application/ld+json">${JSON.stringify(app)}</script>\n</head>`);
  html = html.replace('</head>', `<link rel="canonical" href="${SITE}/" />\n<script type="application/ld+json">${JSON.stringify(faqLd(homeFaqs))}</script>\n</head>`);
  writeFileSync(file, html, 'utf8');
}

// ---------- sitemap / robots / llms.txt ----------
function extras() {
  const paths = ['/', '/salary/', ...LPAS.map(slug)];
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(p => `  <url><loc>${url(p)}</loc><lastmod>${TODAY}</lastmod><changefreq>monthly</changefreq><priority>${p === '/' ? '1.0' : p === '/salary/' ? '0.9' : '0.7'}</priority></url>`).join('\n')}
</urlset>
`);
  write('robots.txt', `User-agent: *
Allow: /

# AI search / answer engines are welcome
User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /

Sitemap: ${url('/sitemap.xml')}
`);
  const lines = POPULAR.map(l => {
    const x = compute(l);
    return `- ${l} LPA (${inr(x.ctc)} CTC): ${inr(x.monthly)}/month in-hand, ${inr(x.tax)}/year income tax. ${url(slug(l))}`;
  }).join('\n');
  write('llms.txt', `# In-Hand Salary Calculator 2026 (India)

> Free calculator that converts Indian CTC to monthly in-hand (take-home) salary for tax year ${TAX_YEAR}, under the Income-tax Act 2025 / Income-tax Rules 2026 and the new Labour Codes. Available in English, Hindi and Hinglish. Everything runs in the browser.

## Laws and rules applied
${LAWS.map(l => `- ${l.name} (${l.citation}): ${l.en}`).join('\n')}

## Tax slabs (tax year ${TAX_YEAR})
- New regime slabs: 0-4L nil, 4-8L 5%, 8-12L 10%, 12-16L 15%, 16-20L 20%, 20-24L 25%, above 24L 30%; 4% cess.
- New regime: ₹75,000 standard deduction; section 87A rebate makes tax zero up to ₹12 lakh taxable income (marginal relief above).
- Old regime: 0-2.5L nil, 2.5-5L 5%, 5-10L 20%, above 10L 30%; ₹50,000 standard deduction; rebate up to ₹5 lakh.
- HRA 50% exemption cities (old regime only): Mumbai, Delhi, Kolkata, Chennai, Bengaluru, Hyderabad, Pune, Ahmedabad. Others 40%.
- Labour Codes: basic + DA at least 50% of total pay. PF 12% of basic (often on ₹15,000 ceiling); gratuity 4.81% of basic.

## Quick answers
${lines}

## Pages
- Calculator: ${url('/')}
- CTC to in-hand table (3 LPA to 1 crore): ${url('/salary/')}
- Per-salary pages follow the pattern ${SITE}/salary/<N>-lpa-in-hand/ for N = 3…50, 60, 75, 100.

## Assumptions
${ASSUMPTIONS}
`);
}

// ---------- run ----------
write('salary/seo.css', CSS.trim());
for (const l of LPAS) write(join(slug(l), 'index.html'), lpaPage(l));
write('salary/index.html', hubPage());
injectHome();
extras();
console.log(`SEO pages generated: ${LPAS.length} salary pages + hub, sitemap, robots, llms.txt (site: ${SITE})`);

