type Child = Node | string | null | undefined | false;
type Attrs = Record<string, string | boolean | EventListener | undefined>;

/**
 * Tiny element builder. Text is always inserted as text nodes (never
 * innerHTML), so document content cannot inject markup.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue;
    if (typeof value === 'function') el.addEventListener(key.replace(/^on/, ''), value);
    else if (value === true) el.setAttribute(key, '');
    else el.setAttribute(key, value);
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child);
  }
  return el;
}

/**
 * French typography: the space before ? ! : ; » and after « must not break,
 * so a lone "?" never wraps to its own line. Harmless for other languages.
 */
export function keepTogether(text: string): string {
  return text.replace(/ ([?!:;»])/g, ' $1').replace(/« /g, '« ');
}

const SVG_NS ='http://www.w3.org/2000/svg';

function svg(tag: string, attrs: Record<string, string>): SVGElement {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  return el;
}

/** Inline stroke icons (24×24), so no icon font or sprite is downloaded. */
const ICONS = {
  send: ['M12 19V5', 'M5 12l7-7 7 7'],
  doc: ['M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z', 'M14 3v5h5', 'M9 13h6', 'M9 17h4'],
  external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'],
  arrow: ['M5 12h14', 'M13 6l6 6-6 6'],
  receipt: [
    'M5 3v18l2-1.2 2 1.2 2-1.2 2 1.2 2-1.2 2 1.2 2-1.2V3l-2 1.2-2-1.2-2 1.2-2-1.2-2 1.2-2-1.2-2 1.2z',
    'M9 8h6',
    'M9 12h6',
    'M9 16h3',
  ],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  share: ['M12 3v12', 'M7.5 7.5L12 3l4.5 4.5', 'M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7'],
  sms: ['M4 5h16v11H10l-6 4z', 'M8 10h8', 'M8 13h5'],
  chat: ['M20 12a8 8 0 0 1-11.8 7l-4.2 1 1-4A8 8 0 1 1 20 12z'],
  copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  apps: ['M5 5h5v5H5z', 'M14 5h5v5h-5z', 'M5 14h5v5H5z', 'M14 14h5v5h-5z'],
  speaker: ['M11 5L6 9H3v6h3l5 4z', 'M15.5 8.5a5 5 0 0 1 0 7', 'M18.5 5.5a9 9 0 0 1 0 13'],
  textSize: ['M3 7V5h11v2', 'M8.5 5v14', 'M6.5 19h4', 'M14 12v-1h7v1', 'M17.5 11v8', 'M16 19h3'],
  settings: ['M4 7h9', 'M17 7h3', 'M15 5v4', 'M4 17h3', 'M11 17h9', 'M9 15v4'],
  gauge: ['M4 15a8 8 0 1 1 16 0', 'M12 15l4-5', 'M4 19h16'],
} as const;

export type IconName = keyof typeof ICONS;

export function icon(name: IconName, extraClass = ''): SVGElement {
  const root = svg('svg', {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    focusable: 'false',
    class: `icon ${extraClass}`.trim(),
  });
  for (const d of ICONS[name]) root.append(svg('path', { d }));
  return root;
}

/** The four-point guide star: the Dalil mark (same drawing as public/icon.svg). */
export const STAR_PATH = 'M256 92C270 206 306 242 420 256C306 270 270 306 256 420C242 306 206 270 92 256C206 242 242 206 256 92Z';

/** The Dalil mark, colored by tokens. */
export function logo(className: string): SVGElement {
  const root = svg('svg', { viewBox: '0 0 512 512', 'aria-hidden': 'true', focusable: 'false', class: className });
  root.append(
    svg('rect', { width: '512', height: '512', rx: '120', fill: 'var(--dl-avatar-bg)' }),
    svg('path', { d: STAR_PATH, fill: 'var(--dl-avatar-ink)' }),
    svg('circle', { cx: '392', cy: '128', r: '20', fill: 'var(--dl-avatar-ink)', opacity: '0.7' }),
  );
  return root;
}

export { svg };
