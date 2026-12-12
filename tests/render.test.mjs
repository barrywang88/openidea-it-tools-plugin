// Renders every tool once in a jsdom document: a tool that throws while building its
// UI, or builds nothing, fails here.

import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://localhost/' });
const { window } = dom;

for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'File', 'Blob', 'URL', 'Image']) {
  Object.defineProperty(globalThis, key, { value: window[key], configurable: true, writable: true });
}
Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true, writable: true });
Object.defineProperty(globalThis, 'screen', { value: window.screen, configurable: true, writable: true });

// Stubs for the few APIs jsdom does not implement.
const context2d = {
  fillStyle: '',
  fillRect() {},
  clearRect() {},
  getImageData: () => ({ data: [] }),
  putImageData() {},
  createImageData: () => ({ data: [] }),
  setTransform() {},
  drawImage() {},
  save() {},
  restore() {},
  beginPath() {},
  moveTo() {},
  lineTo() {},
  closePath() {},
  stroke() {},
  fill() {},
};
window.HTMLCanvasElement.prototype.getContext = () => context2d;
window.HTMLCanvasElement.prototype.toBlob = (callback) => callback(new Blob([]));
window.document.execCommand = () => true;
window.URL.createObjectURL = () => 'blob:stub';
window.URL.revokeObjectURL = () => {};
Object.defineProperty(window.navigator, 'clipboard', {
  value: { writeText: async () => {} },
  configurable: true,
});
Object.defineProperty(window.navigator, 'languages', { value: ['zh-CN', 'en'], configurable: true });

const { allTools } = await import('../src/tools/index.js');

const failures = [];
const hosts = [];

for (const item of allTools()) {
  const host = window.document.createElement('div');
  window.document.body.append(host);
  hosts.push(host);
  try {
    item.render(host);
    if (!host.childNodes.length) failures.push(`${item.id}: rendered nothing`);
  } catch (error) {
    failures.push(`${item.id}: ${error && error.stack ? error.stack.split('\n').slice(0, 3).join(' | ') : error}`);
  }
}

test('every tool renders without throwing', () => {
  assert.deepEqual(failures, []);
});

test('tools produce visible content', () => {
  const empty = hosts.filter((host) => !host.textContent.trim() && !host.querySelector('canvas, img, table, input, textarea'));
  assert.deepEqual(empty.map((host, index) => allTools()[index].id), []);
});

test('reacting to input and change events does not throw', () => {
  const errors = [];
  const onError = (event) => errors.push(event.error ? event.error.stack : event.message);
  window.addEventListener('error', onError);
  for (const host of hosts) {
    for (const control of host.querySelectorAll('input, textarea, select')) {
      if (control.type === 'file' || control.type === 'checkbox' || control.tagName === 'SELECT') {
        control.dispatchEvent(new window.Event('change', { bubbles: true }));
      } else {
        control.value = control.value + ' 1';
        control.dispatchEvent(new window.Event('input', { bubbles: true }));
      }
    }
  }
  window.removeEventListener('error', onError);
  assert.deepEqual(errors, []);
});

// Let the tools' timers notice that their roots are gone, so the test process can exit.
window.document.body.replaceChildren();
await new Promise((resolve) => setTimeout(resolve, 1200));
