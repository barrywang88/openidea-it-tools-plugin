// QR code generation (byte mode) with SVG and canvas renderers.

import qrcode from 'qrcode-generator';

export const ECC_LEVELS = ['L', 'M', 'Q', 'H'];

export function createQr(text, { ecc = 'M', typeNumber = 0 } = {}) {
  const qr = qrcode(typeNumber, ecc);
  qr.addData(String(text));
  qr.make();
  return qr;
}

export function qrSvg(qr, { margin = 4, color = '#000000', background = '#ffffff', size } = {}) {
  const count = qr.getModuleCount();
  const total = count + margin * 2;
  let path = '';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) path += `M${col + margin},${row + margin}h1v1h-1z`;
    }
  }
  const dimensions = size ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}"${dimensions} shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${background}"/><path d="${path}" fill="${color}"/></svg>`;
}

export function drawQr(qr, canvas, { margin = 4, size = 256, color = '#000000', background = '#ffffff' } = {}) {
  const count = qr.getModuleCount();
  const total = count + margin * 2;
  const scale = Math.max(1, Math.floor(size / total));
  const pixels = total * scale;
  canvas.width = pixels;
  canvas.height = pixels;
  canvas.style.width = pixels + 'px';
  canvas.style.height = pixels + 'px';
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, pixels, pixels);
  ctx.fillStyle = color;
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) ctx.fillRect((col + margin) * scale, (row + margin) * scale, scale, scale);
    }
  }
  return canvas;
}

export function wifiPayload({ ssid, password = '', encryption = 'WPA', hidden = false }) {
  const escape = (value) => String(value).replace(/([\\;,:"])/g, '\\$1');
  const parts = [`WIFI:T:${encryption};`, `S:${escape(ssid)};`];
  if (password) parts.push(`P:${escape(password)};`);
  if (hidden) parts.push('H:true;');
  parts.push(';');
  return parts.join('');
}
