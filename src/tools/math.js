// Math tools: expression evaluation, percentages and ETA.

import { tool } from '../core/registry.js';
import { clear, h } from '../core/dom.js';
import { alert, attempt, button, card, input, kv, note, number, output, row, select, textarea } from '../core/ui.js';
import { t } from '../core/i18n.js';
import { evaluate, format } from 'mathjs/number';

tool('math-evaluator', 'math', '🧮', (root) => {
  const source = textarea({ label: '表达式（每行一个）', rows: 6, value: 'sqrt(16) + 2^3\n(1 + 2) * 3\nsin(pi / 2)' });
  const error = h('div');
  const out = output({ label: t('result'), rows: 6 });
  const render = () => attempt(error, () => {
    const lines = source.el.value.split('\n').filter((line) => line.trim());
    out.setValue(lines.map((line) => {
      try {
        return `${line} = ${format(evaluate(line), { precision: 12 })}`;
      } catch (err) {
        return `${line} = 错误：${err.message}`;
      }
    }).join('\n'));
  });
  source.el.addEventListener('input', render);
  root.append(
    source,
    error,
    out,
    card('常用函数', h('div', { class: 'note' },
      '算术：+ - * / ^ %；函数：sqrt, abs, round, floor, ceil, min, max, pow, mod；'
      + '三角：sin, cos, tan, asin, acos, atan；指数对数：exp, log, log10, log2；'
      + '统计：sum, mean, median, std；常数：pi, e；矩阵：det, inv, transpose。'),
      h('div', { class: 'note' }, '示例：mean([1, 2, 3])、det([[1, 2], [3, 4]])、5 inch to cm')),
  );
  render();
});

tool('percentage-calculator', 'math', '％', (root) => {
  const a = input({ label: '数值 A', value: '20', mono: true });
  const b = input({ label: '数值 B', value: '200', mono: true });
  const results = h('div', { class: 'col' });
  const render = () => {
    const x = Number(a.el.value);
    const y = Number(b.el.value);
    clear(results);
    if (Number.isNaN(x) || Number.isNaN(y)) {
      results.append(alert('error', '请输入数字'));
      return;
    }
    const rows = [];
    rows.push([`${x}% × ${y}`, (x / 100) * y]);
    rows.push([`${x} 是 ${y} 的`, y === 0 ? '无法计算（除数为 0）' : `${((x / y) * 100).toFixed(4)}%`]);
    rows.push([`${y} 是 ${x} 的`, x === 0 ? '无法计算（除数为 0）' : `${((y / x) * 100).toFixed(4)}%`]);
    rows.push([`${x} 相比 ${y} 的变化`, y === 0 ? '无法计算（除数为 0）' : `${(((x - y) / y) * 100).toFixed(4)}%`]);
    rows.push([`${x} 增加 ${y}%`, x * (1 + y / 100)]);
    rows.push([`${x} 减少 ${y}%`, x * (1 - y / 100)]);
    results.append(kv(rows.map(([label, value]) => [label, typeof value === 'number' ? format(value, { precision: 10 }) : value, typeof value === 'number'])));
  };
  a.el.addEventListener('input', render);
  b.el.addEventListener('input', render);
  root.append(row(a, b), results);
  render();
});

tool('eta-calculator', 'math', '⏳', (root) => {
  const total = number({ label: '总量（件）', value: 100, min: 1, width: '110px' });
  const done = number({ label: '已完成（件）', value: 25, min: 0, width: '110px' });
  const elapsed = input({ label: '已用时间（分钟）', value: '30', mono: true });
  const result = h('div', { class: 'col' });
  const render = () => {
    clear(result);
    const totalValue = Number(total.el.value);
    const doneValue = Number(done.el.value);
    const minutes = Number(elapsed.el.value);
    if (!(totalValue > 0) || doneValue < 0 || Number.isNaN(minutes) || minutes < 0) {
      result.append(alert('error', '请输入有效的数字'));
      return;
    }
    if (doneValue === 0) {
      result.append(alert('info', '尚未完成任何一项，无法估算'));
      return;
    }
    const perItem = minutes / doneValue;
    const remaining = Math.max(0, totalValue - doneValue);
    const remainingMinutes = perItem * remaining;
    const eta = new Date(Date.now() + remainingMinutes * 60000);
    result.append(kv([
      ['单件平均耗时', `${perItem.toFixed(3)} 分钟`],
      ['剩余数量', String(remaining)],
      ['预计剩余时间', formatDuration(remainingMinutes)],
      ['预计完成时间', eta.toLocaleString()],
      ['完成进度', `${((doneValue / totalValue) * 100).toFixed(2)}%`],
    ]));
  };
  for (const control of [total.el, done.el, elapsed.el]) control.addEventListener('input', render);
  root.append(row(total, done, elapsed), result);
  render();
});

function formatDuration(minutes) {
  const seconds = Math.round(minutes * 60);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const parts = [];
  if (days) parts.push(`${days} 天`);
  if (hours) parts.push(`${hours} 小时`);
  if (mins) parts.push(`${mins} 分钟`);
  if (secs && !days) parts.push(`${secs} 秒`);
  return parts.join(' ') || '0 秒';
}
