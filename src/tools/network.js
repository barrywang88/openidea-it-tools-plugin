// Network tools: IP maths, MAC addresses, ports, IBAN and phone numbers.

import { tool } from '../core/registry.js';
import { clear, h } from '../core/dom.js';
import {
  alert, attempt, button, card, checkbox, copyButton, input, kv, note, number, output, row, select, table, textarea,
} from '../core/ui.js';
import { t } from '../core/i18n.js';
import { expandCidr, expandRange, generateUla, ipv4Info, subnetInfo } from '../lib/ip.js';
import { randomMacAddress, randomPort } from '../lib/text.js';
import { electronicFormatIBAN, extractIBAN, friendlyFormatIBAN, isValidBIC, isValidIBAN } from 'ibantools';
import { parsePhoneNumber } from 'libphonenumber-js/max';

const regionNames = new Intl.DisplayNames(['zh-CN'], { type: 'region' });

tool('ipv4-address-converter', 'network', '📡', (root) => {
  const source = input({ label: 'IPv4 地址', value: '192.168.1.10', mono: true });
  const error = h('div');
  const result = h('div');
  const render = () => attempt(error, () => {
    const info = ipv4Info(source.el.value);
    const rows = [
      ['十进制整数', String(info.decimal)],
      ['十六进制', info.hexadecimal],
      ['二进制', info.binary],
      ['IPv6 映射地址', info.ipv6],
      ['IPv6 展开形式', info.ipv6Expanded],
    ];
    clear(result);
    result.append(table([{ title: '形式' }, { title: '值' }, { title: '' }], rows.map(([label, value]) => [label, h('span', { class: 'mono' }, value), copyButton(value)])));
  });
  source.el.addEventListener('input', render);
  root.append(source, error, result);
  render();
});

tool('ipv4-subnet-calculator', 'network', '🧮', (root) => {
  const address = input({ label: 'IPv4 地址', value: '192.168.1.130', mono: true });
  const mask = input({ label: '掩码（255.255.255.0 或 /24）', value: '/24', mono: true });
  const error = h('div');
  const result = h('div');
  const render = () => attempt(error, () => {
    const info = subnetInfo(address.el.value, mask.el.value);
    const rows = [
      ['网络地址', info.network],
      ['广播地址', info.broadcast],
      ['子网掩码', info.netmask],
      ['反掩码', info.wildcard],
      ['CIDR', info.cidr],
      ['第一个可用主机', info.firstHost],
      ['最后一个可用主机', info.lastHost],
      ['可用主机数', String(info.hosts)],
      ['地址总数', String(info.size)],
      ['掩码二进制', info.maskBinary],
      ['网络二进制', info.networkBinary],
      ['私有地址', info.isPrivate ? '是' : '否'],
    ];
    clear(result);
    result.append(table([{ title: '项' }, { title: '值' }, { title: '' }], rows.map(([label, value]) => [label, h('span', { class: 'mono' }, value), copyButton(value)])));
  });
  address.el.addEventListener('input', render);
  mask.el.addEventListener('input', render);
  root.append(row(address, mask), error, result);
  render();
});

tool('ipv4-range-expander', 'network', '↔️', (root) => {
  const mode = select({ label: '输入方式', options: [['range', '起始 / 结束地址'], ['cidr', 'CIDR']], value: 'range' });
  const start = input({ label: '起始地址', value: '192.168.1.1', mono: true });
  const end = input({ label: '结束地址', value: '192.168.1.10', mono: true });
  const cidr = input({ label: 'CIDR', value: '192.168.1.0/29', mono: true });
  const limit = number({ label: '最大数量', value: 1024, min: 1, max: 65536, width: '110px' });
  const rangeRow = row(start, end);
  const cidrRow = row(cidr);
  const error = h('div');
  const out = output({ label: '地址列表', rows: 12 });
  const render = () => attempt(error, () => {
    const max = Number(limit.el.value) || 1024;
    const list = mode.el.value === 'cidr'
      ? expandCidr(cidr.el.value, max)
      : expandRange(start.el.value, end.el.value, max);
    out.setValue(list.join('\n'));
  });
  const sync = () => {
    rangeRow.style.display = mode.el.value === 'range' ? '' : 'none';
    cidrRow.style.display = mode.el.value === 'cidr' ? '' : 'none';
    render();
  };
  mode.el.addEventListener('change', sync);
  for (const control of [start.el, end.el, cidr.el, limit.el]) control.addEventListener('input', render);
  root.append(mode, rangeRow, cidrRow, limit, error, out);
  sync();
});

tool('ipv6-ula-generator', 'network', '🆔', (root) => {
  const globalId = input({ label: '全局 ID（10 位十六进制，留空则随机）', mono: true, placeholder: '0123456789' });
  const subnetId = input({ label: '子网 ID（4 位十六进制）', value: '0001', mono: true });
  const result = h('div', { class: 'col' });
  const render = () => {
    const ula = generateUla({ globalId: globalId.el.value, subnetId: subnetId.el.value });
    clear(result);
    result.append(
      kv([
        ['/48 前缀', ula.prefix, true],
        ['/64 子网', ula.network, true],
        ['首个地址', ula.firstAddress, true],
        ['全局 ID', ula.globalId, true],
      ]),
      row(copyButton(ula.prefix, '复制前缀'), copyButton(ula.network, '复制子网'), button('随机重新生成', render, { small: true })),
      note('符合 RFC 4193 的唯一本地地址（fd00::/8）。'),
    );
  };
  globalId.el.addEventListener('input', render);
  subnetId.el.addEventListener('input', render);
  root.append(row(globalId, subnetId), result);
  render();
});

tool('mac-address-generator', 'network', '💳', (root) => {
  const prefix = input({ label: '前缀（可选）', placeholder: '00:1a:2b', mono: true });
  const separator = select({ label: '分隔符', options: [[':', ':'], ['-', '-'], ['.', '.']], value: ':' });
  const upper = checkbox('大写', false);
  const count = number({ label: '数量', value: 5, min: 1, max: 500, width: '100px' });
  const out = output({ label: 'MAC 地址', rows: 8 });
  const render = () => {
    const total = Math.max(1, Math.min(Number(count.el.value) || 1, 500));
    out.setValue(Array.from({ length: total }, () => randomMacAddress({
      prefix: prefix.el.value,
      separator: separator.el.value,
      uppercase: upper.el.checked,
    })).join('\n'));
  };
  for (const control of [prefix.el, count.el]) control.addEventListener('input', render);
  for (const control of [separator.el, upper.el]) control.addEventListener('change', render);
  root.append(row(prefix, separator, upper, count, button('生成', render, { primary: true })), out);
  render();
});

tool('random-port-generator', 'network', '🚪', (root) => {
  const count = number({ label: '数量', value: 5, min: 1, max: 100, width: '100px' });
  const out = output({ label: '端口（1024-65535）', rows: 6 });
  const render = () => out.setValue(Array.from({ length: Math.max(1, Math.min(Number(count.el.value) || 1, 100)) }, () => randomPort()).join('\n'));
  count.el.addEventListener('input', render);
  root.append(row(count, button('重新生成', render, { primary: true })), out);
  render();
});

tool('iban-validator-and-parser', 'network', '🏦', (root) => {
  const source = input({ label: 'IBAN', value: 'DE89370400440532013000', mono: true });
  const bic = input({ label: 'BIC（可选）', mono: true, placeholder: 'COBADEFFXXX' });
  const result = h('div', { class: 'col' });
  const render = () => {
    clear(result);
    const raw = source.el.value.replace(/\s+/g, '').toUpperCase();
    if (!raw) return;
    const valid = isValidIBAN(raw);
    const rows = [['是否有效', valid ? '是' : '否']];
    if (valid) {
      const country = raw.slice(0, 2);
      rows.push(['国家', `${country}（${safeRegion(country)}）`]);
      rows.push(['校验位', raw.slice(2, 4)]);
      rows.push(['BBAN', raw.slice(4)]);
      rows.push(['电子格式', electronicFormatIBAN(raw)]);
      rows.push(['友好格式', friendlyFormatIBAN(raw)]);
    } else {
      const extracted = extractIBAN(raw);
      if (extracted) rows.push(['提取到的 IBAN', extracted]);
      rows.push(['提示', '请检查国家代码、长度与校验位']);
    }
    if (bic.el.value.trim()) {
      const value = bic.el.value.trim().toUpperCase();
      rows.push(['BIC 是否有效', isValidBIC(value) ? '是' : '否']);
    }
    result.append(alert(valid ? 'ok' : 'error', valid ? 'IBAN 有效' : 'IBAN 无效'), kv(rows));
  };
  source.el.addEventListener('input', render);
  bic.el.addEventListener('input', render);
  root.append(row(source, bic), result);
  render();
});

function safeRegion(code) {
  try {
    return regionNames.of(code) || code;
  } catch {
    return code;
  }
}

tool('phone-parser-and-formatter', 'network', '☎️', (root) => {
  const source = input({ label: '电话号码', value: '+8613800138000', mono: true });
  const country = select({
    label: '默认国家（号码不带 + 时使用）',
    options: [['CN', '中国'], ['US', '美国'], ['GB', '英国'], ['JP', '日本'], ['DE', '德国'], ['FR', '法国'], ['IN', '印度'], ['BR', '巴西']],
    value: 'CN',
  });
  const result = h('div', { class: 'col' });
  const render = () => {
    clear(result);
    try {
      const parsed = parsePhoneNumber(source.el.value, country.el.value);
      if (!parsed) throw new Error('无法解析该号码');
      const rows = [
        ['是否有效', parsed.isValid() ? '是' : '否'],
        ['国家', parsed.country ? `${parsed.country}（${safeRegion(parsed.country)}）` : '未知'],
        ['类型', parsed.getType() || '未知'],
        ['E.164', parsed.format('E.164')],
        ['国际格式', parsed.formatInternational()],
        ['国内格式', parsed.formatNational()],
        ['URI', parsed.getURI()],
      ];
      result.append(kv(rows), row(
        copyButton(parsed.format('E.164'), '复制 E.164'),
        copyButton(parsed.formatInternational(), '复制国际格式'),
        copyButton(parsed.formatNational(), '复制国内格式'),
      ));
    } catch (error) {
      result.append(alert('error', `解析失败：${error.message}`));
    }
  };
  source.el.addEventListener('input', render);
  country.el.addEventListener('change', render);
  root.append(row(source, country), result);
  render();
});
