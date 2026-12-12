// Colour parsing and conversion (hex / rgb / hsl / hwb / cmyk).

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const round = (value, digits = 0) => Number(value.toFixed(digits));

export function parseColor(input) {
  const value = String(input).trim();
  let match;
  if ((match = value.match(/^#?([0-9a-fA-F]{3,8})$/))) {
    let hex = match[1];
    if (hex.length === 3 || hex.length === 4) hex = [...hex].map((c) => c + c).join('');
    if (hex.length !== 6 && hex.length !== 8) throw new Error('不是合法的颜色值');
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: hex.length === 8 ? round(parseInt(hex.slice(6, 8), 16) / 255, 3) : 1,
    };
  }
  if ((match = value.match(/^rgba?\(([^)]+)\)$/i))) {
    const parts = match[1].split(/[,/\s]+/).filter(Boolean);
    if (parts.length < 3) throw new Error('不是合法的颜色值');
    const channel = (part) => (part.endsWith('%') ? Math.round((parseFloat(part) / 100) * 255) : parseInt(part, 10));
    const [r, g, b] = parts.slice(0, 3).map(channel);
    const a = parts[3] === undefined ? 1 : parseFloat(parts[3]);
    if ([r, g, b, a].some((n) => Number.isNaN(n))) throw new Error('不是合法的颜色值');
    return { r: clamp(r, 0, 255), g: clamp(g, 0, 255), b: clamp(b, 0, 255), a: clamp(a, 0, 1) };
  }
  if ((match = value.match(/^hsla?\(([^)]+)\)$/i))) {
    const parts = match[1].split(/[,/\s]+/).filter(Boolean);
    if (parts.length < 3) throw new Error('不是合法的颜色值');
    const h = parseFloat(parts[0]);
    const s = parseFloat(parts[1]);
    const l = parseFloat(parts[2]);
    const a = parts[3] === undefined ? 1 : parseFloat(parts[3]);
    if ([h, s, l, a].some((n) => Number.isNaN(n))) throw new Error('不是合法的颜色值');
    return { ...hslToRgb({ h, s, l }), a: clamp(a, 0, 1) };
  }
  throw new Error('不是合法的颜色值，支持 #hex、rgb() 和 hsl()');
}

export function toHexString({ r, g, b, a = 1 }) {
  const hex = [r, g, b].map((c) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0')).join('');
  return '#' + (a < 1 ? hex + clamp(Math.round(a * 255), 0, 255).toString(16).padStart(2, '0') : hex);
}

export function toRgbString({ r, g, b, a = 1 }) {
  const base = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
  return a < 1 ? `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${round(a, 3)})` : base;
}

export function rgbToHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h: round(h, 1), s: round(s * 100, 1), l: round(l * 100, 1) };
}

export function hslToRgb({ h, s, l }) {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s / 100, 0, 1);
  const light = clamp(l / 100, 0, 1);
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let [r, g, b] = [0, 0, 0];
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
}

export function toHslString(color) {
  const { h, s, l } = rgbToHsl(color);
  const base = `hsl(${h}, ${s}%, ${l}%)`;
  return color.a !== undefined && color.a < 1 ? `hsla(${h}, ${s}%, ${l}%, ${round(color.a, 3)})` : base;
}

export function rgbToHwb({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let hue = 0;
  const delta = max - min;
  if (delta !== 0) {
    if (max === rn) hue = ((gn - bn) / delta) % 6;
    else if (max === gn) hue = (bn - rn) / delta + 2;
    else hue = (rn - gn) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  return { h: round(hue, 1), w: round(min * 100, 1), b: round((1 - max) * 100, 1) };
}

export function toHwbString(color) {
  const { h, w, b } = rgbToHwb(color);
  return `hwb(${h}, ${w}%, ${b}%)`;
}

export function rgbToCmyk({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: round(((1 - rn - k) / (1 - k)) * 100, 1),
    m: round(((1 - gn - k) / (1 - k)) * 100, 1),
    y: round(((1 - bn - k) / (1 - k)) * 100, 1),
    k: round(k * 100, 1),
  };
}

export function toCmykString(color) {
  const { c, m, y, k } = rgbToCmyk(color);
  return `cmyk(${c}%, ${m}%, ${y}%, ${k}%)`;
}

export function relativeLuminance({ r, g, b }) {
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [light, dark] = la > lb ? [la, lb] : [lb, la];
  return round((light + 0.05) / (dark + 0.05), 2);
}

export function colorName({ r, g, b }) {
  const { h, s, l } = rgbToHsl({ r, g, b });
  if (l < 6) return '黑色';
  if (l > 94) return '白色';
  if (s < 8) return '灰色';
  const names = ['红', '橙', '黄', '黄绿', '绿', '青绿', '青', '蓝', '蓝紫', '紫', '品红', '红'];
  return names[Math.floor(((h + 15) % 360) / 30)] + '色';
}
