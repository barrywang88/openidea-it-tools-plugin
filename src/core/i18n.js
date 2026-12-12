// Chinese is the default language; English is available from the sidebar.

const dict = {
  zh: {
    search: '搜索工具',
    noResult: '没有匹配的工具',
    favorites: '我的收藏',
    copy: '复制',
    copied: '已复制到剪贴板',
    copyFailed: '复制失败，请手动选择文本复制',
    result: '结果',
    input: '输入',
    favorite: '收藏',
    unfavorite: '取消收藏',
    lang: 'EN',
    tools: '个工具',
    clear: '清空',
    swap: '交换',
    download: '下载',
    error: '错误',
    none: '无',
    yes: '是',
    no: '否',
  },
  en: {
    search: 'Search tools',
    noResult: 'No matching tool',
    favorites: 'Your favorite tools',
    copy: 'Copy',
    copied: 'Copied to the clipboard',
    copyFailed: 'Copy failed, select the text and copy it manually',
    result: 'Result',
    input: 'Input',
    favorite: 'Add to favorites',
    unfavorite: 'Remove from favorites',
    lang: '中文',
    tools: 'tools',
    clear: 'Clear',
    swap: 'Swap',
    download: 'Download',
    error: 'Error',
    none: 'None',
    yes: 'Yes',
    no: 'No',
  },
};

export const CATEGORY_LABELS = {
  crypto: { zh: '加密', en: 'Crypto' },
  converter: { zh: '转换器', en: 'Converter' },
  web: { zh: 'Web', en: 'Web' },
  media: { zh: '图片和视频', en: 'Images & Videos' },
  development: { zh: '开发', en: 'Development' },
  network: { zh: '网络', en: 'Network' },
  math: { zh: '数学', en: 'Math' },
  measurement: { zh: '测量', en: 'Measurement' },
  text: { zh: '文本', en: 'Text' },
  data: { zh: '数据', en: 'Data' },
};

export const CATEGORY_ORDER = ['crypto', 'converter', 'web', 'media', 'development', 'network', 'math', 'measurement', 'text', 'data'];

let lang = 'zh';
const listeners = new Set();

export function getLang() {
  return lang;
}

export function setLang(next) {
  if (next !== 'zh' && next !== 'en') return;
  lang = next;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  for (const listener of listeners) listener(lang);
}

export function onLangChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function t(key) {
  return dict[lang][key] ?? dict.en[key] ?? key;
}

/** Picks the current language out of a `{ zh, en }` pair. */
export function pick(pair) {
  if (!pair) return '';
  return pair[lang] ?? pair.en ?? '';
}
