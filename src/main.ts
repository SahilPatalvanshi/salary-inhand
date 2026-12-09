import './style.css';
import { calculate, DEFAULT_INPUT, METRO_CITIES, CITY_PT, type SalaryInput, type SalaryResult } from './tax';
import { DICTS, fill, type Lang, type Dict } from './i18n';
import { LAWS } from './laws';

const CTC_CHIPS = [600000, 1000000, 1500000, 2500000, 4000000];

interface State { input: SalaryInput; city: string; lang: Lang }

const LANG_KEY = 'inhand.lang';
const state: State = loadState();

function loadState(): State {
  const saved = localStorage.getItem(LANG_KEY) as Lang | null;
  const s: State = { input: { ...DEFAULT_INPUT }, city: 'Bengaluru', lang: saved && saved in DICTS ? saved : 'en' };
  try {
    const hash = new URLSearchParams(location.hash.slice(1));
    for (const [k, v] of hash) {
      if (k === 'city' && v in CITY_PT) s.city = v;
      else if (k === 'lang' && v in DICTS) s.lang = v as Lang;
      else if (k in s.input) {
        const cur = (s.input as unknown as Record<string, unknown>)[k];
        (s.input as unknown as Record<string, unknown>)[k] =
          typeof cur === 'number' ? Number(v) || 0 : typeof cur === 'boolean' ? v === '1' : v;
      }
    }
  } catch { /* ignore bad hash */ }
  if (!new URLSearchParams(location.hash.slice(1)).has('professionalTax')) s.input.professionalTax = CITY_PT[s.city] ?? 2400;
  s.input.metroCity = METRO_CITIES.includes(s.city);
  return s;
}

function shareUrl(): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(state.input)) {
    if (v !== (DEFAULT_INPUT as unknown as Record<string, unknown>)[k]) p.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
  }
  p.set('city', state.city);
  return `${location.origin}${location.pathname}#${p.toString()}`;
}

const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
function words(n: number, lang: Lang): string {
  const lakh = lang === 'hi' ? 'लाख' : 'lakh';
  const cr = lang === 'hi' ? 'करोड़' : 'crore';
  if (n >= 1e7) return `${+(n / 1e7).toFixed(2)} ${cr}`;
  if (n >= 1e5) return `${+(n / 1e5).toFixed(2)} ${lakh}`;
  return inr(n);
}
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

const app = document.getElementById('app')!;

function numField(id: keyof SalaryInput, label: string, opts: { hint?: string; step?: number; max?: number; suffix?: string } = {}) {
  const v = state.input[id] as number;
  return `<label class="field">
    <span class="lbl">${esc(label)}</span>
    <span class="inp ${opts.suffix ? 'has-suffix' : 'has-prefix'}">
      ${opts.suffix ? '' : '<i>₹</i>'}
      <input type="number" inputmode="numeric" min="0" ${opts.max ? `max="${opts.max}"` : ''} step="${opts.step ?? 1000}" data-k="${id}" value="${v}" />
      ${opts.suffix ? `<i>${opts.suffix}</i>` : ''}
    </span>
    ${opts.hint ? `<small>${esc(opts.hint)}</small>` : ''}
  </label>`;
}

function renderShell() {
  const t = DICTS[state.lang];
  document.documentElement.lang = state.lang === 'hi' ? 'hi' : 'en';
  const i = state.input;
  app.innerHTML = `
  <header class="top">
    <div class="brand"><span class="logo" aria-hidden="true"></span><div><h1>${esc(t.title)}</h1><p>${esc(t.tagline)}</p></div></div>
    <div class="tools">
      <div class="langs" role="group" aria-label="Language">
        ${(['en', 'hi', 'hinglish'] as Lang[]).map(l => `<button data-lang="${l}" class="${l === state.lang ? 'on' : ''}">${{ en: 'EN', hi: 'हिंदी', hinglish: 'Hinglish' }[l]}</button>`).join('')}
      </div>
      <button class="theme-btn" data-theme-toggle aria-label="${esc(t.themeToggle)}" title="${esc(t.themeToggle)}">${themeIcon()}</button>
    </div>
  </header>

  <main class="grid">
    <section class="card form">
      <label class="field big">
        <span class="lbl">${esc(t.ctc)}</span>
        <span class="inp has-prefix"><i>₹</i><input id="ctc" type="number" inputmode="numeric" min="0" step="10000" data-k="ctc" value="${i.ctc}" /></span>
        <small id="ctcWords">${esc(t.ctcHint)} · ${words(i.ctc, state.lang)}</small>
      </label>
      <input class="range" type="range" min="300000" max="5000000" step="50000" data-k="ctc" value="${i.ctc}" aria-label="${esc(t.ctc)}" />
      <div class="chips">${CTC_CHIPS.map(c => `<button data-ctc="${c}">${words(c, state.lang).replace(' lakh', 'L').replace(' लाख', ' लाख')}</button>`).join('')}</div>

      <div class="row2">
        <label class="field">
          <span class="lbl">${esc(t.city)}</span>
          <select id="city">
            ${[...METRO_CITIES, 'Other'].map(c => `<option value="${c}" ${c === state.city ? 'selected' : ''}>${c === 'Other' ? esc(t.otherCity) : c}</option>`).join('')}
          </select>
        </label>
        ${numField('professionalTax', t.pt, { step: 100 })}
      </div>

      <details>
        <summary>${esc(t.advanced)}</summary>
        <div class="row2">
          ${numField('basicPct', t.basicPct, { suffix: '%', step: 1, max: 100, hint: t.basicHint })}
          ${numField('hraPctOfBasic', t.hraPct, { suffix: '%', step: 1, max: 100 })}
        </div>
        <label class="field"><span class="lbl">${esc(t.pfMode)}</span>
          <select data-k="pfMode">
            <option value="capped" ${i.pfMode === 'capped' ? 'selected' : ''}>${esc(t.pfCapped)}</option>
            <option value="full" ${i.pfMode === 'full' ? 'selected' : ''}>${esc(t.pfFull)}</option>
            <option value="none" ${i.pfMode === 'none' ? 'selected' : ''}>${esc(t.pfNone)}</option>
          </select>
        </label>
        <label class="check"><input type="checkbox" data-k="gratuityInCtc" ${i.gratuityInCtc ? 'checked' : ''}/> ${esc(t.gratuity)}</label>
        <div class="row2">
          ${numField('variablePay', t.variable, { step: 10000 })}
          ${numField('employerNpsPct', t.employerNps, { suffix: '%', step: 1, max: 14 })}
        </div>
      </details>

      <details>
        <summary>${esc(t.oldDeductions)}</summary>
        <div class="row2">
          ${numField('rentMonthly', t.rent, { step: 500 })}
          ${numField('sec80C', t.sec80C, { hint: 'max ₹1,50,000' })}
          ${numField('sec80D', t.sec80D, { step: 500 })}
          ${numField('homeLoanInterest', t.homeLoan, { hint: 'max ₹2,00,000' })}
          ${numField('nps80CCD1B', t.nps1B, { hint: 'max ₹50,000' })}
        </div>
      </details>
      <p class="privacy">${esc(t.privacy)}</p>
    </section>

    <section id="results" aria-live="polite"></section>
  </main>

  <section class="card laws" id="laws">
    <h2>${esc(t.lawsTitle)}</h2>
    <p class="laws-intro">${esc(t.lawsIntro)}</p>
    <ol>
      ${LAWS.map(l => `<li><h3>${esc(l.name)}</h3><p class="cite">${esc(l.citation)}</p><p>${esc(l[state.lang])}</p></li>`).join('')}
    </ol>
    <p class="laws-note">${esc(t.lawsNote)}</p>
  </section>

  <section class="card faq">
    <h2>${esc(t.faqTitle)}</h2>
    ${t.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
  </section>
`;
  const foot = document.getElementById('app-footer');
  if (foot) foot.innerHTML = `<nav class="legal-links" aria-label="Site">
      <a href="/salary/">${esc(t.allSalaries)}</a><a href="/privacy/">${esc(t.privacyPolicy)}</a><a href="/disclaimer/">${esc(t.disclaimerLink)}</a>
    </nav><p>${esc(t.disclaimer)}</p>`;
  const bar = document.getElementById('mbar');
  if (bar) bar.innerHTML = `<div><small>${esc(t.monthlyInHand)}</small><b id="mbarAmt"></b></div><button type="button" data-goto-results>${esc(t.viewDetails)}</button>`;
  renderResults();
  watchHero();
}

const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
const WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 .9-2.3c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.3 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>';
const LINK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';

function themeIcon() {
  return document.documentElement.dataset.theme === 'dark' ? SUN : MOON;
}

let lastAmt = 0;
function animateAmount(el: HTMLElement, to: number) {
  const from = lastAmt;
  lastAmt = to;
  if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = inr(to); return; }
  const start = performance.now(), dur = 450;
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = inr(from + (to - from) * eased);
    if (p < 1 && lastAmt === to) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

interface Seg { label: string; value: number; color: string }

function donut(segs: Seg[], total: number, centerLbl: string, centerVal: string) {
  const R = 70, C = 2 * Math.PI * R;
  let offset = 0;
  const arcs = segs.filter(s => s.value > 0).map(s => {
    const len = (s.value / total) * C;
    const gap = len > 4 ? 2 : 0;
    const arc = `<circle class="seg" cx="90" cy="90" r="${R}" fill="none" stroke="${s.color}" stroke-width="22"
      stroke-dasharray="${Math.max(0, len - gap)} ${C}" stroke-dashoffset="${-offset}" transform="rotate(-90 90 90)"><title>${esc(s.label)}: ${inr(s.value)}</title></circle>`;
    offset += len;
    return arc;
  }).join('');
  return `<svg class="donut" viewBox="0 0 180 180" role="img" aria-label="${esc(centerLbl)}">
    <circle cx="90" cy="90" r="${R}" fill="none" stroke="var(--line)" stroke-width="22"/>
    ${arcs}
    <text x="90" y="84" text-anchor="middle" class="c-lbl">${esc(centerLbl)}</text>
    <text x="90" y="104" text-anchor="middle" class="c-val">${esc(centerVal)}</text>
  </svg>`;
}

function regimeCard(t: Dict, key: 'new' | 'old', r: SalaryResult, ctc: number) {
  const reg = key === 'new' ? r.newRegime : r.oldRegime;
  const best = r.best === key;
  const labels: Record<string, string> = {
    standardDeduction: t.standardDeduction, professionalTax: t.professionalTax, hraExemption: t.hraExemption,
    sec80C: '80C', sec80D: '80D', homeLoan: t.homeLoanLbl, nps1B: t.nps1BLbl,
  };
  const pct = (n: number) => `${ctc > 0 ? (n / ctc) * 100 : 0}%`;
  return `<div class="regime ${best ? 'best' : ''}">
    ${best ? `<span class="badge">${esc(t.recommended)}</span>` : ''}
    <h3>${esc(key === 'new' ? t.newRegime : t.oldRegime)}</h3>
    <div class="amt">${inr(r.monthlyInHand[key])}<small>${esc(t.perMonth)}</small></div>
    <div class="bar" title="${esc(t.inHandLbl)} / ${esc(t.taxLbl)}">
      <span style="width:${pct(r.annualTakeHome[key])};background:var(--c-inhand)"></span>
      <span style="width:${pct(reg.tax)};background:var(--c-tax)"></span>
    </div>
    <dl>
      <dt>${esc(t.taxYear)}</dt><dd>${inr(reg.tax)}</dd>
      <dt>${esc(t.taxable)}</dt><dd>${inr(reg.taxableIncome)}</dd>
    </dl>
    <details class="mini"><summary>${esc(t.deductionsUsed)}</summary>
      <ul>${reg.exemptions.map(e => `<li><span>${esc(labels[e.label] ?? e.label)}</span><b>${inr(e.amount)}</b></li>`).join('')}</ul>
    </details>
  </div>`;
}

function renderResults() {
  const t = DICTS[state.lang];
  const r = calculate(state.input);
  const ctc = state.input.ctc;
  const bestKey = r.best;
  const saving = Math.abs(r.newRegime.tax - r.oldRegime.tax);
  const regimeName = bestKey === 'new' ? t.newRegime : t.oldRegime;
  const tax = bestKey === 'new' ? r.newRegime.tax : r.oldRegime.tax;
  const takeHome = r.annualTakeHome[bestKey];

  // Labour Code comparison: current basic% vs the alternative (40% if ≥50, else 50%)
  const altPct = state.input.basicPct >= 50 ? 40 : 50;
  const alt = calculate({ ...state.input, basicPct: altPct });
  const altBest = alt.monthlyInHand[alt.best];
  const curBest = r.monthlyInHand[bestKey];
  const retire = (x: SalaryResult) => x.employerPf + x.employeePf + x.gratuity;
  const retDiff = retire(r) - retire(alt);
  const diff = curBest - altBest;

  // CTC split (sums to CTC)
  const segs: Seg[] = [
    { label: t.inHandLbl, value: curBest * 12, color: 'var(--c-inhand)' },
    { label: t.variableLbl, value: takeHome - curBest * 12, color: 'var(--c-var)' },
    { label: t.taxLbl, value: tax, color: 'var(--c-tax)' },
    { label: t.retirementLbl, value: retire(r), color: 'var(--c-pf)' },
    { label: t.otherLbl, value: r.professionalTax + r.employerNps, color: 'var(--c-other)' },
  ];
  const pctOf = (n: number) => ctc > 0 ? `${((n / ctc) * 100).toFixed(1)}%` : '0%';

  const m = (n: number) => inr(n / 12);
  const rows: [string, number, string?, string?][] = [
    [t.basic, r.basic],
    [t.hra, r.hra],
    [t.special, r.special],
    [t.grossFixed, r.fixedGross, 'sub'],
    [t.employeePf, -r.employeePf, 'neg', 'var(--c-pf)'],
    [t.professionalTax, -r.professionalTax, 'neg', 'var(--c-other)'],
    [t.incomeTax, -tax * (r.fixedGross / ((r.fixedGross + r.variable) || 1)), 'neg', 'var(--c-tax)'],
    [t.netInHand, curBest * 12, 'total', 'var(--c-inhand)'],
  ];
  const ctcRows: [string, number][] = [
    [t.employerPf, r.employerPf],
    [t.gratuityRow, r.gratuity],
    [t.employerNpsRow, r.employerNps],
    [t.variableRow, r.variable],
  ];

  const compareRow = (label: string, inhandM: number, ret: number) => {
    const w = (n: number) => `${ctc > 0 ? Math.min(100, (n / ctc) * 100) : 0}%`;
    return `<div class="crow"><span>${esc(label)}</span>
      <div class="track"><span style="width:${w(inhandM * 12)};background:var(--c-inhand)"></span><span style="width:${w(ret)};background:var(--c-pf)"></span></div>
      <b>${inr(inhandM)}</b></div>`;
  };
  const [loPct, loIn, loRet, hiPct, hiIn, hiRet] = altPct < state.input.basicPct
    ? [altPct, altBest, retire(alt), state.input.basicPct, curBest, retire(r)]
    : [state.input.basicPct, curBest, retire(r), altPct, altBest, retire(alt)];

  document.getElementById('results')!.innerHTML = `
  <div class="card hero">
    <p class="lbl">${esc(t.monthlyInHand)}</p>
    <div class="big-amt" id="bigAmt">${inr(lastAmt || curBest)}</div>
    <p class="sub">${saving < 1 ? esc(t.equalRegime) : esc(fill(t.withRegime, { regime: regimeName, amt: inr(saving) }))}</p>
    <div class="hero-stats">
      <span>${esc(t.yearlyTakeHome)}<b>${inr(takeHome)}</b></span>
      <span>${esc(t.effRate)}<b>${pctOf(tax)}</b></span>
      <span>${esc(t.retirementLbl)}<b>${m(retire(r))}${esc(t.perMonth)}</b></span>
    </div>
    <div class="share">
      <button id="wa" class="btn wa">${WA_ICON}${esc(t.share)}</button>
      <button id="copy" class="btn">${LINK_ICON}<span>${esc(t.copy)}</span></button>
    </div>
  </div>
  <div class="card">
    <h3>${esc(t.ctcSplit)}</h3>
    <div class="donut-wrap">
      ${donut(segs, ctc || 1, 'CTC', words(ctc, state.lang))}
      <ul class="legend">
        ${segs.filter(s => s.value > 0.5).map(s => `<li><span class="sw" style="background:${s.color}"></span><span>${esc(s.label)}<em>${pctOf(s.value)}</em></span><b>${inr(s.value)}</b></li>`).join('')}
      </ul>
    </div>
  </div>
  <div class="regimes">${regimeCard(t, 'new', r, ctc)}${regimeCard(t, 'old', r, ctc)}</div>
  ${Math.abs(diff) >= 1 || retDiff >= 1 ? `<div class="card labour">
    <h3>${esc(t.labourTitle)}</h3>
    <p>${esc(fill(t.labourBody, {
      old: String(altPct), cur: String(state.input.basicPct),
      oldAmt: inr(altBest), curAmt: inr(curBest),
      diff: inr(Math.abs(diff)), dir: diff < 0 ? t.less : t.more,
      ret: inr(Math.abs(retDiff)),
    }))}</p>
    <div class="compare">
      ${compareRow(fill(t.basicN, { n: String(loPct) }), loIn, loRet)}
      ${compareRow(fill(t.basicN, { n: String(hiPct) }), hiIn, hiRet)}
    </div>
  </div>` : ''}
  <div class="card">
    <h3>${esc(t.breakdown)}</h3>
    <table>
      <thead><tr><th></th><th>${esc(t.monthly)}</th><th>${esc(t.yearly)}</th></tr></thead>
      <tbody>
        ${rows.map(([l, v, cls, dot]) => `<tr class="${cls ?? ''}"><td>${dot ? `<span class="dot" style="background:${dot}"></span>` : ''}${esc(l)}</td><td>${v < 0 ? '−' : ''}${m(Math.abs(v))}</td><td>${v < 0 ? '−' : ''}${inr(Math.abs(v))}</td></tr>`).join('')}
        ${ctcRows.filter(([, v]) => v > 0).map(([l, v]) => `<tr class="muted"><td>${esc(l)}</td><td>${m(v)}</td><td>${inr(v)}</td></tr>`).join('')}
      </tbody>
    </table>
  </div>`;

  animateAmount(document.getElementById('bigAmt')!, curBest);
  const mAmt = document.getElementById('mbarAmt');
  if (mAmt) mAmt.textContent = inr(curBest);
  watchHero();

  document.getElementById('wa')!.onclick = () => {
    const text = fill(t.shareText, { ctc: words(state.input.ctc, state.lang), inhand: inr(curBest) });
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl()}`)}`, '_blank', 'noopener');
  };
  document.getElementById('copy')!.onclick = async (e) => {
    await navigator.clipboard.writeText(shareUrl());
    const span = (e.currentTarget as HTMLButtonElement).querySelector('span');
    if (span) span.textContent = t.copied;
  };
  const w = document.getElementById('ctcWords');
  if (w) w.textContent = `${t.ctcHint} · ${words(state.input.ctc, state.lang)}`;
}

app.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement | HTMLSelectElement;
  if (el.id === 'city') {
    state.city = el.value;
    state.input.metroCity = METRO_CITIES.includes(el.value);
    state.input.professionalTax = CITY_PT[el.value] ?? 2400;
    const pt = app.querySelector<HTMLInputElement>('input[data-k="professionalTax"]');
    if (pt) pt.value = String(state.input.professionalTax);
  } else if (el.dataset.k) {
    const k = el.dataset.k as keyof SalaryInput;
    const rec = state.input as unknown as Record<string, unknown>;
    if (el instanceof HTMLInputElement && el.type === 'checkbox') rec[k] = el.checked;
    else if (el instanceof HTMLSelectElement) rec[k] = el.value;
    else rec[k] = Math.max(0, Number(el.value) || 0);
    if (k === 'ctc') app.querySelectorAll<HTMLInputElement>('input[data-k="ctc"]').forEach(x => { if (x !== el) x.value = String(state.input.ctc); });
  }
  history.replaceState(null, '', shareUrl());
  renderResults();
});

app.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  if (b.hasAttribute('data-theme-toggle')) {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('inhand.theme', next);
    b.innerHTML = themeIcon();
  } else if (b.dataset.lang) {
    state.lang = b.dataset.lang as Lang;
    localStorage.setItem(LANG_KEY, state.lang);
    renderShell();
  } else if (b.dataset.ctc) {
    state.input.ctc = Number(b.dataset.ctc);
    app.querySelectorAll<HTMLInputElement>('input[data-k="ctc"]').forEach(x => { x.value = b.dataset.ctc!; });
    history.replaceState(null, '', shareUrl());
    renderResults();
  }
});

// Bottom result bar for phones: visible only while the result card is off screen.
let heroObserver: IntersectionObserver | null = null;
function watchHero() {
  const hero = document.querySelector('.hero');
  const bar = document.getElementById('mbar');
  if (!hero || !bar || !('IntersectionObserver' in window)) return;
  heroObserver?.disconnect();
  heroObserver = new IntersectionObserver(([e]) => bar.classList.toggle('show', !e.isIntersecting), { threshold: 0 });
  heroObserver.observe(hero);
}
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('[data-goto-results]')) {
    document.querySelector('.hero')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});

// Shared link opened in an already-open tab: reload values from the new hash.
window.addEventListener('hashchange', () => {
  Object.assign(state, loadState());
  lastAmt = 0;
  renderShell();
});

renderShell();
