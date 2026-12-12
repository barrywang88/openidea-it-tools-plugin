// UI building blocks shared by every tool.

import { h, clear } from './dom.js';
import { copy as copyText } from './clipboard.js';
import { t } from './i18n.js';

export function field(label, control, hint) {
  return h('div', { class: 'field' }, label && h('label', null, label), control, hint && h('div', { class: 'hint' }, hint));
}

export function input({ label, value = '', placeholder, type = 'text', mono, onInput, hint, ...rest } = {}) {
  const el = h('input', { type, value, placeholder, class: mono ? 'mono' : null, ...rest });
  if (onInput) el.addEventListener('input', () => onInput(el.value, el));
  if (label === null) return el;
  const wrap = field(label, el, hint);
  wrap.el = el;
  return wrap;
}

export function textarea({ label, value = '', placeholder, rows = 8, mono = true, readOnly = false, onInput, hint, grow = false } = {}) {
  const el = h('textarea', { placeholder, rows, class: mono ? 'mono' : null, spellcheck: 'false', readOnly });
  el.value = value;
  if (grow) {
    const fit = () => {
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight + 2, 480) + 'px';
    };
    el.addEventListener('input', fit);
    queueMicrotask(fit);
  }
  if (onInput) el.addEventListener('input', () => onInput(el.value, el));
  if (label === null) return el;
  const wrap = field(label, el, hint);
  wrap.el = el;
  return wrap;
}

export function select({ label, options, value, onChange, hint } = {}) {
  const el = h('select', null, options.map(([v, text]) => h('option', { value: v, selected: v === value }, text)));
  if (onChange) el.addEventListener('change', () => onChange(el.value, el));
  if (label === null) return el;
  const wrap = field(label, el, hint);
  wrap.el = el;
  return wrap;
}

export function checkbox(label, checked, onChange) {
  const box = h('input', { type: 'checkbox', checked });
  if (onChange) box.addEventListener('change', () => onChange(box.checked, box));
  const wrap = h('label', { class: 'check' }, box, label);
  wrap.el = box;
  return wrap;
}

export function number({ label, value = 0, min, max, step = 1, onInput, hint, width } = {}) {
  const el = h('input', { type: 'number', value, min, max, step, style: width ? { width } : null });
  if (onInput) el.addEventListener('input', () => onInput(el.value === '' ? '' : Number(el.value), el));
  if (label === null) return el;
  const wrap = field(label, el, hint);
  wrap.el = el;
  return wrap;
}

export function button(label, onClick, { primary, small, icon, title, disabled } = {}) {
  return h('button', { class: [primary && 'primary', small && 'small'].filter(Boolean).join(' ') || null, title, disabled, onClick }, icon && h('span', null, icon + ' '), label);
}

export function row(...children) {
  return h('div', { class: 'row' }, children);
}

export function col(...children) {
  return h('div', { class: 'col' }, children);
}

export function grid(cols, ...children) {
  return h('div', { class: cols >= 3 ? 'grid3' : 'grid2' }, children);
}

export function card(title, ...children) {
  return h('div', { class: 'card' }, title && h('div', { class: 'card-title' }, title), children);
}

/** A labelled output area with a copy button in its header. */
export function output({ label, value = '', rows = 8, grow = true } = {}) {
  const area = textarea({ label: null, value, rows, readOnly: true, grow });
  const copyBtn = button(t('copy'), () => copyText(area.value), { small: true });
  const head = h('div', { class: 'out-head' }, h('span', { class: 'note' }, label || t('result')), h('span', { class: 'spacer' }), copyBtn);
  const root = h('div', { class: 'field' }, head, area);
  root.setValue = (text) => {
    area.value = text;
    area.dispatchEvent(new Event('input'));
  };
  root.area = area;
  root.copyBtn = copyBtn;
  return root;
}

export function copyButton(getText, label) {
  return button(label || t('copy'), () => copyText(typeof getText === 'function' ? getText() : getText), { small: true });
}

export function alert(kind, text) {
  return h('div', { class: 'alert ' + kind }, text);
}

export function note(text) {
  return h('div', { class: 'note' }, text);
}

export function kv(pairs) {
  const dl = h('dl', { class: 'kv' });
  for (const [key, value, mono] of pairs) {
    dl.append(h('dt', null, key), h('dd', { class: mono ? 'mono' : null }, value));
  }
  return dl;
}

/** columns: [{ title, num }]; rows: array of arrays (strings or nodes). */
export function table(columns, rows, { maxHeight } = {}) {
  const head = h('tr', null, columns.map((c) => h('th', { class: c.num ? 'num' : null }, c.title)));
  const body = h('tbody', null, rows.map((r) => h('tr', null, r.map((cell, i) => h('td', { class: columns[i] && columns[i].num ? 'num' : null }, cell)))));
  const el = h('table', { class: 'data' }, h('thead', null, head), body);
  return maxHeight === 0 ? el : h('div', { class: 'table-wrap', style: maxHeight ? { maxHeight } : null }, el);
}

export function code(text) {
  return h('pre', { class: 'code' }, text);
}

export function stats(items) {
  return h('div', { class: 'stats' }, items.map(([label, value]) => h('div', { class: 'stat' }, h('div', { class: 'v' }, value), h('div', { class: 'l' }, label))));
}

/** A titled section with a body element that can be replaced. */
export function section(title, body) {
  const wrap = h('div', { class: 'col' }, title && h('div', { class: 'note' }, title), body);
  wrap.setBody = (next) => {
    clear(wrap);
    if (title) wrap.append(h('div', { class: 'note' }, title));
    wrap.append(next);
  };
  return wrap;
}

let toastHost = null;

export function toast(message, kind = 'info') {
  if (!toastHost) {
    toastHost = h('div', { class: 'toast-host' });
    document.body.append(toastHost);
  }
  const el = h('div', { class: 'toast ' + kind }, message);
  toastHost.append(el);
  setTimeout(() => el.remove(), 2200);
}

/** Runs fn and shows the error in `target` (an element whose content is replaced) instead of throwing. */
export function attempt(target, fn) {
  try {
    const result = fn();
    if (target) clear(target);
    return result;
  } catch (error) {
    if (target) {
      clear(target);
      target.append(alert('error', String(error && error.message ? error.message : error)));
    }
    return undefined;
  }
}
