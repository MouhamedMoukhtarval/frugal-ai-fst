/**
 * "Affichage" panel: text size and contrast, as native radio groups
 * (keyboard and screen-reader support come from the platform).
 */
import { TEXT_SIZES, type Contrast, type Preferences, type TextSize } from '../domain/preferences.ts';
import { h, icon } from './dom.ts';
import type { Strings } from './i18n.ts';

export interface DisplayActions {
  setTextSize(size: TextSize): void;
  setContrast(contrast: Contrast | null): void;
  /** Open the savings ticket or the live measurements (same sheet). */
  openSavings(view: 'savings' | 'measures'): void;
}

function option(name: string, value: string, checked: boolean, label: Node[], onChange: () => void): HTMLElement {
  return h(
    'label',
    { class: 'choice-option' },
    h('input', { type: 'radio', name, value, checked, onchange: onChange }),
    ...label,
  );
}

export function displayPanel(prefs: Preferences, t: Strings, actions: DisplayActions): HTMLElement {
  const contrastValue = prefs.contrast ?? 'system';
  const contrasts = ['system', 'standard', 'high'] as const;

  return h(
    'div',
    { class: 'panel' },
    h('h2', { id: 'dl-display-title' }, t.displayTitle),
    h(
      'fieldset',
      { class: 'choice' },
      h('legend', {}, t.textSizeLabel),
      h(
        'div',
        { class: 'choice-options' },
        ...TEXT_SIZES.map((size) =>
          option(
            'dl-text-size',
            size,
            prefs.textSize === size,
            [
              h('span', { class: 'choice-sample', 'data-size': size, 'aria-hidden': 'true' }, 'Aa'),
              h('span', {}, t.textSizes[size]),
            ],
            () => actions.setTextSize(size),
          ),
        ),
      ),
    ),
    h(
      'fieldset',
      { class: 'choice' },
      h('legend', {}, t.contrastLabel),
      h(
        'div',
        { class: 'choice-options' },
        ...contrasts.map((value) =>
          option(
            'dl-contrast',
            value,
            contrastValue === value,
            [
              h('span', { class: 'choice-swatch', 'data-contrast': value, 'aria-hidden': 'true' }),
              h('span', {}, t.contrastOptions[value]),
            ],
            () => actions.setContrast(value === 'system' ? null : value),
          ),
        ),
      ),
    ),
    h('p', { class: 'panel-note' }, t.displayNote),
    h('p', { class: 'panel-note' }, t.shortcutHint),
    h(
      'div',
      { class: 'panel-links' },
      h(
        'button',
        { class: 'panel-link', type: 'button', onclick: () => actions.openSavings('savings') },
        icon('receipt'),
        h('span', {}, t.savingsOpen),
      ),
      h(
        'button',
        { class: 'panel-link', type: 'button', onclick: () => actions.openSavings('measures') },
        icon('gauge'),
        h('span', {}, t.measures.tab),
      ),
    ),
  );
}
