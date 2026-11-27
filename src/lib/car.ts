// One shared, cute top-down F1 car. Nose points right, centred on 0,0,
// roughly 30 x 15 units at scale 1. Used by every illustration and animation.
export function carMarkup(color = '#C83347', scale = 1, opts: { helmet?: string; tyre?: string } = {}): string {
  const t = opts.tyre ?? '#17121A';
  const h = opts.helmet ?? '#FFE7A3';
  return `<g transform="scale(${scale})">
  <g stroke="${t}" stroke-width=".7" stroke-linecap="round"><path d="M-7.5 -2.6 L-8.5 -5M-7.5 2.6 L-8.5 5M5.6 -1.4 L7.6 -4.8M5.6 1.4 L7.6 4.8"/></g>
  <rect x="-12.4" y="-8" width="6.6" height="4" rx="1.9" fill="${t}"/><rect x="-12.4" y="4" width="6.6" height="4" rx="1.9" fill="${t}"/>
  <rect x="5.4" y="-7.4" width="5.4" height="3.4" rx="1.6" fill="${t}"/><rect x="5.4" y="4" width="5.4" height="3.4" rx="1.6" fill="${t}"/>
  <path d="M-11.6 -7.3h4.6M-11.6 4.7h4.6M6 -6.7h3.8M6 4.7h3.8" stroke="#fff" stroke-opacity=".28" stroke-width=".7" stroke-linecap="round"/>
  <rect x="-15.4" y="-6.6" width="3.4" height="13.2" rx="1.4" fill="${color}"/>
  <rect x="-15.4" y="-6.6" width="1.2" height="13.2" rx=".6" fill="#000" opacity=".18"/>
  <path d="M-12 -3.7C-7 -4.9 -2.6 -5.3 .8 -4.3C3 -3.6 4.2 -2.1 6.4 -1.7L13.2 -1.05C14.9 -.85 14.9 .85 13.2 1.05L6.4 1.7C4.2 2.1 3 3.6 .8 4.3C-2.6 5.3 -7 4.9 -12 3.7Z" fill="${color}"/>
  <path d="M-8.5 -2.9C-4.5 -3.8 -.6 -3.9 2.6 -2.9" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width=".8" stroke-linecap="round"/>
  <rect x="12.6" y="-6.4" width="2.6" height="12.8" rx="1.2" fill="${color}"/>
  <path d="M13 -6.2v12.4" stroke="#fff" stroke-opacity=".3" stroke-width=".5"/>
  <ellipse cx="-1.6" cy="0" rx="3" ry="1.9" fill="#17121A"/>
  <circle cx="-2" cy="0" r="1.35" fill="${h}"/>
  <path d="M-.7 -.55h.8M-.7 .55h.8" stroke="#17121A" stroke-width=".45"/>
  <path d="M-4.4 -1.9C-1.8 -2.7 1.4 -2.2 1.9 0C1.4 2.2 -1.8 2.7 -4.4 1.9" fill="none" stroke="#17121A" stroke-width=".75" stroke-linecap="round"/>
</g>`;
}
