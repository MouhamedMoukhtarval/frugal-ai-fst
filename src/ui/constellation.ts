import { svg } from './dom.ts';

/**
 * The home-screen constellation: "dalil" means guide, and desert travellers
 * follow the stars. Each question asked lights the next star and draws the
 * line to it; the last one is the guide star. Counts questions across visits,
 * so the sky fills up with use. Pure SVG, no image; decorative (the caption
 * next to it says the same in words).
 */

/** Star positions in a 320×130 sky, in lighting order; the last is the guide star. */
export const STARS: readonly (readonly [number, number])[] = [
  [20, 110],
  [56, 92],
  [88, 104],
  [120, 76],
  [154, 86],
  [186, 58],
  [218, 68],
  [252, 42],
  [294, 22],
];

/** Stars lit for a number of questions (all of them once the path is complete). */
export const litStars = (questions: number): number => Math.max(0, Math.min(STARS.length, Math.floor(questions)));

export function constellation(questions: number): SVGElement {
  const lit = litStars(questions);
  const root = svg('svg', {
    viewBox: '0 0 320 130',
    'aria-hidden': 'true',
    focusable: 'false',
    class: 'constellation',
    'data-complete': String(lit === STARS.length),
  });
  // Lines first, so stars sit on top of them.
  for (let i = 1; i < lit; i++) {
    const [x1, y1] = STARS[i - 1];
    const [x2, y2] = STARS[i];
    root.append(
      svg('line', {
        x1: String(x1),
        y1: String(y1),
        x2: String(x2),
        y2: String(y2),
        class: 'c-line',
        style: `--i: ${i}`,
      }),
    );
  }
  STARS.forEach(([x, y], i) => {
    const on = i < lit;
    const guide = i === STARS.length - 1;
    const attrs = { class: `c-star${on ? ' c-on' : ''}${guide ? ' c-guide' : ''}`, style: `--i: ${i}` };
    if (guide) {
      // A small four-point star, like the logo.
      const r = 9;
      const k = 2.2;
      root.append(
        svg('path', {
          ...attrs,
          d: `M${x} ${y - r}L${x + k} ${y - k}L${x + r} ${y}L${x + k} ${y + k}L${x} ${y + r}L${x - k} ${y + k}L${x - r} ${y}L${x - k} ${y - k}Z`,
        }),
      );
    } else {
      root.append(svg('circle', { ...attrs, cx: String(x), cy: String(y), r: on ? '3.2' : '2.2' }));
    }
  });
  return root;
}
