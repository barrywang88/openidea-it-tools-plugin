// Development tools: formatters, diffs, cron, permissions, docker and git.

import { tool } from '../core/registry.js';
import { clear, h } from '../core/dom.js';
import {
  alert, attempt, button, card, checkbox, copyButton, grid, input, kv, note, number, output, row, select, stats, table, textarea,
} from '../core/ui.js';
import { getLang, t } from '../core/i18n.js';
import { converter } from '../core/patterns.js';
import { copy } from '../core/clipboard.js';
import { formatSqlText, formatXmlText, minifyJson, prettifyJson, sortJson, SQL_DIALECTS, yamlPrettify } from '../lib/format.js';
import { formatValue, jsonDiff, textDiff } from '../lib/diff.js';
import { CRON_EXAMPLES, describeCron, nextRuns } from '../lib/cron.js';
import { octalToPerms, permsToOctal, permsToSymbolic, symbolicToPerms } from '../lib/chmod.js';
import { dockerRunToCompose } from '../lib/docker.js';
import gitMemoHtml from '../data/git-memo.js';

tool('json-prettify', 'development', '🧾', (root) => {
  const source = textarea({ label: t('input'), placeholder: '{"foo": "bar"}', rows: 10 });
  const indent = number({ label: '缩进空格', value: 2, min: 0, max: 8, width: '90px' });
  const sortKeys = checkbox('按键名排序', false);
  const error = h('div');
  const out = output({ label: t('result'), rows: 10 });
  const run = () => attempt(error, () => {
    const size = Number(indent.el.value) || 0;
    out.setValue(sortKeys.el.checked ? sortJson(source.el.value, size) : prettifyJson(source.el.value, size));
  });
  source.el.addEventListener('input', run);
  indent.el.addEventListener('input', run);
  sortKeys.el.addEventListener('change', run);
  root.append(
    source,
    row(indent, sortKeys, button('示例', () => {
      source.el.value = '{"foo":"bar","hello":"world","list":[1,2,3]}';
      run();
    }, { small: true })),
    error,
    out,
  );
  source.el.value = '{"foo":"bar","hello":"world"}';
  run();
});

tool('json-minify', 'development', '📦', (root) => {
  converter(root, {
    from: t('input'),
    to: t('result'),
    placeholder: '{\n  "foo": "bar"\n}',
    convert: minifyJson,
    sample: '{\n  "foo": "bar",\n  "list": [1, 2, 3]\n}',
  });
});

tool('json-diff', 'development', '🔍', (root) => {
  const left = textarea({ label: '左侧 JSON', rows: 9 });
  const right = textarea({ label: '右侧 JSON', rows: 9 });
  const error = h('div');
  const result = h('div', { class: 'col' });
  const labels = { added: '新增', removed: '删除', changed: '修改' };
  const run = () => attempt(error, () => {
    const changes = jsonDiff(JSON.parse(left.el.value), JSON.parse(right.el.value));
    clear(result);
    if (!changes.length) {
      result.append(alert('ok', '两份 JSON 完全相同'));
      return;
    }
    const counts = { added: 0, removed: 0, changed: 0 };
    for (const change of changes) counts[change.type]++;
    result.append(
      stats([['新增', counts.added], ['删除', counts.removed], ['修改', counts.changed]]),
      table(
        [{ title: '类型' }, { title: '路径' }, { title: '旧值' }, { title: '新值' }],
        changes.map((change) => [
          labels[change.type],
          change.path,
          change.type === 'added' ? '' : formatValue(change.old),
          change.type === 'removed' ? '' : formatValue(change.new),
        ]),
      ),
    );
  });
  left.el.addEventListener('input', run);
  right.el.addEventListener('input', run);
  root.append(
    grid(2, left, right),
    row(button('示例', () => {
      left.el.value = '{"name":"demo","tags":["a","b"],"version":1}';
      right.el.value = '{"name":"demo","tags":["a","c"],"version":2,"extra":true}';
      run();
    }, { small: true })),
    error,
    result,
  );
  left.el.value = '{"name":"demo","tags":["a","b"],"version":1}';
  right.el.value = '{"name":"demo","tags":["a","c"],"version":2,"extra":true}';
  run();
});

tool('xml-formatter', 'development', '📰', (root) => {
  const source = textarea({ label: t('input'), rows: 10, placeholder: '<root><item id="1"/></root>' });
  const indent = select({ label: '缩进', options: [['  ', '2 个空格'], ['    ', '4 个空格'], ['\t', 'Tab']], value: '  ' });
  const collapse = checkbox('折叠内容', false);
  const error = h('div');
  const out = output({ label: t('result'), rows: 10 });
  const run = () => attempt(error, () => out.setValue(formatXmlText(source.el.value, {
    indentation: indent.el.value,
    collapseContent: collapse.el.checked,
  })));
  source.el.addEventListener('input', run);
  indent.el.addEventListener('change', run);
  collapse.el.addEventListener('change', run);
  root.append(
    source,
    row(indent, collapse, button('示例', () => {
      source.el.value = '<root><item id="1"><name>demo</name></item><item id="2"/></root>';
      run();
    }, { small: true })),
    error,
    out,
  );
  source.el.value = '<root><item id="1"><name>demo</name></item></root>';
  run();
});

tool('yaml-prettify', 'development', '📄', (root) => {
  converter(root, {
    from: 'YAML',
    to: t('result'),
    placeholder: 'key: value',
    convert: yamlPrettify,
    sample: 'name: demo\nlist: [1,2,3]\nnested:\n  a: 1\n',
    note: '重新序列化会丢弃注释和原有的引号风格。',
  });
});

tool('sql-prettify', 'development', '🗄️', (root) => {
  const source = textarea({ label: 'SQL', rows: 10, placeholder: 'select * from t where id = 1' });
  const dialect = select({
    label: '方言',
    options: SQL_DIALECTS.map((name) => [name, name]),
    value: 'sql',
  });
  const keywordCase = select({ label: '关键字', options: [['upper', '大写'], ['lower', '小写'], ['preserve', '保持原样']], value: 'upper' });
  const tabWidth = number({ label: '缩进', value: 2, min: 1, max: 8, width: '80px' });
  const error = h('div');
  const out = output({ label: t('result'), rows: 10 });
  const run = () => attempt(error, () => out.setValue(formatSqlText(source.el.value, {
    language: dialect.el.value,
    keywordCase: keywordCase.el.value,
    tabWidth: Number(tabWidth.el.value) || 2,
  })));
  for (const control of [source.el, dialect.el, keywordCase.el, tabWidth.el]) {
    control.addEventListener(control.tagName === 'SELECT' ? 'change' : 'input', run);
  }
  root.append(
    source,
    row(dialect, keywordCase, tabWidth, button('示例', () => {
      source.el.value = 'select u.id, u.name, count(o.id) as total from users u left join orders o on o.user_id = u.id where u.active = true group by u.id, u.name order by total desc limit 10';
      run();
    }, { small: true })),
    error,
    out,
  );
  source.el.value = 'select id, name from users where active = true order by id desc';
  run();
});

tool('crontab-generator', 'development', '⏰', (root) => {
  const expression = input({ label: 'Cron 表达式（分 时 日 月 周）', value: '*/5 * * * *', mono: true });
  const error = h('div');
  const description = h('div');
  const runs = h('div');
  const run = () => attempt(error, () => {
    const value = expression.el.value.trim();
    clear(description);
    clear(runs);
    description.append(alert('info', describeCron(value, getLang() === 'zh' ? 'zh_CN' : 'en')));
    runs.append(table(
      [{ title: '#', num: true }, { title: '下次执行' }],
      nextRuns(value, 5).map((date, index) => [index + 1, date.toLocaleString()]),
    ));
  });
  expression.el.addEventListener('input', run);
  const examples = table(
    [{ title: '表达式' }, { title: '含义' }, { title: '' }],
    CRON_EXAMPLES.map(([expr, meaning]) => [
      h('code', null, expr),
      meaning,
      button('填入', () => {
        expression.el.value = expr;
        run();
      }, { small: true }),
    ]),
  );
  root.append(expression, error, description, runs, card('常用表达式', examples));
  run();
});

tool('chmod-calculator', 'development', '🔐', (root) => {
  const state = octalToPerms('755');
  const boxes = [];
  const result = h('div', { class: 'col' });
  const parseInput = input({ label: '反向解析（755、rwxr-xr-x 或 u=rwx,g=rx,o=）', placeholder: '755', mono: true });
  const error = h('div');

  const makeGroup = (key, label, specialLabel, specialKey) => {
    const group = card(label);
    const line = h('div', { class: 'row tight' });
    ['读取 r', '写入 w', '执行 x'].forEach((text, index) => {
      const box = checkbox(text, state[key][index] === 1, (checked) => {
        state[key][index] = checked ? 1 : 0;
        render();
      });
      boxes.push({ box, key, index });
      line.append(box);
    });
    group.append(line);
    if (specialKey) {
      const special = checkbox(specialLabel, state[specialKey], (checked) => {
        state[specialKey] = checked;
        render();
      });
      boxes.push({ box: special, key: specialKey, special: true });
      line.append(special);
    }
    return group;
  };

  const render = () => {
    for (const item of boxes) {
      item.box.el.checked = item.special ? state[item.key] : state[item.key][item.index] === 1;
    }
    const octal = permsToOctal(state);
    const symbolic = permsToSymbolic(state);
    clear(result);
    result.append(
      kv([['八进制', octal, true], ['符号', symbolic, true], ['命令', `chmod ${octal} file`, true]]),
      row(copyButton(octal, '复制八进制'), copyButton(symbolic, '复制符号'), copyButton(`chmod ${octal} file`, '复制命令')),
    );
  };

  parseInput.el.addEventListener('input', () => attempt(error, () => {
    const parsed = symbolicToPerms(parseInput.el.value);
    Object.assign(state, parsed);
    render();
  }));

  root.append(
    grid(2,
      makeGroup('u', '所有者 (user)', 'SUID', 'suid'),
      makeGroup('g', '所属组 (group)', 'SGID', 'sgid'),
      makeGroup('o', '其他 (other)', 'Sticky', 'sticky')),
    parseInput,
    error,
    result,
  );
  render();
});

tool('docker-run-to-docker-compose-converter', 'development', '🐳', (root) => {
  const source = textarea({ label: 'docker run 命令', rows: 6, placeholder: 'docker run -d -p 8080:80 --name web nginx:latest' });
  const warnings = h('div');
  const error = h('div');
  const out = output({ label: 'docker-compose.yml', rows: 12 });
  const run = () => attempt(error, () => {
    const result = dockerRunToCompose(source.el.value);
    clear(warnings);
    for (const message of result.warnings) warnings.append(alert('warn', message));
    out.setValue(result.compose);
  });
  source.el.addEventListener('input', run);
  root.append(
    source,
    row(button('示例', () => {
      source.el.value = 'docker run -d --name web -p 8080:80 -v /data:/var/lib/data -e TZ=Asia/Shanghai --restart unless-stopped nginx:1.27';
      run();
    }, { small: true })),
    error,
    warnings,
    out,
  );
  source.el.value = 'docker run -d --name web -p 8080:80 -e TZ=Asia/Shanghai nginx:1.27';
  run();
});

tool('git-memo', 'development', '🌿', (root) => {
  root.append(h('div', { class: 'markdown', html: gitMemoHtml }));
});

tool('benchmark-builder', 'development', '⏱️', (root) => {
  const code = textarea({
    label: '要测试的代码（函数体，可 return 结果）',
    rows: 8,
    value: 'let total = 0;\nfor (let i = 0; i < 10000; i++) total += i;\nreturn total;',
  });
  const iterations = number({ label: '执行次数', value: 1000, min: 1, max: 1000000, width: '120px' });
  const result = h('div', { class: 'col' });
  const run = () => {
    clear(result);
    let fn;
    try {
      fn = new Function(code.el.value);
    } catch (error) {
      result.append(alert('error', `无法编译代码：${error.message}`));
      return;
    }
    const count = Math.max(1, Math.min(Number(iterations.el.value) || 1, 1000000));
    const times = [];
    try {
      for (let i = 0; i < count; i++) {
        const start = performance.now();
        fn();
        times.push(performance.now() - start);
      }
    } catch (error) {
      result.append(alert('error', `执行出错：${error.message}（若提示 eval 被禁止，说明 IDE 沙箱不允许动态代码）`));
      return;
    }
    const total = times.reduce((a, b) => a + b, 0);
    const mean = total / count;
    const variance = times.reduce((sum, value) => sum + (value - mean) ** 2, 0) / count;
    const sorted = [...times].sort((a, b) => a - b);
    result.append(stats([
      ['平均 (ms)', mean.toFixed(4)],
      ['最小 (ms)', sorted[0].toFixed(4)],
      ['最大 (ms)', sorted[sorted.length - 1].toFixed(4)],
      ['中位数 (ms)', sorted[Math.floor(count / 2)].toFixed(4)],
      ['方差', variance.toFixed(6)],
      ['总耗时 (ms)', total.toFixed(2)],
    ]));
  };
  root.append(code, row(iterations, button('运行', run, { primary: true })), result);
});

tool('text-diff', 'development', '📑', (root) => {
  const left = textarea({ label: '原始文本', rows: 9 });
  const right = textarea({ label: '修改后文本', rows: 9 });
  const mode = select({ label: '比较方式', options: [['lines', '按行'], ['words', '按词'], ['chars', '按字符']], value: 'lines' });
  const result = h('div', { class: 'col' });
  const run = () => {
    const parts = textDiff(left.el.value, right.el.value, mode.el.value);
    clear(result);
    let added = 0;
    let removed = 0;
    const body = h('div', { class: 'col' });
    for (const part of parts) {
      if (!part.value) continue;
      const lines = part.value.replace(/\n$/, '').split('\n');
      for (const line of lines) {
        if (part.added) {
          added++;
          body.append(h('div', { class: 'diff-line diff-add' }, '+ ' + line));
        } else if (part.removed) {
          removed++;
          body.append(h('div', { class: 'diff-line diff-del' }, '- ' + line));
        } else {
          body.append(h('div', { class: 'diff-line' }, '  ' + line));
        }
      }
    }
    result.append(stats([['新增行', added], ['删除行', removed]]), h('pre', { class: 'code' }, body));
  };
  for (const control of [left.el, right.el]) control.addEventListener('input', run);
  mode.el.addEventListener('change', run);
  root.append(
    grid(2, left, right),
    row(mode, button('示例', () => {
      left.el.value = '第一行\n第二行\n第三行';
      right.el.value = '第一行\n修改后的第二行\n第三行\n新增的一行';
      run();
    }, { small: true })),
    result,
  );
  left.el.value = '第一行\n第二行\n第三行';
  right.el.value = '第一行\n修改后的第二行\n第三行';
  run();
});
