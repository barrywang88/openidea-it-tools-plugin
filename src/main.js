// Application shell: search, category navigation, favorites and the tool area.

import { h, clear } from './core/dom.js';
import { allTools, getTool, searchTools } from './core/registry.js';
import { CATEGORY_LABELS, CATEGORY_ORDER, getLang, onLangChange, pick, setLang, t } from './core/i18n.js';
import './tools/index.js';

const state = {
  current: null,
  query: '',
  favorites: new Set(),
};

const roots = new Map(); // tool id -> its mounted root, so switching back keeps the state
const nav = new Map(); // tool id -> sidebar button

const searchBox = h('input', { type: 'search', placeholder: t('search'), spellcheck: 'false', 'aria-label': t('search') });
const langBtn = h('button', { class: 'small ghost', title: 'Language / 语言' }, t('lang'));
const sidebar = h('nav', { class: 'sidebar' });
const head = h('div', { class: 'tool-head' });
const bodyHost = h('div', { class: 'tool-body' });
const main = h('main', { class: 'main' }, head, bodyHost);

function renderSidebar() {
  clear(sidebar);
  nav.clear();
  const visible = searchTools(state.query);
  const byId = new Map(visible.map((item) => [item.id, item]));

  const addItem = (item) => {
    const btn = h('button', { class: 'nav-item' + (item.id === state.current ? ' active' : ''), onClick: () => select(item.id) },
      h('span', { class: 'ico' }, item.icon),
      h('span', { class: 'label' }, pick(item.title)));
    nav.set(item.id, btn);
    sidebar.append(btn);
  };

  const favorites = state.favorites.size
    ? [...state.favorites].map((id) => byId.get(id)).filter(Boolean)
    : [];
  if (favorites.length) {
    sidebar.append(h('div', { class: 'group-title' }, t('favorites')));
    favorites.forEach(addItem);
  }

  for (const category of CATEGORY_ORDER) {
    const items = visible.filter((item) => item.category === category);
    if (!items.length) continue;
    sidebar.append(h('div', { class: 'group-title' }, pick(CATEGORY_LABELS[category])));
    items.forEach(addItem);
  }

  if (!visible.length) sidebar.append(h('div', { class: 'empty' }, t('noResult')));
}

function renderHead() {
  clear(head);
  const item = state.current && getTool(state.current);
  if (!item) {
    head.append(h('div', { class: 'titles' }, h('h1', null, 'IT Tools'), h('p', null, `${allTools().length} ${t('tools')}`)));
    return;
  }
  const starred = state.favorites.has(item.id);
  const star = h('button', {
    class: 'ghost',
    title: starred ? t('unfavorite') : t('favorite'),
    onClick: () => {
      if (starred) state.favorites.delete(item.id);
      else state.favorites.add(item.id);
      renderHead();
      renderSidebar();
    },
  }, starred ? '★' : '☆');
  head.append(
    h('div', { class: 'titles' }, h('h1', null, item.icon + ' ' + pick(item.title)), h('p', null, pick(item.description))),
    star,
  );
}

function select(id) {
  const item = getTool(id);
  if (!item) return;
  state.current = id;
  try {
    history.replaceState(null, '', '#' + id);
  } catch {
    // an opaque-origin frame has no history to update
  }
  let root = roots.get(id);
  if (!root) {
    root = h('div', { class: 'col' });
    try {
      item.render(root);
    } catch (error) {
      clear(root);
      root.append(h('div', { class: 'alert error' }, `${t('error')}: ${error && error.message ? error.message : error}`));
    }
    roots.set(id, root);
  }
  clear(bodyHost);
  bodyHost.append(root);
  renderHead();
  for (const [toolId, btn] of nav) {
    const active = toolId === id;
    btn.classList.toggle('active', active);
    if (active && btn.scrollIntoView) btn.scrollIntoView({ block: 'nearest' });
  }
}

searchBox.addEventListener('input', () => {
  state.query = searchBox.value;
  renderSidebar();
  const first = sidebar.querySelector('.nav-item');
  if (state.query && first && !state.current) first.click();
});

searchBox.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    const first = sidebar.querySelector('.nav-item');
    if (first) first.click();
  } else if (event.key === 'Escape') {
    searchBox.value = '';
    state.query = '';
    renderSidebar();
  }
});

langBtn.addEventListener('click', () => {
  setLang(getLang() === 'zh' ? 'en' : 'zh');
  searchBox.placeholder = t('search');
  langBtn.textContent = t('lang');
  renderHead();
  renderSidebar();
});

document.addEventListener('keydown', (event) => {
  const inField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement && document.activeElement.tagName);
  if ((event.key === '/' && !inField) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')) {
    event.preventDefault();
    searchBox.focus();
    searchBox.select();
  }
});

onLangChange(() => {
  renderHead();
  renderSidebar();
});

function boot() {
  const app = document.getElementById('app');
  clear(app);
  app.append(
    h('div', { class: 'app' },
      h('header', { class: 'topbar' },
        h('span', { class: 'brand' }, '🧰 IT Tools'),
        h('div', { class: 'search' }, searchBox),
        langBtn),
      h('div', { class: 'body' }, sidebar, main)));
  renderSidebar();
  renderHead();
  const wanted = location.hash.slice(1);
  if (wanted && getTool(wanted)) select(wanted);
  else if (allTools().length) select(allTools()[0].id);
  if (window.openidea && window.openidea.theme) document.documentElement.dataset.theme = window.openidea.theme.dark ? 'dark' : 'light';
  if (window.openidea && window.openidea.onThemeChange) {
    window.openidea.onThemeChange((theme) => {
      document.documentElement.dataset.theme = theme && theme.dark ? 'dark' : 'light';
    });
  }
}

boot();
