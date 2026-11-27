// Site-wide behaviours: motion toggle, nav, saved guides, reading progress,
// glossary popovers. Loaded once by the base layout.
import { pitBoard, carSVG, motionOK } from './motion';

const root = document.documentElement;

/* ---------- Motion toggle ---------- */
function syncMotionButtons() {
  const reduced = root.classList.contains('reduce-motion');
  document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(reduced));
    const l = b.querySelector('[data-motion-label]');
    if (l) l.textContent = reduced ? 'Reduced motion: on' : 'Reduced motion: off';
  });
}
document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]').forEach((b) =>
  b.addEventListener('click', () => {
    const next = !root.classList.contains('reduce-motion');
    root.classList.toggle('reduce-motion', next);
    try { localStorage.setItem('motion', next ? 'reduced' : 'full'); } catch {}
    syncMotionButtons();
  }),
);
syncMotionButtons();

/* ---------- Header height & mobile nav ---------- */
const header = document.querySelector<HTMLElement>('.site-header');
const setHeaderH = () => header && root.style.setProperty('--header-h', header.offsetHeight + 'px');
setHeaderH();
addEventListener('resize', setHeaderH);

const navBtn = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
navBtn?.addEventListener('click', () => {
  const open = navBtn.getAttribute('aria-expanded') !== 'true';
  navBtn.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('nav-open', open);
});

/* ---------- Saved guides ---------- */
type Saved = { id: string; title: string; url: string; savedAt: string };
export function getSaved(): Saved[] {
  try { return JSON.parse(localStorage.getItem('saved-guides') || '[]'); } catch { return []; }
}
function setSaved(list: Saved[]) {
  try { localStorage.setItem('saved-guides', JSON.stringify(list)); } catch {}
  document.querySelectorAll('[data-saved-count]').forEach((el) => (el.textContent = String(list.length)));
}
function initSaveButtons() {
  const saved = getSaved();
  document.querySelectorAll('[data-saved-count]').forEach((el) => (el.textContent = String(saved.length)));
  document.querySelectorAll<HTMLButtonElement>('[data-save]').forEach((b) => {
    const id = b.dataset.save!;
    const isSaved = () => getSaved().some((s) => s.id === id);
    const sync = () => {
      b.setAttribute('aria-pressed', String(isSaved()));
      const l = b.querySelector('[data-save-label]');
      if (l) l.textContent = isSaved() ? 'Saved' : 'Save this guide';
    };
    sync();
    b.addEventListener('click', () => {
      let list = getSaved();
      if (isSaved()) {
        list = list.filter((s) => s.id !== id);
        setSaved(list);
        pitBoard('REMOVED', 'SAVED GUIDES');
      } else {
        list.unshift({ id, title: b.dataset.saveTitle || document.title, url: b.dataset.saveUrl || location.pathname, savedAt: new Date().toISOString() });
        setSaved(list);
        pitBoard('GUIDE SAVED', `IN THE GARAGE · ${list.length}`);
      }
      sync();
    });
  });
}
initSaveButtons();

/* ---------- Reading progress (tiny car on a fine line) ---------- */
document.querySelectorAll<HTMLElement>('[data-read-progress]').forEach((bar) => {
  const target = document.querySelector<HTMLElement>(bar.dataset.readProgress || '[data-read-target]');
  if (!target) return;
  const car = bar.querySelector<HTMLElement>('.read-progress__car')!;
  const done = bar.querySelector<HTMLElement>('.read-progress__done')!;
  car.innerHTML = carSVG();
  let ticking = false;
  const update = () => {
    ticking = false;
    const r = target.getBoundingClientRect();
    const total = r.height - innerHeight * 0.6;
    const p = Math.max(0, Math.min(1, (-r.top + innerHeight * 0.2) / Math.max(1, total)));
    car.style.left = p * 100 + '%';
    done.style.width = p * 100 + '%';
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
});

/* ---------- Glossary popovers ---------- */
type Term = { slug: string; term: string; short: string; example: string; deeper?: string };
let glossary: Record<string, Term> | null = null;
function getGlossary() {
  if (!glossary) {
    const el = document.getElementById('glossary-data');
    glossary = {};
    try { for (const t of JSON.parse(el?.textContent || '[]') as Term[]) glossary[t.slug] = t; } catch {}
  }
  return glossary;
}
let openPop: HTMLElement | null = null;
let openTrigger: HTMLElement | null = null;
function closePop() {
  openPop?.remove();
  openTrigger?.setAttribute('aria-expanded', 'false');
  openTrigger?.focus({ preventScroll: true });
  openPop = openTrigger = null;
}
function showPop(a: HTMLAnchorElement, t: Term) {
  const wasSame = openTrigger === a;
  if (openPop) closePop();
  if (wasSame) return;
  const pop = document.createElement('div');
  pop.className = 'term-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', `Definition: ${t.term}`);
  pop.innerHTML = `
    <div class="term-pop__head"><span>Glossary · pit board</span><button class="term-pop__close" aria-label="Close definition">×</button></div>
    <p class="term-pop__title"></p><p data-short></p><p class="small" style="opacity:.8"><em data-ex></em></p>
    <a href="/glossary#${t.slug}">Full entry in the glossary →</a>`;
  pop.querySelector('.term-pop__title')!.textContent = t.term;
  pop.querySelector('[data-short]')!.textContent = t.short;
  pop.querySelector('[data-ex]')!.textContent = 'e.g. ' + t.example;
  document.body.appendChild(pop);
  const r = a.getBoundingClientRect();
  const w = pop.offsetWidth;
  const left = Math.max(16, Math.min(scrollX + r.left + r.width / 2 - w / 2, scrollX + innerWidth - w - 16));
  pop.style.left = left + 'px';
  pop.style.top = scrollY + r.bottom + 10 + 'px';
  pop.querySelector<HTMLButtonElement>('.term-pop__close')!.addEventListener('click', closePop);
  a.setAttribute('aria-expanded', 'true');
  openPop = pop;
  openTrigger = a;
  pop.querySelector<HTMLButtonElement>('.term-pop__close')!.focus({ preventScroll: true });
}
export function bindTerms(scope: ParentNode = document) {
  const g = getGlossary();
  scope.querySelectorAll<HTMLAnchorElement>('.prose a[href^="/glossary#"], [data-terms] a[href^="/glossary#"]').forEach((a) => {
    if (a.dataset.term) return;
    const slug = a.getAttribute('href')!.split('#')[1];
    const t = g[slug];
    if (!t) return;
    a.dataset.term = slug;
    a.setAttribute('aria-haspopup', 'dialog');
    a.setAttribute('aria-expanded', 'false');
    a.addEventListener('click', (e) => { e.preventDefault(); showPop(a, t); });
  });
}
bindTerms();
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openPop) closePop(); });
document.addEventListener('click', (e) => {
  if (openPop && !openPop.contains(e.target as Node) && !(e.target as HTMLElement).closest('a[data-term]')) closePop();
});

/* ---------- Saved guides page ---------- */
const savedList = document.querySelector<HTMLElement>('[data-saved-list]');
if (savedList) {
  const render = () => {
    const list = getSaved();
    savedList.innerHTML = list.length
      ? list.map((s) => `<li class="card card--flat saved-item"><a href="${s.url}">${s.title.replace(/</g, '&lt;')}</a><span class="mono muted">${new Date(s.savedAt).toLocaleDateString()}</span><button class="text-btn small" data-remove="${s.id}">Remove</button></li>`).join('')
      : `<li class="muted">Nothing in the garage yet. Look for the <strong>Save this guide</strong> button on any guide.</li>`;
    savedList.querySelectorAll<HTMLButtonElement>('[data-remove]').forEach((b) => b.addEventListener('click', () => {
      setSaved(getSaved().filter((s) => s.id !== b.dataset.remove));
      render();
    }));
  };
  render();
}

export { motionOK };

/* ---------- Cute clicker: a tiny confetti burst wherever you click ---------- */
addEventListener('pointerdown', (e) => {
  if (!motionOK() || e.pointerType === 'touch' && !(e.target as Element)?.closest?.('button, a')) return;
  const b = document.createElement('span');
  b.className = 'click-burst';
  b.style.left = e.clientX + 'px';
  b.style.top = e.clientY + 'px';
  const cols = ['#D6405A', '#F1DCE0', '#FFE7A3', '#FFFFFF'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.random() * .4, d = 16 + Math.random() * 12;
    const dot = document.createElement('i');
    dot.style.background = cols[i % cols.length];
    dot.style.setProperty('--dx', Math.cos(a) * d + 'px');
    dot.style.setProperty('--dy', Math.sin(a) * d + 'px');
    b.appendChild(dot);
  }
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 600);
}, { passive: true });
