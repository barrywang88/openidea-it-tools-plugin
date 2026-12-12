// Text tools: statistics, placeholder text and numeronyms.

import { tool } from '../core/registry.js';
import { h } from '../core/dom.js';
import { button, number, output, row, select, stats, table, textarea } from '../core/ui.js';
import { t } from '../core/i18n.js';
import { loremIpsum, numeronym, textStatistics } from '../lib/text.js';

tool('text-statistics', 'text', '📏', (root) => {
  const source = textarea({ label: t('input'), rows: 8, value: 'The quick brown fox\njumps over the lazy dog.' });
  const result = h('div', { class: 'col' });
  const render = () => {
    const info = textStatistics(source.el.value);
    result.replaceChildren(
      stats([
        ['字符数', info.characters],
        ['不含空白', info.charactersWithoutSpaces],
        ['单词数', info.words],
        ['行数', info.lines],
        ['句子数', info.sentences],
        ['UTF-8 字节', info.bytes],
      ]),
      table(
        [{ title: '指标' }, { title: '值', num: true }],
        [
          ['字符数（含空白）', info.characters],
          ['字符数（不含空白）', info.charactersWithoutSpaces],
          ['单词数', info.words],
          ['行数', info.lines],
          ['句子数', info.sentences],
          ['UTF-8 字节数', info.bytes],
        ],
      ),
    );
  };
  source.el.addEventListener('input', render);
  root.append(source, result);
  render();
});

tool('lorem-ipsum-generator', 'text', '📝', (root) => {
  const count = number({ label: '数量', value: 3, min: 1, max: 5000, width: '110px' });
  const unit = select({
    label: '单位',
    options: [['paragraphs', '段落'], ['sentences', '句子'], ['words', '单词']],
    value: 'paragraphs',
  });
  const out = output({ label: t('result'), rows: 10 });
  const render = () => out.setValue(loremIpsum(Number(count.el.value) || 1, unit.el.value));
  count.el.addEventListener('input', render);
  unit.el.addEventListener('change', render);
  root.append(row(count, unit, button('重新生成', render, { primary: true })), out);
  render();
});

tool('numeronym-generator', 'text', '🔤', (root) => {
  const source = textarea({ label: '单词（每行一个）', rows: 5, value: 'internationalization\naccessibility\nlocalization' });
  const out = output({ label: t('result'), rows: 5 });
  const render = () => out.setValue(source.el.value.split('\n').map((line) => (line.trim() ? `${line.trim()} → ${numeronym(line.trim())}` : '')).join('\n'));
  source.el.addEventListener('input', render);
  root.append(source, out, h('div', { class: 'note' }, '数字缩写保留首尾字母，中间替换为字母数，例如 internationalization → i18n。'));
  render();
});
