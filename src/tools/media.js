// Image and media tools: QR codes, SVG placeholders and ASCII art.

import { tool } from '../core/registry.js';
import { clear, download, h } from '../core/dom.js';
import {
  alert, attempt, button, card, checkbox, copyButton, grid, input, note, number, output, row, select, textarea,
} from '../core/ui.js';
import { t } from '../core/i18n.js';
import { createQr, drawQr, ECC_LEVELS, qrSvg, wifiPayload } from '../lib/qr.js';
import { asciiArt, FONT_NAMES } from '../lib/ascii.js';

const ECC_LABELS = { L: 'L（约 7%）', M: 'M（约 15%）', Q: 'Q（约 25%）', H: 'H（约 30%）' };

function qrPanel() {
  const canvas = h('canvas');
  const error = h('div');
  const box = h('div', { class: 'qr-box' }, canvas);
  return { canvas, error, box };
}

tool('qrcode-generator', 'media', '🔳', (root) => {
  const text = textarea({ label: '内容', rows: 4, value: 'https://example.com' });
  const ecc = select({ label: '纠错级别', options: ECC_LEVELS.map((level) => [level, ECC_LABELS[level]]), value: 'M' });
  const size = number({ label: '尺寸（像素）', value: 256, min: 64, max: 1024, width: '110px' });
  const foreground = input({ label: '前景色', value: '#000000', mono: true });
  const background = input({ label: '背景色', value: '#ffffff', mono: true });
  const { canvas, error, box } = qrPanel();
  let current = null;
  const render = () => attempt(error, () => {
    current = createQr(text.el.value || ' ', { ecc: ecc.el.value });
    drawQr(current, canvas, {
      size: Number(size.el.value) || 256,
      color: foreground.el.value,
      background: background.el.value,
    });
  });
  for (const control of [text.el, size.el, foreground.el, background.el]) control.addEventListener('input', render);
  ecc.el.addEventListener('change', render);
  root.append(
    text,
    row(ecc, size, foreground, background),
    error,
    grid(2, box, h('div', { class: 'col' },
      button('下载 PNG', () => canvas.toBlob((blob) => blob && download('qrcode.png', blob), 'image/png'), { primary: true }),
      button('下载 SVG', () => download('qrcode.svg', qrSvg(current, { color: foreground.el.value, background: background.el.value }), 'image/svg+xml')),
      copyButton(() => text.el.value, '复制内容'),
      note('内容过长时会自动提高二维码版本；纠错级别越高越耐污损。'))),
  );
  render();
});

tool('wifi-qrcode-generator', 'media', '📶', (root) => {
  const ssid = input({ label: '网络名称 (SSID)', value: 'MyWifi' });
  const password = input({ label: '密码', type: 'password', mono: true, value: 'secret123' });
  const show = checkbox('显示密码', false, (checked) => {
    password.el.type = checked ? 'text' : 'password';
  });
  const encryption = select({ label: '加密方式', options: [['WPA', 'WPA/WPA2/WPA3'], ['WEP', 'WEP'], ['nopass', '无密码']], value: 'WPA' });
  const hidden = checkbox('隐藏网络', false);
  const { canvas, error, box } = qrPanel();
  const payload = output({ label: '二维码内容', rows: 3 });
  let current = null;
  const render = () => attempt(error, () => {
    const value = wifiPayload({
      ssid: ssid.el.value,
      password: encryption.el.value === 'nopass' ? '' : password.el.value,
      encryption: encryption.el.value,
      hidden: hidden.el.checked,
    });
    payload.setValue(value);
    current = createQr(value, { ecc: 'M' });
    drawQr(current, canvas, { size: 256 });
  });
  for (const control of [ssid.el, password.el]) control.addEventListener('input', render);
  for (const control of [encryption.el, hidden.el, show.el]) control.addEventListener('change', render);
  root.append(
    row(ssid, password, show),
    row(encryption, hidden),
    error,
    grid(2, box, h('div', { class: 'col' },
      payload,
      button('下载 PNG', () => canvas.toBlob((blob) => blob && download('wifi-qrcode.png', blob), 'image/png'), { primary: true }),
      note('用手机相机扫描即可加入网络。'))),
  );
  render();
});

tool('svg-placeholder-generator', 'media', '🖼️', (root) => {
  const width = number({ label: '宽度', value: 640, min: 1, max: 10000, width: '110px' });
  const height = number({ label: '高度', value: 360, min: 1, max: 10000, width: '110px' });
  const background = input({ label: '背景色', value: '#cccccc', mono: true });
  const foreground = input({ label: '文字颜色', value: '#333333', mono: true });
  const text = input({ label: '文字（留空则显示尺寸）', value: '' });
  const preview = h('img', { alt: 'SVG 预览', style: { maxWidth: '100%', border: '1px solid var(--openidea-border)', borderRadius: '4px' } });
  const out = output({ label: 'SVG 代码', rows: 8 });
  const error = h('div');
  let svg = '';
  const render = () => attempt(error, () => {
    const w = Math.max(1, Number(width.el.value) || 1);
    const hgt = Math.max(1, Number(height.el.value) || 1);
    const label = text.el.value || `${w}×${hgt}`;
    const fontSize = Math.max(8, Math.min(Math.floor(Math.min(w, hgt) / 5), Math.floor((w * 1.6) / Math.max(1, label.length))));
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hgt}" viewBox="0 0 ${w} ${hgt}">`
      + `<rect width="100%" height="100%" fill="${background.el.value}"/>`
      + `<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="${fontSize}" fill="${foreground.el.value}">${escapeXml(label)}</text>`
      + '</svg>';
    preview.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    out.setValue(svg);
  });
  for (const control of [width.el, height.el, background.el, foreground.el, text.el]) control.addEventListener('input', render);
  root.append(
    row(width, height, background, foreground, text),
    error,
    preview,
    out,
    row(button('下载 SVG', () => download('placeholder.svg', svg, 'image/svg+xml'), { primary: true }), copyButton(() => svg, '复制 SVG')),
  );
  render();
});

function escapeXml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

tool('ascii-text-drawer', 'media', '🅰️', (root) => {
  const text = input({ label: '文本', value: 'Hello', mono: true });
  const font = select({ label: '字体', options: FONT_NAMES.map((name) => [name, name]), value: 'Standard' });
  const width = number({ label: '最大宽度', value: 80, min: 20, max: 400, width: '110px' });
  const layout = select({
    label: '字符布局',
    options: [['default', '默认'], ['full', 'full'], ['fitted', 'fitted'], ['controlled smushing', 'controlled smushing'], ['universal smushing', 'universal smushing']],
    value: 'default',
  });
  const error = h('div');
  const out = output({ label: t('result'), rows: 14 });
  const render = () => attempt(error, () => out.setValue(asciiArt(text.el.value || ' ', font.el.value, {
    width: Number(width.el.value) || 80,
    horizontalLayout: layout.el.value,
  })));
  text.el.addEventListener('input', render);
  for (const control of [font.el, width.el, layout.el]) {
    control.addEventListener(control.tagName === 'SELECT' ? 'change' : 'input', render);
  }
  root.append(row(text, font, width, layout), error, out, note(`内置 ${FONT_NAMES.length} 种 figlet 字体，全部离线可用。`));
  render();
});
