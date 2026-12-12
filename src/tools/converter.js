// Converter tools: numbers, encodings, colours, dates, units and text transformations.

import { tool } from '../core/registry.js';
import { clear, download, h } from '../core/dom.js';
import {
  alert, attempt, button, card, checkbox, copyButton, grid, input, kv, note, number, output, row, select, table, textarea,
} from '../core/ui.js';
import { t } from '../core/i18n.js';
import { converter, twoWay } from '../core/patterns.js';
import { base64ToBytes, bytesToBase64, bytesToUtf8, utf8ToBytes } from '../lib/bytes.js';
import {
  binaryToText, caseVariants, convertList, escapeHtml, obfuscate, slugify, splitList, textToBinary, toNato,
  textToUnicode, unescapeHtml, unicodeToText,
} from '../lib/text.js';
import { colorName, contrastRatio, parseColor, relativeLuminance, toCmykString, toHexString, toHslString, toHwbString, toRgbString } from '../lib/color.js';

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

function parseInBase(text, base) {
  const value = text.trim().toLowerCase();
  if (!value) throw new Error('请输入数字');
  const negative = value.startsWith('-');
  const body = negative ? value.slice(1) : value;
  let result = 0n;
  for (const char of body) {
    const digit = DIGITS.indexOf(char);
    if (digit < 0 || digit >= base) throw new Error(`字符 "${char}" 不属于 ${base} 进制`);
    result = result * BigInt(base) + BigInt(digit);
  }
  return negative ? -result : result;
}

tool('base-converter', 'converter', '🔢', (root) => {
  const source = input({ label: '数字', value: '42', mono: true });
  const base = select({
    label: '输入进制',
    options: [['2', '二进制'], ['8', '八进制'], ['10', '十进制'], ['16', '十六进制'], ['36', '36 进制']],
    value: '10',
  });
  const error = h('div');
  const result = h('div');
  const render = () => attempt(error, () => {
    const value = parseInBase(source.el.value, Number(base.el.value));
    const rows = [
      ['二进制', value.toString(2)],
      ['八进制', value.toString(8)],
      ['十进制', value.toString(10)],
      ['十六进制', value.toString(16).toUpperCase()],
      ['36 进制', value.toString(36).toUpperCase()],
    ];
    clear(result);
    result.append(table([{ title: '进制' }, { title: '值' }, { title: '' }], rows.map(([label, text]) => [label, h('span', { class: 'mono' }, text), copyButton(text)])));
  });
  source.el.addEventListener('input', render);
  base.el.addEventListener('change', render);
  root.append(row(source, base), error, result);
  render();
});

tool('base64-string-converter', 'converter', '🔤', (root) => {
  twoWay(root, {
    labelA: '文本',
    labelB: 'Base64',
    encode: (text) => bytesToBase64(utf8ToBytes(text)),
    decode: (text) => bytesToUtf8(base64ToBytes(text)),
    sampleA: 'Hello, 世界! 🌍',
  });
});

tool('base64-file-converter', 'converter', '📁', (root) => {
  const fileResult = output({ label: 'Base64（data URL）', rows: 6 });
  const fileInfo = h('div');
  const picker = h('input', { type: 'file' });
  const manualName = input({ label: '文件名', value: 'download.bin' });
  const manualBase64 = textarea({ label: 'Base64 或 data URL', rows: 6, placeholder: 'data:image/png;base64,…' });
  const error = h('div');

  const showFile = (name, bytes, mime) => {
    const base64 = bytesToBase64(bytes);
    clear(fileInfo);
    fileInfo.append(kv([['文件', name], ['大小', `${bytes.length} 字节`], ['类型', mime || '未知']]));
    fileResult.setValue(mime ? `data:${mime};base64,${base64}` : base64);
  };

  picker.addEventListener('change', async () => {
    const file = picker.files && picker.files[0];
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      showFile(file.name, bytes, file.type);
    } catch (err) {
      clear(error);
      error.append(alert('error', `读取文件失败：${err.message}`));
    }
  });

  const openWithIde = async () => {
    if (!window.openidea || !window.openidea.openFile) {
      picker.click();
      return;
    }
    try {
      const picked = await window.openidea.openFile({});
      if (!picked) return;
      const bytes = picked.data instanceof Uint8Array ? picked.data : new Uint8Array(picked.data);
      showFile(picked.name, bytes, guessMime(picked.name));
    } catch (err) {
      clear(error);
      error.append(alert('error', `读取文件失败：${err.message}`));
    }
  };

  const downloadFromBase64 = () => attempt(error, () => {
    const value = manualBase64.el.value.trim();
    const match = value.match(/^data:([^;,]*)?(;base64)?,(.*)$/s);
    const payload = match ? match[3] : value;
    const mime = match && match[1] ? match[1] : 'application/octet-stream';
    const bytes = base64ToBytes(payload);
    download(manualName.el.value || 'download.bin', bytes, mime);
  });

  root.append(
    card('文件 → Base64',
      row(picker, button('用 IDE 对话框选择文件', openWithIde, { small: true })),
      fileInfo,
      fileResult),
    card('Base64 → 文件',
      manualName,
      manualBase64,
      row(button(t('download'), downloadFromBase64, { primary: true })),
      error),
  );
});

function guessMime(name) {
  const ext = String(name).split('.').pop().toLowerCase();
  const map = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', pdf: 'application/pdf', json: 'application/json', txt: 'text/plain', zip: 'application/zip' };
  return map[ext] || 'application/octet-stream';
}

tool('case-converter', 'converter', '🔡', (root) => {
  const source = textarea({ label: t('input'), rows: 4, value: 'hello world example_text' });
  const body = h('tbody');
  const labels = {
    lowerCase: '小写 (lower case)', upperCase: '大写 (UPPER CASE)', camelCase: 'camelCase', pascalCase: 'PascalCase',
    snakeCase: 'snake_case', constantCase: 'CONSTANT_CASE', kebabCase: 'kebab-case', paramCase: 'param-case',
    dotCase: 'dot.case', pathCase: 'path/case', headerCase: 'Header-Case', capitalCase: 'Capital Case',
    sentenceCase: 'Sentence case', noCase: 'no case',
  };
  const render = () => {
    const variants = caseVariants(source.el.value);
    clear(body);
    for (const [key, value] of Object.entries(variants)) {
      body.append(h('tr', null, h('td', null, labels[key] || key), h('td', { class: 'mono' }, value), h('td', null, copyButton(value))));
    }
  };
  source.el.addEventListener('input', render);
  root.append(source, h('div', { class: 'table-wrap' },
    h('table', { class: 'data' },
      h('thead', null, h('tr', null, h('th', null, '形式'), h('th', null, '结果'), h('th', null, ''))),
      body)));
  render();
});

tool('color-converter', 'converter', '🎨', (root) => {
  const source = input({ label: '颜色（#hex、rgb()、hsl()）', value: '#18a058', mono: true });
  const swatch = h('div', { style: { width: '100%', height: '48px', borderRadius: '4px', border: '1px solid var(--openidea-border)' } });
  const error = h('div');
  const result = h('div', { class: 'col' });
  const render = () => attempt(error, () => {
    const color = parseColor(source.el.value);
    swatch.style.background = toRgbString(color);
    const rows = [
      ['HEX', toHexString(color)],
      ['RGB', toRgbString(color)],
      ['HSL', toHslString(color)],
      ['HWB', toHwbString(color)],
      ['CMYK', toCmykString(color)],
      ['名称', colorName(color)],
      ['相对亮度', relativeLuminance(color).toFixed(4)],
      ['与白色对比度', contrastRatio(color, { r: 255, g: 255, b: 255 })],
      ['与黑色对比度', contrastRatio(color, { r: 0, g: 0, b: 0 })],
    ];
    clear(result);
    result.append(table([{ title: '格式' }, { title: '值' }, { title: '' }], rows.map(([label, value]) => [label, h('span', { class: 'mono' }, value), copyButton(value)])));
  });
  source.el.addEventListener('input', render);
  root.append(source, swatch, error, result);
  render();
});

function isoWeek(date) {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  return Math.ceil(((target - yearStart) / 86400000 + 1) / 7);
}

tool('date-converter', 'converter', '📅', (root) => {
  const source = input({ label: '日期或时间戳（秒/毫秒均可）', value: new Date().toISOString(), mono: true });
  const error = h('div');
  const result = h('div');
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const render = () => attempt(error, () => {
    const value = source.el.value.trim();
    let date;
    if (/^-?\d+$/.test(value)) {
      let number = Number(value);
      if (Math.abs(number) < 1e11) number *= 1000;
      date = new Date(number);
    } else {
      date = new Date(value);
    }
    if (Number.isNaN(date.getTime())) throw new Error('无法解析该日期');
    const rows = [
      ['ISO 8601', date.toISOString()],
      ['本地时间', date.toLocaleString()],
      ['UTC', date.toUTCString()],
      ['时间戳（秒）', Math.floor(date.getTime() / 1000)],
      ['时间戳（毫秒）', date.getTime()],
      ['星期', weekdays[date.getDay()]],
      ['ISO 周数', `${isoWeek(date)}（${date.getFullYear()} 年）`],
      ['相对现在', relative(date)],
    ];
    clear(result);
    result.append(table([{ title: '格式' }, { title: '值' }, { title: '' }], rows.map(([label, text]) => [label, h('span', { class: 'mono' }, String(text)), copyButton(String(text))])));
  });
  source.el.addEventListener('input', render);
  root.append(source, row(button('现在', () => {
    source.el.value = new Date().toISOString();
    render();
  }, { small: true })), error, result);
  render();
});

function relative(date) {
  const diff = (date.getTime() - Date.now()) / 1000;
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
  for (const [unit, seconds] of units) {
    if (Math.abs(diff) >= seconds || unit === 'second') return formatter.format(Math.round(diff / seconds), unit);
  }
  return '';
}

const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];

export function toRoman(number) {
  if (!Number.isInteger(number) || number < 1 || number > 3999) throw new Error('罗马数字只支持 1 到 3999 的整数');
  let rest = number;
  let out = '';
  for (const [value, symbol] of ROMAN) {
    while (rest >= value) {
      out += symbol;
      rest -= value;
    }
  }
  return out;
}

export function fromRoman(text) {
  const value = text.trim().toUpperCase();
  if (!/^[MDCLXVI]+$/.test(value)) throw new Error('不是合法的罗马数字');
  const map = { M: 1000, D: 500, C: 100, L: 50, X: 10, V: 5, I: 1 };
  let total = 0;
  for (let i = 0; i < value.length; i++) {
    const current = map[value[i]];
    const next = map[value[i + 1]] || 0;
    total += current < next ? -current : current;
  }
  if (toRoman(total) !== value) throw new Error('不是合法的罗马数字');
  return total;
}

tool('roman-numeral-converter', 'converter', '🏛️', (root) => {
  twoWay(root, {
    labelA: '阿拉伯数字',
    labelB: '罗马数字',
    encode: (text) => toRoman(Number(text.trim())),
    decode: (text) => String(fromRoman(text)),
    sampleA: '2026',
  });
});

const TEMPERATURES = {
  celsius: { label: '摄氏度 (°C)', toCelsius: (v) => v },
  fahrenheit: { label: '华氏度 (°F)', toCelsius: (v) => (v - 32) * (5 / 9) },
  kelvin: { label: '开尔文 (K)', toCelsius: (v) => v - 273.15 },
  rankine: { label: '兰氏度 (°R)', toCelsius: (v) => (v - 491.67) * (5 / 9) },
  delisle: { label: '德利尔度 (°De)', toCelsius: (v) => 100 - v * (2 / 3) },
  newton: { label: '牛顿度 (°N)', toCelsius: (v) => v * (100 / 33) },
  reaumur: { label: '列氏度 (°Ré)', toCelsius: (v) => v * 1.25 },
  romer: { label: '罗默度 (°Rø)', toCelsius: (v) => (v - 7.5) * (40 / 21) },
};

const fromCelsius = {
  celsius: (c) => c,
  fahrenheit: (c) => c * (9 / 5) + 32,
  kelvin: (c) => c + 273.15,
  rankine: (c) => (c + 273.15) * (9 / 5),
  delisle: (c) => (100 - c) * 1.5,
  newton: (c) => c * (33 / 100),
  reaumur: (c) => c * 0.8,
  romer: (c) => c * (21 / 40) + 7.5,
};

tool('temperature-converter', 'converter', '🌡️', (root) => {
  const source = input({ label: '数值', value: '25', mono: true });
  const unit = select({ label: '单位', options: Object.entries(TEMPERATURES).map(([key, item]) => [key, item.label]), value: 'celsius' });
  const error = h('div');
  const result = h('div');
  const render = () => attempt(error, () => {
    const value = Number(source.el.value);
    if (source.el.value.trim() === '' || Number.isNaN(value)) throw new Error('请输入数字');
    const celsius = TEMPERATURES[unit.el.value].toCelsius(value);
    const rows = Object.entries(TEMPERATURES).map(([key, item]) => [item.label, fromCelsius[key](celsius).toFixed(2)]);
    clear(result);
    result.append(table([{ title: '单位' }, { title: '值', num: true }, { title: '' }], rows.map(([label, text]) => [label, text, copyButton(text)])));
  });
  source.el.addEventListener('input', render);
  unit.el.addEventListener('change', render);
  root.append(row(source, unit), error, result);
  render();
});

tool('text-to-binary', 'converter', '0️⃣', (root) => {
  twoWay(root, {
    labelA: '文本',
    labelB: '二进制',
    encode: textToBinary,
    decode: binaryToText,
    sampleA: 'Hi',
  });
});

tool('text-to-nato-alphabet', 'converter', '🪖', (root) => {
  converter(root, { from: '文本', to: 'NATO 字母表', convert: toNato, sample: 'SOS 123' });
});

tool('text-to-unicode', 'converter', '🔣', (root) => {
  const source = textarea({ label: '文本', rows: 5, value: 'Hello 🌍' });
  const format = select({ label: '格式', options: [['escape', '\\uXXXX 转义'], ['codepoint', 'U+XXXX 码点']], value: 'escape' });
  const out = output({ label: 'Unicode', rows: 5 });
  const error = h('div');
  const render = () => attempt(error, () => out.setValue(textToUnicode(source.el.value, format.el.value)));
  source.el.addEventListener('input', render);
  format.el.addEventListener('change', render);
  const decode = input({ label: '反向：Unicode → 文本', mono: true, placeholder: '\\u0041\\u00e9' });
  const decoded = output({ label: '文本', rows: 3 });
  decode.el.addEventListener('input', () => attempt(error, () => decoded.setValue(unicodeToText(decode.el.value))));
  root.append(source, format, error, out, decode, decoded);
  render();
});

tool('html-entities', 'converter', '🏷️', (root) => {
  twoWay(root, {
    labelA: '原始文本',
    labelB: 'HTML 实体',
    encode: escapeHtml,
    decode: unescapeHtml,
    sampleA: '<a href="https://example.com">Tom & Jerry</a>',
  });
});

tool('slugify-string', 'converter', '🔗', (root) => {
  const source = textarea({ label: t('input'), rows: 4, value: 'Hello, World! 你好' });
  const separator = input({ label: '分隔符', value: '-', mono: true, width: '80px' });
  const lower = checkbox('转为小写', true);
  const out = output({ label: t('result'), rows: 4 });
  const render = () => out.setValue(slugify(source.el.value, { separator: separator.el.value, lowerCase: lower.el.checked }));
  source.el.addEventListener('input', render);
  separator.el.addEventListener('input', render);
  lower.el.addEventListener('change', render);
  root.append(source, row(separator, lower), out);
  render();
});

tool('string-obfuscator', 'converter', '🙈', (root) => {
  const source = textarea({ label: t('input'), rows: 4, value: 'sk-1234567890abcdef' });
  const keepFirst = number({ label: '保留开头字符数', value: 3, min: 0, max: 100, width: '90px' });
  const keepLast = number({ label: '保留结尾字符数', value: 4, min: 0, max: 100, width: '90px' });
  const replacement = input({ label: '替换字符', value: '*', mono: true, width: '80px' });
  const out = output({ label: t('result'), rows: 4 });
  const render = () => out.setValue(obfuscate(source.el.value, {
    keepFirst: Number(keepFirst.el.value) || 0,
    keepLast: Number(keepLast.el.value) || 0,
    replacement: replacement.el.value || '*',
  }));
  for (const control of [source.el, keepFirst.el, keepLast.el, replacement.el]) control.addEventListener('input', render);
  root.append(source, row(keepFirst, keepLast, replacement), out);
  render();
});

tool('list-converter', 'converter', '📋', (root) => {
  const source = textarea({ label: '列表', rows: 6, value: 'banana\napple\ncherry' });
  const separator = select({ label: '分隔方式', options: [['line', '换行'], ['comma', '逗号'], ['space', '空白']], value: 'line' });
  const sort = checkbox('排序', false);
  const reverse = checkbox('反转', false);
  const unique = checkbox('去重', false);
  const lower = checkbox('转小写', false);
  const prefix = input({ label: '前缀', value: '', mono: true });
  const suffix = input({ label: '后缀', value: '', mono: true });
  const truncate = number({ label: '截断长度（0 表示不截断）', value: 0, min: 0, max: 1000, width: '110px' });
  const out = output({ label: t('result'), rows: 6 });
  const render = () => out.setValue(convertList(splitList(source.el.value, { separator: separator.el.value }), {
    sort: sort.el.checked,
    reverse: reverse.el.checked,
    unique: unique.el.checked,
    lowercase: lower.el.checked,
    prefix: prefix.el.value,
    suffix: suffix.el.value,
    truncate: Number(truncate.el.value) || 0,
  }).join('\n'));
  for (const control of [source.el, prefix.el, suffix.el, truncate.el]) control.addEventListener('input', render);
  for (const control of [separator.el, sort.el, reverse.el, unique.el, lower.el]) control.addEventListener('change', render);
  root.append(source, row(separator, sort, reverse, unique, lower), row(prefix, suffix, truncate), out);
  render();
});

tool('url-encoder', 'converter', '🌐', (root) => {
  const mode = select({ label: '编码方式', options: [['component', 'encodeURIComponent'], ['uri', 'encodeURI']], value: 'component' });
  const a = textarea({ label: '原始文本', rows: 6, value: 'https://example.com/a b?q=中文&x=1' });
  const b = textarea({ label: '编码结果', rows: 6 });
  const error = h('div');
  let forward = true;
  const encode = (text) => (mode.el.value === 'uri' ? encodeURI(text) : encodeURIComponent(text));
  const decode = (text) => (mode.el.value === 'uri' ? decodeURI(text) : decodeURIComponent(text));
  const run = () => attempt(error, () => {
    b.el.value = forward ? encode(a.el.value) : decode(b.el.value);
  });
  a.el.addEventListener('input', () => {
    forward = true;
    run();
  });
  b.el.addEventListener('input', () => {
    forward = false;
    run();
  });
  mode.el.addEventListener('change', run);
  root.append(mode, a, row(button(t('swap'), () => {
    const text = a.el.value;
    a.el.value = b.el.value;
    b.el.value = text;
    forward = true;
    run();
  }, { small: true })), error, b);
  run();
});
