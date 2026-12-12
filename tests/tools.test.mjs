import test from 'node:test';
import assert from 'node:assert/strict';

import { allTools, missingTools, searchTools } from '../src/tools/index.js';
import { EXCLUDED } from '../src/excluded.js';
import { CATEGORY_ORDER } from '../src/core/i18n.js';
import meta from '../src/data/tools-meta.json' with { type: 'json' };

test('every tool of the metadata is implemented, except the excluded ones', () => {
  assert.deepEqual(missingTools(EXCLUDED), []);
  assert.equal(allTools().length, Object.keys(meta).length - EXCLUDED.length);
  assert.equal(allTools().length, 77);
});

test('tools carry a title, a description, a category and a render function', () => {
  for (const item of allTools()) {
    assert.ok(item.title.en && item.title.zh, `${item.id} title`);
    assert.ok(item.description.en, `${item.id} description`);
    assert.ok(CATEGORY_ORDER.includes(item.category), `${item.id} category ${item.category}`);
    assert.equal(typeof item.render, 'function', `${item.id} render`);
    assert.ok(item.icon, `${item.id} icon`);
  }
});

test('ids are unique and match the metadata keys', () => {
  const ids = allTools().map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(meta[id], id);
});

test('search matches titles, ids and keywords', () => {
  assert.ok(searchTools('json').length >= 5);
  assert.ok(searchTools('jwt').some((item) => item.id === 'jwt-parser'));
  assert.ok(searchTools('二维码').some((item) => item.id === 'qrcode-generator'));
  assert.equal(searchTools('definitely-not-a-tool').length, 0);
});

test('the excluded tools are the ones the sandbox cannot support', () => {
  assert.deepEqual(EXCLUDED, ['camera-recorder', 'mac-address-lookup', 'pdf-signature-checker']);
  for (const id of EXCLUDED) assert.ok(meta[id], id);
});
