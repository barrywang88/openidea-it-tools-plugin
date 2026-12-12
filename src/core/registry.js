// Tool registry. A tool is a pure client-side function that builds its own DOM.

import meta from '../data/tools-meta.json' with { type: 'json' };

const tools = new Map();

/**
 * @param {object} def
 * @param {string} def.id        matches a key of tools-meta.json
 * @param {string} def.category  one of CATEGORY_ORDER
 * @param {string} def.icon      a single glyph shown in the sidebar
 * @param {(root: HTMLElement) => void} def.render
 */
export function tool(id, category, icon, render) {
  const info = meta[id];
  if (!info) throw new Error(`tools-meta.json has no entry for "${id}"`);
  if (tools.has(id)) throw new Error(`tool "${id}" is registered twice`);
  tools.set(id, { id, category, icon, render, title: info.title, description: info.description, keywords: info.keywords });
}

export function allTools() {
  return [...tools.values()];
}

export function getTool(id) {
  return tools.get(id);
}

/** Ids in the metadata that no tool registered — the build fails on these. */
export function missingTools(excluded) {
  return Object.keys(meta).filter((id) => !tools.has(id) && !excluded.includes(id));
}

export function searchTools(query, list = allTools()) {
  const needle = query.trim().toLowerCase();
  if (!needle) return list;
  const words = needle.split(/\s+/);
  return list.filter((item) => {
    const haystack = [item.id, item.title.en, item.title.zh, item.description.en, item.description.zh, ...item.keywords]
      .join(' ')
      .toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}
