import { describe, expect, it } from 'vitest';
import { litStars, STARS } from '../src/ui/constellation.ts';

describe('constellation', () => {
  it('lights one star per question, up to the guide star', () => {
    expect(litStars(0)).toBe(0);
    expect(litStars(3)).toBe(3);
    expect(litStars(STARS.length)).toBe(STARS.length);
    expect(litStars(500)).toBe(STARS.length);
    expect(litStars(-1)).toBe(0);
  });

  it('ends with the guide star, the highest point of the path', () => {
    const guide = STARS[STARS.length - 1];
    expect(Math.min(...STARS.map(([, y]) => y))).toBe(guide[1]);
  });
});
