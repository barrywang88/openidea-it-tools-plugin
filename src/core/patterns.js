// Reusable tool layouts.

import { h } from './dom.js';
import { alert, button, note, output, textarea } from './ui.js';
import { t } from './i18n.js';
import { attempt } from './ui.js';

/**
 * One-way conversion: an input area, a result area and an error line.
 * `convert` may throw; the message is shown instead of the result.
 */
export function converter(root, { from, to, placeholder = '', convert, sample = '', rows = 10, note: noteText }) {
  const input = textarea({ label: from, placeholder, rows });
  const out = output({ label: to, rows });
  const error = h('div');
  const run = () => attempt(error, () => out.setValue(convert(input.el.value)));
  input.el.addEventListener('input', run);
  root.append(
    input,
    h('div', { class: 'row tight' },
      sample && button('示例', () => {
        input.el.value = sample;
        run();
      }, { small: true }),
      button(t('clear'), () => {
        input.el.value = '';
        out.setValue('');
        error.replaceChildren();
      }, { small: true })),
    error,
    out,
    noteText && note(noteText),
  );
  if (sample) {
    input.el.value = sample;
    run();
  }
  return { input, out, error, run };
}

/** Two-way conversion with a swap button: `encode` goes left->right, `decode` right->left. */
export function twoWay(root, { labelA, labelB, encode, decode, sampleA = '', rows = 8, placeholderA = '', placeholderB = '' }) {
  const a = textarea({ label: labelA, placeholder: placeholderA, rows });
  const b = textarea({ label: labelB, placeholder: placeholderB, rows });
  const error = h('div');
  let forward = true;
  const run = () => {
    attempt(error, () => {
      b.el.value = forward ? encode(a.el.value) : decode(b.el.value);
    });
  };
  a.el.addEventListener('input', () => {
    forward = true;
    run();
  });
  b.el.addEventListener('input', () => {
    forward = false;
    run();
  });
  const swap = () => {
    const text = a.el.value;
    a.el.value = b.el.value;
    b.el.value = text;
    forward = true;
    run();
  };
  root.append(
    a,
    h('div', { class: 'row tight' },
      button(t('swap'), swap, { small: true }),
      sampleA && button('示例', () => {
        a.el.value = sampleA;
        forward = true;
        run();
      }, { small: true }),
      button(t('clear'), () => {
        a.el.value = '';
        b.el.value = '';
        error.replaceChildren();
      }, { small: true })),
    error,
    b,
  );
  if (sampleA) {
    a.el.value = sampleA;
    run();
  }
  return { a, b, error, run };
}

export function errorBox() {
  return h('div');
}

export { alert, attempt };
