// Crypto and security tools.

import { tool } from '../core/registry.js';
import { clear, h } from '../core/dom.js';
import {
  alert, attempt, button, card, checkbox, copyButton, grid, input, kv, note, number, output, row, select, stats, table, textarea,
} from '../core/ui.js';
import { t } from '../core/i18n.js';
import { ALGORITHMS, CIPHERS, decrypt, encrypt, hashText, hmacText } from '../lib/hash.js';
import { base64UrlToBytes, bytesToBase32, bytesToBase64, bytesToUtf8, randomBytes } from '../lib/bytes.js';
import { randomToken } from '../lib/text.js';
import { OTP_ALGORITHMS, totp, verifyTotp } from '../lib/otp.js';
import { NAMESPACES, NIL_UUID, ulid, uuidV1, uuidV3, uuidV4, uuidV5 } from '../lib/uuid.js';
import { generateRsaKeyPair } from '../lib/rsa.js';
import * as bcrypt from 'bcryptjs';
import zxcvbn from 'zxcvbn';
import { generateMnemonic, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';

function buildTable(body) {
  return h('div', { class: 'table-wrap' },
    h('table', { class: 'data digest' },
      h('thead', null, h('tr', null, h('th', null, '算法'), h('th', null, '摘要'), h('th', null, ''))),
      body));
}

tool('hash-text', 'crypto', '#️⃣', (root) => {
  const source = textarea({ label: t('input'), rows: 5, placeholder: '要计算摘要的文本' });
  const upper = checkbox('大写十六进制', false);
  const error = h('div');
  const body = h('tbody');
  const render = () => {
    clear(body);
    clear(error);
    const text = source.el.value;
    for (const algorithm of ALGORITHMS) {
      let value = '';
      try {
        value = hashText(algorithm, text);
        if (upper.el.checked) value = value.toUpperCase();
      } catch (err) {
        value = `错误：${err.message}`;
      }
      body.append(h('tr', null, h('td', null, algorithm), h('td', { class: 'mono' }, value), h('td', null, copyButton(value))));
    }
  };
  source.el.addEventListener('input', render);
  upper.el.addEventListener('change', render);
  root.append(
    source,
    row(upper, button('示例', () => {
      source.el.value = 'hello world';
      render();
    }, { small: true })),
    error,
    buildTable(body),
  );
  source.el.value = 'hello world';
  render();
});

tool('hmac-generator', 'crypto', '🔏', (root) => {
  const message = textarea({ label: '消息', rows: 5 });
  const key = input({ label: '密钥', type: 'password', mono: true });
  const showKey = checkbox('显示密钥', false, (checked) => {
    key.el.type = checked ? 'text' : 'password';
  });
  const body = h('tbody');
  const render = () => {
    clear(body);
    for (const algorithm of ALGORITHMS) {
      let value = '';
      try {
        value = hmacText(algorithm, message.el.value, key.el.value);
      } catch (err) {
        value = `错误：${err.message}`;
      }
      body.append(h('tr', null, h('td', null, 'HMAC-' + algorithm), h('td', { class: 'mono' }, value), h('td', null, copyButton(value))));
    }
  };
  message.el.addEventListener('input', render);
  key.el.addEventListener('input', render);
  root.append(message, row(key, showKey), buildTable(body));
  message.el.value = 'what do ya want for nothing?';
  key.el.value = 'Jefe';
  render();
});

tool('encryption', 'crypto', '🔐', (root) => {
  const cipher = select({ label: '算法', options: CIPHERS.map((name) => [name, name]), value: 'AES' });
  const key = input({ label: '密钥', type: 'password', mono: true });
  const showKey = checkbox('显示密钥', false, (checked) => {
    key.el.type = checked ? 'text' : 'password';
  });
  const plain = textarea({ label: '明文', rows: 6 });
  const cipherText = textarea({ label: '密文', rows: 6 });
  const error = h('div');
  let forward = true;
  const run = () => attempt(error, () => {
    const secret = key.el.value;
    if (!secret) throw new Error('请输入密钥');
    if (forward) cipherText.el.value = encrypt(cipher.el.value, plain.el.value, secret);
    else plain.el.value = decrypt(cipher.el.value, cipherText.el.value, secret);
  });
  plain.el.addEventListener('input', () => {
    forward = true;
    run();
  });
  cipherText.el.addEventListener('input', () => {
    forward = false;
    run();
  });
  cipher.el.addEventListener('change', run);
  key.el.addEventListener('input', run);
  root.append(
    row(cipher, key, showKey),
    grid(2, plain, cipherText),
    error,
    note('密文为 crypto-js 的 OpenSSL 兼容格式（Base64），密钥直接参与派生。'),
  );
  key.el.value = 'my-secret';
  plain.el.value = 'hello world';
  run();
});

tool('bcrypt', 'crypto', '🧂', (root) => {
  const password = input({ label: '密码', type: 'password', mono: true });
  const rounds = number({ label: '代价因子 (4-31)', value: 10, min: 4, max: 31, width: '90px' });
  const hashOut = output({ label: '哈希', rows: 3 });
  const compare = input({ label: '要校验的哈希', mono: true, placeholder: '$2a$10$…' });
  const verifyResult = h('div');
  const error = h('div');

  const generate = () => attempt(error, () => {
    const cost = Math.max(4, Math.min(31, Number(rounds.el.value) || 10));
    hashOut.setValue(bcrypt.hashSync(password.el.value, cost));
    compare.el.value = hashOut.area.value;
    verify();
  });
  const verify = () => {
    clear(verifyResult);
    const hash = compare.el.value.trim();
    if (!hash) return;
    try {
      const ok = bcrypt.compareSync(password.el.value, hash);
      verifyResult.append(alert(ok ? 'ok' : 'error', ok ? '密码与哈希匹配' : '密码与哈希不匹配'));
    } catch (err) {
      verifyResult.append(alert('error', `无法校验：${err.message}`));
    }
  };
  root.append(
    row(password, rounds, button('生成哈希', generate, { primary: true })),
    error,
    hashOut,
    compare,
    verifyResult,
    note('哈希在本地计算，代价因子越高越慢（10 约需几十毫秒）。'),
  );
});

tool('rsa-key-pair-generator', 'crypto', '🗝️', (root) => {
  const bits = select({ label: '密钥长度', options: [['1024', '1024 位'], ['2048', '2048 位'], ['4096', '4096 位']], value: '2048' });
  const status = h('div');
  const publicPem = output({ label: '公钥 (PEM)', rows: 8 });
  const privatePem = output({ label: '私钥 (PEM)', rows: 12 });
  const publicJwk = output({ label: '公钥 (JWK)', rows: 6 });
  const privateJwk = output({ label: '私钥 (JWK)', rows: 8 });
  const generate = () => {
    clear(status);
    status.append(note(`正在生成 ${bits.el.value} 位密钥，请稍候…`));
    setTimeout(() => {
      try {
        const pair = generateRsaKeyPair(Number(bits.el.value));
        publicPem.setValue(pair.publicPem);
        privatePem.setValue(pair.privatePem);
        publicJwk.setValue(JSON.stringify(pair.publicJwk, null, 2));
        privateJwk.setValue(JSON.stringify(pair.privateJwk, null, 2));
        clear(status);
        status.append(alert('ok', `已生成 ${pair.bits} 位 RSA 密钥对`));
      } catch (error) {
        clear(status);
        status.append(alert('error', `生成失败：${error.message}`));
      }
    }, 30);
  };
  root.append(
    row(bits, button('生成密钥对', generate, { primary: true }),
      button(t('download') + ' 私钥', () => downloadText('private.pem', privatePem.area.value)),
      button(t('download') + ' 公钥', () => downloadText('public.pem', publicPem.area.value))),
    status,
    grid(2, publicPem, publicJwk),
    grid(2, privatePem, privateJwk),
    note('私钥仅在本页面生成，不会上传到任何地方；请妥善保存。'),
  );
});

function downloadText(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const anchor = h('a', { href: url, download: name });
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

tool('bip39-generator', 'crypto', '🔑', (root) => {
  const words = select({
    label: '助记词长度',
    options: [['128', '12 个单词'], ['160', '15 个单词'], ['192', '18 个单词'], ['224', '21 个单词'], ['256', '24 个单词']],
    value: '128',
  });
  const passphrase = input({ label: '可选口令（不参与助记词本身）', type: 'password' });
  const mnemonic = output({ label: '助记词', rows: 3 });
  const entropyOut = output({ label: '熵 (十六进制)', rows: 2 });
  const checkInput = textarea({ label: '校验助记词', rows: 3, placeholder: '粘贴助记词以校验' });
  const checkResult = h('div');
  const generate = () => attempt(checkResult, () => {
    const strength = Number(words.el.value);
    const phrase = generateMnemonic(wordlist, strength);
    mnemonic.setValue(phrase);
    entropyOut.setValue(entropyOf(phrase));
    checkInput.el.value = phrase;
    verify();
  });
  const entropyOf = (phrase) => {
    const bytes = [];
    const words = phrase.trim().split(/\s+/);
    let bits = 0;
    let value = 0;
    for (const word of words) {
      const index = wordlist.indexOf(word);
      if (index < 0) return '';
      value = (value << 11) | index;
      bits += 11;
      while (bits >= 8) {
        bytes.push((value >>> (bits - 8)) & 0xff);
        bits -= 8;
      }
    }
    return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  };
  const verify = () => {
    clear(checkResult);
    const phrase = checkInput.el.value.trim();
    if (!phrase) return;
    const valid = validateMnemonic(phrase, wordlist);
    checkResult.append(alert(valid ? 'ok' : 'error', valid ? '助记词有效（校验和正确）' : '助记词无效（单词表或校验和不匹配）'));
  };
  checkInput.el.addEventListener('input', verify);
  root.append(
    row(words, passphrase, button('生成', generate, { primary: true })),
    mnemonic,
    entropyOut,
    checkInput,
    checkResult,
    note('使用 BIP-39 英文单词表；助记词等同于私钥，请勿泄露。'),
  );
  generate();
});

tool('otp-generator', 'crypto', '📱', (root) => {
  const secret = input({ label: 'Base32 密钥', mono: true, value: bytesToBase32(randomBytes(20)) });
  const digits = select({ label: '位数', options: [['6', '6'], ['7', '7'], ['8', '8']], value: '6' });
  const period = number({ label: '周期（秒）', value: 30, min: 5, max: 300, width: '90px' });
  const algorithm = select({ label: '算法', options: OTP_ALGORITHMS.map((name) => [name, name]), value: 'SHA1' });
  const code = h('div', { class: 'stat' }, h('div', { class: 'v' }, '------'), h('div', { class: 'l' }, '当前验证码'));
  const remaining = h('div', { class: 'note' });
  const verifyInput = input({ label: '校验验证码', mono: true, placeholder: '输入 6 位验证码' });
  const verifyResult = h('div');
  const error = h('div');

  const refresh = () => {
    try {
      const result = totp({
        secret: secret.el.value,
        digits: Number(digits.el.value),
        period: Number(period.el.value) || 30,
        algorithm: algorithm.el.value,
      });
      code.querySelector('.v').textContent = result.code;
      remaining.textContent = `${result.remaining} 秒后刷新（计数器 ${result.counter}）`;
      clear(error);
    } catch (err) {
      code.querySelector('.v').textContent = '------';
      remaining.textContent = '';
      clear(error);
      error.append(alert('error', err.message));
    }
  };
  const verify = () => {
    clear(verifyResult);
    const value = verifyInput.el.value.trim();
    if (!value) return;
    try {
      const result = verifyTotp({
        secret: secret.el.value,
        code: value,
        digits: Number(digits.el.value),
        period: Number(period.el.value) || 30,
        algorithm: algorithm.el.value,
      });
      verifyResult.append(alert(result.valid ? 'ok' : 'error', result.valid ? `验证码有效（偏差 ${result.drift} 个周期）` : '验证码无效'));
    } catch (err) {
      verifyResult.append(alert('error', err.message));
    }
  };
  for (const control of [secret.el, digits.el, period.el, algorithm.el]) {
    control.addEventListener(control.tagName === 'SELECT' ? 'change' : 'input', refresh);
  }
  verifyInput.el.addEventListener('input', verify);
  const timer = setInterval(() => {
    if (!root.isConnected) {
      clearInterval(timer);
      return;
    }
    refresh();
  }, 1000);
  root.append(
    row(secret, button('随机密钥', () => {
      secret.el.value = bytesToBase32(randomBytes(20));
      refresh();
    }, { small: true })),
    row(digits, period, algorithm),
    error,
    h('div', { class: 'stats' }, code),
    remaining,
    verifyInput,
    verifyResult,
    note('兼容 Google Authenticator 等 TOTP 应用；验证码按本机时间计算。'),
  );
  refresh();
});

tool('password-strength-analyser', 'crypto', '🛡️', (root) => {
  const password = input({ label: '密码', type: 'password', mono: true });
  const show = checkbox('显示密码', false, (checked) => {
    password.el.type = checked ? 'text' : 'password';
  });
  const result = h('div', { class: 'col' });
  const labels = ['非常弱', '弱', '一般', '强', '非常强'];
  const render = () => {
    clear(result);
    const value = password.el.value;
    if (!value) return;
    const analysis = zxcvbn(value);
    result.append(
      stats([
        ['评分', `${analysis.score} / 4`],
        ['等级', labels[analysis.score]],
        ['熵 (bits)', Math.round(analysis.guesses_log10 * Math.log2(10))],
      ]),
      kv([
        ['在线破解（100 次/小时）', analysis.crack_times_display.online_throttling_100_per_hour],
        ['在线破解（10 次/秒）', analysis.crack_times_display.online_no_throttling_10_per_second],
        ['离线破解（1e4 次/秒）', analysis.crack_times_display.offline_slow_hashing_1e4_per_second],
        ['离线破解（1e10 次/秒）', analysis.crack_times_display.offline_fast_hashing_1e10_per_second],
      ]),
      analysis.feedback.warning ? alert('warn', analysis.feedback.warning) : null,
      analysis.feedback.suggestions.length ? card('改进建议', h('ul', null, analysis.feedback.suggestions.map((item) => h('li', null, item)))) : null,
    );
  };
  password.el.addEventListener('input', render);
  root.append(row(password, show), result, note('分析完全在本地进行，密码不会离开本机。'));
});

tool('token-generator', 'crypto', '🎲', (root) => {
  const length = number({ label: '长度', value: 32, min: 1, max: 4096, width: '100px' });
  const upper = checkbox('大写字母 (ABC…)', true);
  const lower = checkbox('小写字母 (abc…)', true);
  const digits = checkbox('数字 (0-9)', true);
  const symbols = checkbox('符号 (!@#…)', false);
  const out = output({ label: '令牌', rows: 3 });
  const error = h('div');
  const generate = () => attempt(error, () => out.setValue(randomToken({
    length: Number(length.el.value) || 32,
    uppercase: upper.el.checked,
    lowercase: lower.el.checked,
    numbers: digits.el.checked,
    symbols: symbols.el.checked,
  })));
  for (const control of [length.el, upper.el, lower.el, digits.el, symbols.el]) {
    control.addEventListener(control.type === 'checkbox' ? 'change' : 'input', generate);
  }
  root.append(row(length, upper, lower, digits, symbols, button('重新生成', generate, { primary: true })), error, out);
  generate();
});

tool('uuid-generator', 'crypto', '🆔', (root) => {
  const version = select({
    label: '版本',
    options: [['v4', 'v4（随机）'], ['v1', 'v1（时间戳）'], ['v3', 'v3（MD5 名字空间）'], ['v5', 'v5（SHA1 名字空间）'], ['nil', 'Nil（全零）']],
    value: 'v4',
  });
  const namespace = select({ label: '名字空间', options: Object.entries(NAMESPACES), value: NAMESPACES.DNS });
  const name = input({ label: '名字', value: 'example.com', mono: true });
  const count = number({ label: '数量', value: 1, min: 1, max: 1000, width: '90px' });
  const out = output({ label: 'UUID', rows: 8 });
  const error = h('div');
  const generate = () => attempt(error, () => {
    const total = Math.max(1, Math.min(Number(count.el.value) || 1, 1000));
    const list = [];
    for (let i = 0; i < total; i++) {
      switch (version.el.value) {
        case 'v1': list.push(uuidV1()); break;
        case 'v3': list.push(uuidV3(name.el.value, namespace.el.value)); break;
        case 'v5': list.push(uuidV5(name.el.value, namespace.el.value)); break;
        case 'nil': list.push(NIL_UUID); break;
        default: list.push(uuidV4());
      }
    }
    out.setValue(list.join('\n'));
  });
  for (const control of [version.el, namespace.el, name.el, count.el]) {
    control.addEventListener(control.tagName === 'SELECT' ? 'change' : 'input', generate);
  }
  root.append(row(version, namespace, name, count, button('生成', generate, { primary: true })), error, out);
  generate();
});

tool('ulid-generator', 'crypto', '🆔', (root) => {
  const count = number({ label: '数量', value: 5, min: 1, max: 1000, width: '90px' });
  const out = output({ label: 'ULID', rows: 8 });
  const generate = () => {
    const total = Math.max(1, Math.min(Number(count.el.value) || 1, 1000));
    out.setValue(Array.from({ length: total }, () => ulid()).join('\n'));
  };
  count.el.addEventListener('input', generate);
  root.append(row(count, button('生成', generate, { primary: true })), out, note('ULID 前 10 位为毫秒时间戳，可按字典序排序。'));
  generate();
});

tool('basic-auth-generator', 'crypto', '🪪', (root) => {
  const username = input({ label: '用户名', value: 'admin' });
  const password = input({ label: '密码', type: 'password', value: 'secret' });
  const result = h('div', { class: 'col' });
  const render = () => {
    const token = bytesToBase64(new TextEncoder().encode(`${username.el.value}:${password.el.value}`));
    clear(result);
    result.append(
      kv([
        ['Authorization 头', `Authorization: Basic ${token}`, true],
        ['Base64', token, true],
        ['curl', `curl -H "Authorization: Basic ${token}" https://example.com`, true],
      ]),
      row(copyButton(`Authorization: Basic ${token}`, '复制请求头'), copyButton(token, '复制 Base64')),
    );
  };
  username.el.addEventListener('input', render);
  password.el.addEventListener('input', render);
  root.append(row(username, password), result);
  render();
});

tool('jwt-parser', 'crypto', '🎫', (root) => {
  const source = textarea({ label: 'JWT', rows: 4, placeholder: 'eyJhbGciOi…' });
  const result = h('div', { class: 'col' });
  const error = h('div');
  const render = () => attempt(error, () => {
    const parts = source.el.value.trim().replace(/^Bearer\s+/i, '').split('.');
    if (parts.length < 2) throw new Error('JWT 应包含由 . 分隔的 header.payload.signature');
    const decode = (part) => JSON.parse(bytesToUtf8(base64UrlToBytes(part)));
    const header = decode(parts[0]);
    const payload = decode(parts[1]);
    clear(result);
    const rows = [
      ['算法 (alg)', header.alg],
      ['类型 (typ)', header.typ],
      ['签发者 (iss)', payload.iss],
      ['主题 (sub)', payload.sub],
      ['受众 (aud)', Array.isArray(payload.aud) ? payload.aud.join(', ') : payload.aud],
    ];
    if (payload.exp) {
      const expiry = new Date(payload.exp * 1000);
      rows.push(['过期时间 (exp)', `${expiry.toLocaleString()}（${expiry < new Date() ? '已过期' : '未过期'}）`]);
    }
    if (payload.iat) rows.push(['签发时间 (iat)', new Date(payload.iat * 1000).toLocaleString()]);
    result.append(
      kv(rows.filter(([, value]) => value !== undefined)),
      card('Header', h('pre', { class: 'code' }, JSON.stringify(header, null, 2))),
      card('Payload', h('pre', { class: 'code' }, JSON.stringify(payload, null, 2))),
      parts[2] ? card('Signature（Base64URL）', h('pre', { class: 'code' }, parts[2])) : null,
      note('仅解码内容，不校验签名；请勿把敏感令牌粘贴到不可信的工具中。'),
    );
  });
  source.el.addEventListener('input', render);
  root.append(source, error, result);
});
