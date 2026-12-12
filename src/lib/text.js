// Text helpers: case conversion, slugs, statistics, encodings and generators.

import { bytesToUtf8, randomBytes, randomInt, utf8ToBytes } from './bytes.js';

const LETTERS_LOWER = 'abcdefghijklmnopqrstuvwxyz';
const LETTERS_UPPER = LETTERS_LOWER.toUpperCase();
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()_+-=[]{};:,.<>?';

export function splitWords(text) {
  return String(text)
    .replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

const lower = (word) => word.toLowerCase();
const upper = (word) => word.toUpperCase();
const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();

export function caseVariants(text) {
  const words = splitWords(text);
  return {
    lowerCase: String(text).toLowerCase(),
    upperCase: String(text).toUpperCase(),
    camelCase: words.map((word, i) => (i === 0 ? lower(word) : capital(word))).join(''),
    pascalCase: words.map(capital).join(''),
    snakeCase: words.map(lower).join('_'),
    constantCase: words.map(upper).join('_'),
    kebabCase: words.map(lower).join('-'),
    paramCase: words.map(lower).join('-'),
    dotCase: words.map(lower).join('.'),
    pathCase: words.map(lower).join('/'),
    headerCase: words.map(capital).join('-'),
    capitalCase: words.map(capital).join(' '),
    sentenceCase: words.length ? [capital(words[0]), ...words.slice(1).map(lower)].join(' ') : '',
    noCase: words.map(lower).join(' '),
  };
}

export function slugify(text, { separator = '-', lowerCase = true } = {}) {
  let out = String(text)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, separator);
  if (separator) {
    const escaped = separator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`^${escaped}+|${escaped}+$`, 'g'), '');
  }
  return lowerCase ? out.toLowerCase() : out;
}

export function obfuscate(text, { keepFirst = 0, keepLast = 0, replacement = '*' } = {}) {
  const chars = [...String(text)];
  const first = Math.max(0, Math.min(keepFirst, chars.length));
  const last = Math.max(0, Math.min(keepLast, chars.length - first));
  return chars
    .map((char, i) => (i < first || i >= chars.length - last ? char : replacement))
    .join('');
}

export function textStatistics(text) {
  const value = String(text);
  const chars = [...value];
  return {
    characters: chars.length,
    charactersWithoutSpaces: chars.filter((c) => !/\s/.test(c)).length,
    words: value.trim() ? value.trim().split(/\s+/).length : 0,
    lines: value === '' ? 0 : value.split('\n').length,
    sentences: value.trim() ? (value.match(/[^.!?。！？]+[.!?。！？]+/g) || [value]).length : 0,
    bytes: utf8ToBytes(value).length,
  };
}

export function numeronym(word) {
  const chars = [...String(word).trim()];
  if (chars.length <= 3) return chars.join('');
  return `${chars[0]}${chars.length - 2}${chars[chars.length - 1]}`;
}

const NATO = {
  a: 'Alfa', b: 'Bravo', c: 'Charlie', d: 'Delta', e: 'Echo', f: 'Foxtrot', g: 'Golf', h: 'Hotel',
  i: 'India', j: 'Juliett', k: 'Kilo', l: 'Lima', m: 'Mike', n: 'November', o: 'Oscar', p: 'Papa',
  q: 'Quebec', r: 'Romeo', s: 'Sierra', t: 'Tango', u: 'Uniform', v: 'Victor', w: 'Whiskey',
  x: 'X-ray', y: 'Yankee', z: 'Zulu',
  0: 'Zero', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine',
};

export function toNato(text) {
  return [...String(text)]
    .map((char) => {
      const key = char.toLowerCase();
      if (NATO[key]) return NATO[key];
      if (/\s/.test(char)) return ' ';
      return char;
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function textToBinary(text) {
  return [...utf8ToBytes(String(text))].map((byte) => byte.toString(2).padStart(8, '0')).join(' ');
}

export function binaryToText(binary) {
  const bits = String(binary).replace(/[^01]/g, '');
  if (bits.length % 8 !== 0) throw new Error('二进制位数必须是 8 的倍数');
  const bytes = new Uint8Array(bits.length / 8);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  return bytesToUtf8(bytes);
}

export function textToUnicode(text, format = 'escape') {
  return [...String(text)]
    .map((char) => {
      const code = char.codePointAt(0);
      if (format === 'codepoint') return 'U+' + code.toString(16).toUpperCase().padStart(4, '0');
      if (code > 0xffff) {
        const high = Math.floor((code - 0x10000) / 0x400) + 0xd800;
        const low = ((code - 0x10000) % 0x400) + 0xdc00;
        return '\\u' + high.toString(16).padStart(4, '0') + '\\u' + low.toString(16).padStart(4, '0');
      }
      return '\\u' + code.toString(16).padStart(4, '0');
    })
    .join(format === 'codepoint' ? ' ' : '');
}

export function unicodeToText(input) {
  const value = String(input);
  const replaced = value
    .replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/U\+([0-9a-fA-F]{4,6})/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#x([0-9a-fA-F]{1,6});/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d{1,7});/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
  return replaced;
}

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const HTML_UNESCAPES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&nbsp;': '\u00a0' };

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

export function unescapeHtml(text) {
  return String(text).replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39|#x[0-9a-fA-F]+|#\d+);/g, (entity) => {
    if (HTML_UNESCAPES[entity]) return HTML_UNESCAPES[entity];
    const hex = entity.match(/^&#x([0-9a-fA-F]+);$/);
    if (hex) return String.fromCodePoint(parseInt(hex[1], 16));
    const dec = entity.match(/^&#(\d+);$/);
    if (dec) return String.fromCodePoint(parseInt(dec[1], 10));
    return entity;
  });
}

const LOREM_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do', 'eiusmod',
  'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua', 'enim', 'ad', 'minim',
  'veniam', 'quis', 'nostrud', 'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea',
  'commodo', 'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate', 'velit', 'esse',
  'cillum', 'eu', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint', 'occaecat', 'cupidatat', 'non',
  'proident', 'sunt', 'culpa', 'qui', 'officia', 'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum',
];

function randomWord() {
  return LOREM_WORDS[randomInt(LOREM_WORDS.length)];
}

export function loremIpsum(count, unit = 'paragraphs') {
  const amount = Math.max(0, Math.min(Number(count) || 0, 5000));
  const sentence = () => {
    const words = Array.from({ length: 6 + randomInt(10) }, randomWord);
    return words[0].charAt(0).toUpperCase() + words.slice(1).join(' ') + '.';
  };
  if (unit === 'words') return Array.from({ length: amount }, randomWord).join(' ');
  if (unit === 'sentences') return Array.from({ length: amount }, sentence).join(' ');
  return Array.from({ length: amount }, () => Array.from({ length: 3 + randomInt(4) }, sentence).join(' ')).join('\n\n');
}

export function convertList(items, { sort = false, reverse = false, lowercase = false, prefix = '', suffix = '', truncate = 0, unique = false } = {}) {
  let out = [...items];
  if (unique) out = [...new Set(out)];
  if (sort) out.sort((a, b) => a.localeCompare(b));
  if (reverse) out.reverse();
  if (lowercase) out = out.map((item) => item.toLowerCase());
  if (truncate > 0) out = out.map((item) => [...item].slice(0, truncate).join(''));
  return out.map((item) => `${prefix}${item}${suffix}`);
}

export function splitList(text, { separator = 'line', trim = true, removeEmpty = true } = {}) {
  const parts = separator === 'line' ? String(text).split(/\r?\n/)
    : separator === 'comma' ? String(text).split(',')
    : separator === 'space' ? String(text).split(/\s+/)
    : String(text).split(separator);
  let out = parts.map((item) => (trim ? item.trim() : item));
  if (removeEmpty) out = out.filter((item) => item !== '');
  return out;
}

export function randomToken({ length = 32, uppercase = true, lowercase = true, numbers = true, symbols = false } = {}) {
  let charset = '';
  if (uppercase) charset += LETTERS_UPPER;
  if (lowercase) charset += LETTERS_LOWER;
  if (numbers) charset += DIGITS;
  if (symbols) charset += SYMBOLS;
  if (!charset) throw new Error('至少需要选择一种字符类型');
  const size = Math.max(1, Math.min(Number(length) || 1, 4096));
  return Array.from(randomBytes(size), (byte) => charset[byte % charset.length]).join('');
}

export function randomMacAddress({ prefix = '', separator = ':', uppercase = false } = {}) {
  const cleanPrefix = prefix.replace(/[^0-9a-fA-F]/g, '').slice(0, 12);
  const bytes = [...randomBytes(6)].map((byte) => byte.toString(16).padStart(2, '0'));
  let hex = cleanPrefix + bytes.join('');
  hex = hex.slice(0, 12).padEnd(12, '0');
  const groups = hex.match(/.{2}/g) || [];
  const address = groups.join(separator);
  return uppercase ? address.toUpperCase() : address.toLowerCase();
}

export function randomPort() {
  return 1024 + randomInt(65535 - 1024 + 1);
}

export function safeLinkDecode(url) {
  const value = String(url).trim();
  try {
    const parsed = new URL(value);
    const target = parsed.searchParams.get('url') || parsed.searchParams.get('u');
    if (target) return decodeURIComponent(target);
  } catch {
    // not a URL: fall through to the regex below
  }
  const match = value.match(/[?&](?:url|u)=([^&]+)/i);
  if (!match) throw new Error('链接中未找到 url 参数');
  return decodeURIComponent(match[1]);
}
