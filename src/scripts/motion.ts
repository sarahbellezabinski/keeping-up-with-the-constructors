// Shared motion helpers. Every animation on the site goes through these so
// the reduced-motion setting (OS preference OR the site toggle) is honoured.

export function motionOK(): boolean {
  return !document.documentElement.classList.contains('reduce-motion');
}

export const sleep = (ms: number) =>
  new Promise<void>((r) => setTimeout(r, motionOK() ? ms : 0));

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Tiny top-down car, pointing right, 26×14. */
export function carSVG(color = '#A52D39', tyre = '#242424', extra = ''): string {
  return `<svg viewBox="0 0 26 14" width="26" height="14" aria-hidden="true" ${extra}>
    <rect x="3" y="0.5" width="5" height="3" rx="1" fill="${tyre}"/>
    <rect x="3" y="10.5" width="5" height="3" rx="1" fill="${tyre}"/>
    <rect x="17" y="1" width="4.5" height="2.6" rx="1" fill="${tyre}"/>
    <rect x="17" y="10.4" width="4.5" height="2.6" rx="1" fill="${tyre}"/>
    <path d="M1 4.5h3l3-1.5h9l6 2.5h3v3h-3l-6 2.5h-9l-3-1.5h-3z" fill="${color}"/>
    <rect x="0.5" y="3" width="2" height="8" rx="0.6" fill="${color}"/>
    <rect x="24" y="3.6" width="1.6" height="6.8" rx="0.6" fill="${color}"/>
    <ellipse cx="12" cy="7" rx="2.6" ry="1.7" fill="#242424" opacity=".85"/>
  </svg>`;
}

/** Same car as SVG <g> markup, for drawing inside a larger SVG. Centered on 0,0. */
export function carGroup(color = '#A52D39', tyre = '#242424', scale = 1): string {
  return `<g transform="scale(${scale}) translate(-13 -7)">
    <rect x="3" y="0.5" width="5" height="3" rx="1" fill="${tyre}"/>
    <rect x="3" y="10.5" width="5" height="3" rx="1" fill="${tyre}"/>
    <rect x="17" y="1" width="4.5" height="2.6" rx="1" fill="${tyre}"/>
    <rect x="17" y="10.4" width="4.5" height="2.6" rx="1" fill="${tyre}"/>
    <path d="M1 4.5h3l3-1.5h9l6 2.5h3v3h-3l-6 2.5h-9l-3-1.5h-3z" fill="${color}"/>
    <rect x="0.5" y="3" width="2" height="8" rx="0.6" fill="${color}"/>
    <rect x="24" y="3.6" width="1.6" height="6.8" rx="0.6" fill="${color}"/>
    <ellipse cx="12" cy="7" rx="2.6" ry="1.7" fill="#242424" opacity=".85"/>
  </g>`;
}

/** Place an SVG element on a path at a given length, rotated to the tangent. */
export function placeOnPath(el: SVGGraphicsElement, path: SVGPathElement, len: number, total = path.getTotalLength()) {
  const l = ((len % total) + total) % total;
  const p = path.getPointAtLength(l);
  const p2 = path.getPointAtLength(Math.min(total, l + 1.5));
  const p0 = path.getPointAtLength(Math.max(0, l - 1.5));
  const a = (Math.atan2(p2.y - p0.y, p2.x - p0.x) * 180) / Math.PI;
  el.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${a.toFixed(1)})`);
}

/**
 * Drive an element along part of a path once. Resolves when done.
 * from/to are fractions of the path length (to may exceed 1 to wrap a lap).
 */
export function driveAlong(
  el: SVGGraphicsElement,
  path: SVGPathElement,
  opts: { from?: number; to?: number; duration?: number; ease?: (t: number) => number } = {},
): Promise<void> {
  const { from = 0, to = 1, duration = 2400, ease = easeInOut } = opts;
  const total = path.getTotalLength();
  if (!motionOK() || duration <= 0) {
    placeOnPath(el, path, to * total, total);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      placeOnPath(el, path, (from + (to - from) * ease(t)) * total, total);
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

/** Pit-board confirmation toast. */
let toastTimer: number | undefined;
export function pitBoard(big: string, small = 'BOX · BOX', right = '') {
  let t = document.querySelector<HTMLElement>('.pit-toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'pit-toast';
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
    document.body.appendChild(t);
  }
  t.innerHTML = `<div class="pitboard"><div class="pitboard__row"><span>${small}</span><span>${right}</span></div><div class="pitboard__big">${big}</div></div>`;
  requestAnimationFrame(() => t!.classList.add('is-in'));
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t!.classList.remove('is-in'), 2600);
}

/** Brief chequered-flag flourish (plays once). */
export function chequeredFlourish(message = 'Chequered flag!') {
  if (!motionOK()) { pitBoard(message, 'FINISHED'); return; }
  const wrap = document.createElement('div');
  wrap.className = 'chequer-flourish';
  wrap.setAttribute('aria-hidden', 'true');
  let squares = '';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if ((r + c) % 2 === 0) squares += `<rect x="${8 + c * 20}" y="${r * 18}" width="20" height="18" fill="#242424"/>`;
  wrap.innerHTML = `<svg class="chequer-flourish__flag" viewBox="0 0 160 110"><rect x="0" y="0" width="5" height="110" rx="2" fill="#A52D39"/><rect x="8" y="0" width="140" height="90" fill="#FAF7F2" stroke="#242424"/>${squares}</svg><div class="chequer-flourish__msg">${message}</div>`;
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 2100);
}
