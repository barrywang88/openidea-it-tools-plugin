// Web tools: URLs, user agents, meta tags, reference tables, keycodes, HTML and emojis.

import { tool } from '../core/registry.js';
import { clear, h } from '../core/dom.js';
import {
  alert, attempt, button, card, copyButton, grid, input, kv, note, output, row, select, table, textarea,
} from '../core/ui.js';
import { t } from '../core/i18n.js';
import { converter } from '../core/patterns.js';
import { copy } from '../core/clipboard.js';
import { safeLinkDecode } from '../lib/text.js';
import { UAParser } from 'ua-parser-js';
import httpStatus from '../data/http-status-codes.json' with { type: 'json' };
import mimeDb from 'mime-db/db.json' with { type: 'json' };
import emojiList from '../data/emoji.json' with { type: 'json' };

tool('url-parser', 'web', '🔗', (root) => {
  const source = input({ label: 'URL', value: 'https://user:pass@example.com:8443/path/to/page?query=1&tag=a#section', mono: true });
  const error = h('div');
  const result = h('div', { class: 'col' });
  const render = () => attempt(error, () => {
    const url = new URL(source.el.value);
    const rows = [
      ['协议 (protocol)', url.protocol],
      ['源 (origin)', url.origin],
      ['主机 (host)', url.host],
      ['主机名 (hostname)', url.hostname],
      ['端口 (port)', url.port || '默认'],
      ['路径 (pathname)', url.pathname],
      ['查询串 (search)', url.search || '无'],
      ['片段 (hash)', url.hash || '无'],
      ['用户名', url.username || '无'],
      ['密码', url.password ? '••••••' : '无'],
    ];
    const params = [...url.searchParams.entries()];
    clear(result);
    result.append(
      kv(rows.map(([label, value]) => [label, value, true])),
      params.length ? card('查询参数', table([{ title: '键' }, { title: '值' }], params)) : note('没有查询参数'),
    );
  });
  source.el.addEventListener('input', render);
  root.append(source, error, result);
  render();
});

tool('user-agent-parser', 'web', '🕵️', (root) => {
  const source = textarea({ label: 'User-Agent', rows: 4, value: navigator.userAgent });
  const result = h('div', { class: 'col' });
  const render = () => {
    const parsed = new UAParser(source.el.value).getResult();
    const rows = [
      ['浏览器', `${parsed.browser.name || '未知'} ${parsed.browser.version || ''}`.trim()],
      ['引擎', `${parsed.engine.name || '未知'} ${parsed.engine.version || ''}`.trim()],
      ['操作系统', `${parsed.os.name || '未知'} ${parsed.os.version || ''}`.trim()],
      ['设备', `${parsed.device.vendor || ''} ${parsed.device.model || ''} ${parsed.device.type || ''}`.trim() || '未知'],
      ['CPU 架构', parsed.cpu.architecture || '未知'],
      ['UA 字符串', parsed.ua],
    ];
    clear(result);
    result.append(kv(rows.map(([label, value]) => [label, value, true])));
  };
  source.el.addEventListener('input', render);
  root.append(source, result);
  render();
});

tool('og-meta-generator', 'web', '🪧', (root) => {
  const title = input({ label: '标题', value: '示例页面' });
  const description = input({ label: '描述', value: '这是页面的简短描述。' });
  const url = input({ label: '页面地址', value: 'https://example.com/', mono: true });
  const image = input({ label: '图片地址', value: 'https://example.com/cover.png', mono: true });
  const siteName = input({ label: '站点名称', value: 'Example' });
  const type = select({ label: 'og:type', options: [['website', 'website'], ['article', 'article'], ['profile', 'profile'], ['video.other', 'video.other']], value: 'website' });
  const twitterCard = select({ label: 'Twitter 卡片', options: [['summary_large_image', 'summary_large_image'], ['summary', 'summary']], value: 'summary_large_image' });
  const out = output({ label: 'HTML 标签', rows: 12 });
  const escape = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const render = () => {
    const tags = [
      `<meta property="og:title" content="${escape(title.el.value)}">`,
      `<meta property="og:description" content="${escape(description.el.value)}">`,
      `<meta property="og:type" content="${escape(type.el.value)}">`,
      `<meta property="og:url" content="${escape(url.el.value)}">`,
      `<meta property="og:image" content="${escape(image.el.value)}">`,
      `<meta property="og:site_name" content="${escape(siteName.el.value)}">`,
      `<meta name="twitter:card" content="${escape(twitterCard.el.value)}">`,
      `<meta name="twitter:title" content="${escape(title.el.value)}">`,
      `<meta name="twitter:description" content="${escape(description.el.value)}">`,
      `<meta name="twitter:image" content="${escape(image.el.value)}">`,
      `<meta name="description" content="${escape(description.el.value)}">`,
    ];
    out.setValue(tags.join('\n'));
  };
  for (const control of [title.el, description.el, url.el, image.el, siteName.el]) control.addEventListener('input', render);
  for (const control of [type.el, twitterCard.el]) control.addEventListener('change', render);
  root.append(grid(2, title, description, url, image, siteName, type, twitterCard), out);
  render();
});

tool('http-status-codes', 'web', '📘', (root) => {
  const search = input({ label: '搜索（状态码、名称或描述）', placeholder: '404' });
  const result = h('div');
  const render = () => {
    const needle = search.el.value.trim().toLowerCase();
    const rows = [];
    for (const group of httpStatus) {
      for (const item of group.codes) {
        const haystack = `${item.code} ${item.name} ${item.description} ${item.type}`.toLowerCase();
        if (needle && !haystack.includes(needle)) continue;
        rows.push([item.code, item.name, item.description, item.type, group.category]);
      }
    }
    clear(result);
    result.append(
      rows.length
        ? table([{ title: '状态码', num: true }, { title: '名称' }, { title: '说明' }, { title: '类型' }, { title: '分类' }], rows)
        : note('没有匹配的状态码'),
    );
  };
  search.el.addEventListener('input', render);
  root.append(search, result);
  render();
});

tool('mime-types', 'web', '📄', (root) => {
  const search = input({ label: '搜索扩展名或类型', placeholder: 'json' });
  const byExtension = new Map();
  const byType = new Map();
  for (const [type, info] of Object.entries(mimeDb)) {
    byType.set(type, info.extensions || []);
    for (const extension of info.extensions || []) {
      if (!byExtension.has(extension)) byExtension.set(extension, []);
      byExtension.get(extension).push(type);
    }
  }
  const result = h('div');
  const LIMIT = 300;
  const render = () => {
    const needle = search.el.value.trim().toLowerCase();
    const rows = [];
    if (needle) {
      for (const [extension, types] of byExtension) {
        if (extension.includes(needle) || types.some((type) => type.includes(needle))) rows.push([`.${extension}`, types.join(', ')]);
      }
      for (const [type, extensions] of byType) {
        if (type.includes(needle)) rows.push([type, extensions.map((ext) => `.${ext}`).join(', ') || '—']);
      }
    } else {
      for (const [type, extensions] of byType) rows.push([type, extensions.map((ext) => `.${ext}`).join(', ') || '—']);
    }
    clear(result);
    if (!rows.length) {
      result.append(note('没有匹配的类型'));
      return;
    }
    result.append(
      table([{ title: '类型 / 扩展名' }, { title: '对应项' }], rows.slice(0, LIMIT)),
      rows.length > LIMIT ? note(`共 ${rows.length} 条，仅显示前 ${LIMIT} 条，请输入关键字缩小范围。`) : null,
    );
  };
  search.el.addEventListener('input', render);
  root.append(search, result);
  render();
});

tool('keycode-info', 'web', '⌨️', (root) => {
  const capture = h('div', {
    class: 'card',
    tabindex: '0',
    style: { padding: '24px', textAlign: 'center', cursor: 'text' },
  }, '点击此处，然后按下任意键');
  const result = h('div');
  const locations = ['标准', '左侧', '右侧', '数字小键盘'];
  capture.addEventListener('keydown', (event) => {
    event.preventDefault();
    const modifiers = [
      event.ctrlKey ? 'Ctrl' : null,
      event.shiftKey ? 'Shift' : null,
      event.altKey ? 'Alt' : null,
      event.metaKey ? 'Meta' : null,
    ].filter(Boolean);
    clear(result);
    result.append(kv([
      ['key', event.key, true],
      ['code', event.code, true],
      ['keyCode', String(event.keyCode), true],
      ['which', String(event.which), true],
      ['location', `${event.location}（${locations[event.location] || '未知'}）`],
      ['修饰键', modifiers.length ? modifiers.join(' + ') : '无'],
      ['repeat', event.repeat ? '是' : '否'],
    ]));
  });
  root.append(capture, result, note('按键事件只在焦点位于上方区域时捕获，不会写入编辑器。'));
});

tool('html-wysiwyg-editor', 'web', '✍️', (root) => {
  const editor = h('div', { class: 'wysiwyg', contenteditable: 'true' });
  editor.innerHTML = '<p>在这里输入内容，然后查看下方生成的 HTML。</p>';
  const source = textarea({ label: 'HTML 源码', rows: 8 });
  const commands = [
    ['加粗', 'bold'], ['斜体', 'italic'], ['下划线', 'underline'],
    ['H1', 'formatBlock:H1'], ['H2', 'formatBlock:H2'], ['段落', 'formatBlock:P'],
    ['无序列表', 'insertUnorderedList'], ['有序列表', 'insertOrderedList'],
    ['引用', 'formatBlock:BLOCKQUOTE'], ['代码', 'formatBlock:PRE'],
  ];
  const toolbar = h('div', { class: 'row tight' }, commands.map(([label, command]) => button(label, () => {
    editor.focus();
    const [name, value] = command.split(':');
    document.execCommand(name, false, value);
    sync();
  }, { small: true })));
  let syncing = false;
  const sync = () => {
    if (syncing) return;
    syncing = true;
    source.el.value = editor.innerHTML;
    syncing = false;
  };
  editor.addEventListener('input', sync);
  source.el.addEventListener('input', () => {
    syncing = true;
    editor.innerHTML = source.el.value;
    syncing = false;
  });
  root.append(toolbar, editor, source, row(copyButton(() => source.el.value, '复制 HTML')), note('编辑区使用浏览器原生富文本命令（execCommand）。'));
  sync();
});

tool('safelink-decoder', 'web', '🛡️', (root) => {
  converter(root, {
    from: 'Outlook SafeLink 地址',
    to: '真实地址',
    convert: safeLinkDecode,
    sample: 'https://nam.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fpath&data=05%7C01%7C',
  });
});

tool('emoji-picker', 'web', '😀', (root) => {
  const search = input({ label: '搜索（名称或关键字）', placeholder: 'smile' });
  const groups = ['全部分组', ...new Set(emojiList.map((item) => item.g))];
  const group = select({ label: '分组', options: groups.map((value) => [value, value]), value: '全部分组' });
  const grid = h('div', { class: 'emoji-grid' });
  const detail = h('div', { class: 'col' });
  const LIMIT = 600;
  const render = () => {
    const needle = search.el.value.trim().toLowerCase();
    const filtered = emojiList.filter((item) => {
      if (group.el.value !== '全部分组' && item.g !== group.el.value) return false;
      if (!needle) return true;
      return item.n.toLowerCase().includes(needle) || item.k.some((keyword) => keyword.toLowerCase().includes(needle));
    });
    clear(grid);
    for (const item of filtered.slice(0, LIMIT)) {
      grid.append(h('button', {
        title: item.n,
        onClick: () => {
          copy(item.e);
          show(item);
        },
      }, item.e));
    }
    if (!filtered.length) grid.append(note('没有匹配的 emoji'));
    if (filtered.length > LIMIT) grid.append(note(`共 ${filtered.length} 个，仅显示前 ${LIMIT} 个`));
  };
  const show = (item) => {
    const codePoints = [...item.e].map((char) => 'U+' + char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
    clear(detail);
    detail.append(kv([
      ['Emoji', item.e],
      ['名称', item.n],
      ['分组', item.g],
      ['码点', codePoints, true],
      ['Unicode 转义', [...item.e].map((char) => '\\u{' + char.codePointAt(0).toString(16) + '}').join(''), true],
    ]));
  };
  search.el.addEventListener('input', render);
  group.el.addEventListener('change', render);
  root.append(row(search, group), grid, detail, note('点击任意 emoji 即可复制到剪贴板。'));
  render();
  show(emojiList[0]);
});

tool('device-information', 'web', '💻', (root) => {
  const rows = [
    ['User-Agent', navigator.userAgent],
    ['平台 (platform)', navigator.platform || '未知'],
    ['语言', navigator.language],
    ['首选语言列表', (navigator.languages || []).join(', ')],
    ['逻辑核心数', navigator.hardwareConcurrency ? String(navigator.hardwareConcurrency) : '未知'],
    ['设备内存 (GB)', navigator.deviceMemory ? String(navigator.deviceMemory) : '未知'],
    ['触摸点数', String(navigator.maxTouchPoints || 0)],
    ['在线状态', navigator.onLine ? '在线' : '离线'],
    ['屏幕分辨率', `${screen.width} × ${screen.height}`],
    ['可用屏幕区域', `${screen.availWidth} × ${screen.availHeight}`],
    ['颜色深度', `${screen.colorDepth} 位`],
    ['设备像素比', String(window.devicePixelRatio)],
    ['窗口尺寸', `${window.innerWidth} × ${window.innerHeight}`],
    ['时区', Intl.DateTimeFormat().resolvedOptions().timeZone || '未知'],
    ['时区偏移（分钟）', String(new Date().getTimezoneOffset())],
    ['日期本地化', new Date().toLocaleString()],
  ];
  root.append(
    table([{ title: '项' }, { title: '值' }], rows.map(([label, value]) => [label, h('span', { class: 'mono' }, value)])),
    note('信息来自当前插件页面所在的浏览器环境（沙箱 frame），与宿主机器可能略有差异。'),
  );
});
