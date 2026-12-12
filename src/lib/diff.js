// Text and JSON diffing.

import { diffChars, diffLines, diffWords } from 'diff';

export function textDiff(oldText, newText, mode = 'lines') {
  if (mode === 'words') return diffWords(String(oldText), String(newText));
  if (mode === 'chars') return diffChars(String(oldText), String(newText));
  return diffLines(String(oldText), String(newText));
}

const typeOf = (value) => (value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value);

export function jsonDiff(left, right) {
  const changes = [];
  walk(left, right, '', changes);
  return changes;
}

function walk(a, b, path, out) {
  const typeA = typeOf(a);
  const typeB = typeOf(b);
  if (typeA !== typeB) {
    out.push({ path: path || '(根)', type: 'changed', old: a, new: b });
    return;
  }
  if (typeA === 'array') {
    const max = Math.max(a.length, b.length);
    for (let i = 0; i < max; i++) {
      const childPath = `${path}[${i}]`;
      if (i >= a.length) out.push({ path: childPath, type: 'added', new: b[i] });
      else if (i >= b.length) out.push({ path: childPath, type: 'removed', old: a[i] });
      else walk(a[i], b[i], childPath, out);
    }
    return;
  }
  if (typeA === 'object') {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const childPath = path ? `${path}.${key}` : key;
      if (!(key in a)) out.push({ path: childPath, type: 'added', new: b[key] });
      else if (!(key in b)) out.push({ path: childPath, type: 'removed', old: a[key] });
      else walk(a[key], b[key], childPath, out);
    }
    return;
  }
  if (a !== b) out.push({ path: path || '(根)', type: 'changed', old: a, new: b });
}

export function formatValue(value) {
  return typeof value === 'string' ? value : JSON.stringify(value);
}
