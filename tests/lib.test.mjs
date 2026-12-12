import test from 'node:test';
import assert from 'node:assert/strict';

import {
  base32ToBytes, base64ToBytes, bytesToBase32, bytesToBase64, bytesToBase64Url, bytesToHex, bytesToUtf8,
  hexToBytes, randomBytes, utf8ToBytes,
} from '../src/lib/bytes.js';
import {
  binaryToText, caseVariants, convertList, escapeHtml, loremIpsum, numeronym, obfuscate, randomMacAddress,
  randomPort, randomToken, safeLinkDecode, slugify, splitList, textStatistics, textToBinary, textToUnicode,
  toNato, unescapeHtml, unicodeToText,
} from '../src/lib/text.js';
import { contrastRatio, parseColor, rgbToHsl, hslToRgb, toCmykString, toHexString, toHslString, toRgbString } from '../src/lib/color.js';
import { expandCidr, expandRange, generateUla, ipv4Info, parseIpv4, subnetInfo } from '../src/lib/ip.js';
import { formatValue, jsonDiff, textDiff } from '../src/lib/diff.js';
import { describeCron, nextRuns } from '../src/lib/cron.js';
import { createQr, qrSvg, wifiPayload } from '../src/lib/qr.js';
import { dockerRunToCompose, tokenizeShell } from '../src/lib/docker.js';
import { octalToPerms, permsToOctal, permsToSymbolic, symbolicToPerms } from '../src/lib/chmod.js';
import { hotp, totp, verifyTotp } from '../src/lib/otp.js';
import { NIL_UUID, ulid, uuidV1, uuidV3, uuidV4, uuidV5 } from '../src/lib/uuid.js';
import { decrypt, encrypt, hashText, hmacText } from '../src/lib/hash.js';
import {
  formatSqlText, formatXmlText, jsonToCsv, jsonToToml, jsonToYaml, minifyJson, prettifyJson, sortJson,
  tomlToJson, tomlToYaml, yamlPrettify, yamlToJson, yamlToToml,
} from '../src/lib/format.js';
import { asciiArt, FONT_NAMES } from '../src/lib/ascii.js';
import { generateRsaKeyPair } from '../src/lib/rsa.js';

test('bytes: hex, base64 and base32 round trips', () => {
  const bytes = utf8ToBytes('你好, world! 🌍');
  assert.equal(bytesToUtf8(bytes), '你好, world! 🌍');
  assert.deepEqual(hexToBytes(bytesToHex(bytes)), bytes);
  assert.deepEqual(base64ToBytes(bytesToBase64(bytes)), bytes);
  assert.deepEqual(base64ToBytes(bytesToBase64Url(bytes)), bytes);
  assert.deepEqual(base32ToBytes(bytesToBase32(bytes)), bytes);
  assert.equal(bytesToBase64(utf8ToBytes('abc')), 'YWJj');
  assert.equal(bytesToBase32(utf8ToBytes('abc')), 'MFRGG==='.replace(/=/g, ''));
});

test('bytes: invalid input is rejected', () => {
  assert.throws(() => hexToBytes('abc'), /偶数/);
  assert.throws(() => hexToBytes('zz'), /十六进制/);
  assert.throws(() => base64ToBytes('a'), /Base64/);
  assert.throws(() => base64ToBytes('!!!!'), /Base64/);
  assert.throws(() => base32ToBytes('0189'), /Base32/);
});

test('bytes: randomBytes respects the requested size', () => {
  assert.equal(randomBytes(0).length, 0);
  assert.equal(randomBytes(32).length, 32);
});

test('text: case variants', () => {
  const variants = caseVariants('helloWorld example_text');
  assert.equal(variants.camelCase, 'helloWorldExampleText');
  assert.equal(variants.pascalCase, 'HelloWorldExampleText');
  assert.equal(variants.snakeCase, 'hello_world_example_text');
  assert.equal(variants.constantCase, 'HELLO_WORLD_EXAMPLE_TEXT');
  assert.equal(variants.kebabCase, 'hello-world-example-text');
  assert.equal(variants.dotCase, 'hello.world.example.text');
  assert.equal(variants.headerCase, 'Hello-World-Example-Text');
  assert.equal(variants.sentenceCase, 'Hello world example text');
  assert.equal(variants.noCase, 'hello world example text');
});

test('text: slugify, obfuscate and numeronym', () => {
  assert.equal(slugify('Hello, World! 你好'), 'hello-world-你好');
  assert.equal(slugify('Crème Brûlée'), 'creme-brulee');
  assert.equal(obfuscate('secret-token', { keepFirst: 2, keepLast: 2 }), 'se********en');
  assert.equal(obfuscate('abc', { keepFirst: 5 }), 'abc');
  assert.equal(numeronym('internationalization'), 'i18n');
  assert.equal(numeronym('ab'), 'ab');
});

test('text: statistics and encodings', () => {
  const stats = textStatistics('hello world\nsecond line');
  assert.equal(stats.characters, 23);
  assert.equal(stats.words, 4);
  assert.equal(stats.lines, 2);
  assert.equal(stats.bytes, 23);
  assert.equal(textToBinary('Hi'), '01001000 01101001');
  assert.equal(binaryToText('01001000 01101001'), 'Hi');
  assert.throws(() => binaryToText('0101'), /8 的倍数/);
  assert.equal(unicodeToText(textToUnicode('Aé🌍')), 'Aé🌍');
  assert.equal(textToUnicode('A', 'codepoint'), 'U+0041');
  assert.equal(toNato('AB1'), 'Alfa Bravo One');
  assert.equal(escapeHtml('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
  assert.equal(unescapeHtml('&lt;b&gt;&amp;&#39;&#x41;'), "<b>&'A");
});

test('text: generators and list conversion', () => {
  assert.match(loremIpsum(5, 'words'), /^[\p{L} ]+$/u);
  assert.equal(loremIpsum(2, 'paragraphs').split('\n\n').length, 2);
  assert.equal(randomToken({ length: 20, symbols: true }).length, 20);
  assert.throws(() => randomToken({ uppercase: false, lowercase: false, numbers: false }), /至少/);
  assert.match(randomMacAddress(), /^[0-9a-f]{2}(:[0-9a-f]{2}){5}$/);
  assert.match(randomMacAddress({ prefix: '00:1a:2b', separator: '-', uppercase: true }), /^00-1A-2B-[0-9A-F]{2}-[0-9A-F]{2}-[0-9A-F]{2}$/);
  const port = randomPort();
  assert.ok(port >= 1024 && port <= 65535);
  assert.deepEqual(convertList(splitList('b\na\nc'), { sort: true, prefix: '- ' }), ['- a', '- b', '- c']);
  assert.deepEqual(convertList(['aa', 'bb'], { truncate: 1, lowercase: true }), ['a', 'b']);
  assert.equal(safeLinkDecode('https://nam.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fa&data=x'), 'https://example.com/a');
});

test('color: parsing, conversion and contrast', () => {
  assert.deepEqual(parseColor('#fff'), { r: 255, g: 255, b: 255, a: 1 });
  assert.deepEqual(parseColor('rgb(18, 52, 86)'), { r: 18, g: 52, b: 86, a: 1 });
  assert.equal(toHexString(parseColor('rgb(18,52,86)')), '#123456');
  assert.equal(toRgbString(parseColor('#123456')), 'rgb(18, 52, 86)');
  const hsl = rgbToHsl({ r: 255, g: 0, b: 0 });
  assert.deepEqual(hsl, { h: 0, s: 100, l: 50 });
  assert.deepEqual(hslToRgb(hsl), { r: 255, g: 0, b: 0 });
  assert.equal(toHslString(parseColor('#00ff00')), 'hsl(120, 100%, 50%)');
  assert.equal(toCmykString(parseColor('#ff0000')), 'cmyk(0%, 100%, 100%, 0%)');
  assert.equal(contrastRatio(parseColor('#000'), parseColor('#fff')), 21);
  assert.throws(() => parseColor('nope'), /颜色/);
});

test('ip: parsing, subnets and ranges', () => {
  assert.deepEqual(parseIpv4('192.168.1.1'), [192, 168, 1, 1]);
  assert.throws(() => parseIpv4('300.1.1.1'), /IPv4/);
  const info = ipv4Info('192.168.1.10');
  assert.equal(info.decimal, 3232235786);
  assert.equal(info.hexadecimal, '0xC0A8010A');
  assert.equal(info.ipv6, '::ffff:192.168.1.10');
  const subnet = subnetInfo('192.168.1.130', '255.255.255.0');
  assert.equal(subnet.network, '192.168.1.0');
  assert.equal(subnet.broadcast, '192.168.1.255');
  assert.equal(subnet.firstHost, '192.168.1.1');
  assert.equal(subnet.lastHost, '192.168.1.254');
  assert.equal(subnet.hosts, 254);
  assert.equal(subnet.cidr, '192.168.1.0/24');
  assert.equal(subnet.isPrivate, true);
  assert.equal(subnetInfo('10.0.0.1', 32).hosts, 1);
  assert.equal(subnetInfo('10.0.0.1', 31).hosts, 2);
  assert.deepEqual(expandRange('192.168.0.1', '192.168.0.3'), ['192.168.0.1', '192.168.0.2', '192.168.0.3']);
  assert.equal(expandCidr('192.168.0.0/30').length, 4);
  assert.throws(() => expandRange('192.168.0.9', '192.168.0.1'), /结束地址/);
  assert.throws(() => expandCidr('192.168.0.0/8'), /上限/);
  const ula = generateUla();
  assert.match(ula.prefix, /^fd[0-9a-f]{2}:[0-9a-f]{4}:[0-9a-f]{4}::\/48$/);
  assert.match(ula.network, /\/64$/);
});

test('diff: json and text', () => {
  const changes = jsonDiff({ a: 1, b: [1, 2], c: { d: 1 } }, { a: 2, b: [1], c: { d: 1 }, e: 5 });
  assert.deepEqual(changes.map((c) => `${c.type}:${c.path}`).sort(), ['added:e', 'changed:a', 'removed:b[1]']);
  assert.equal(formatValue({ x: 1 }), '{"x":1}');
  const parts = textDiff('a\nb\n', 'a\nc\n', 'lines');
  assert.ok(parts.some((part) => part.added && part.value.includes('c')));
  assert.ok(parts.some((part) => part.removed && part.value.includes('b')));
});

test('cron: description and next runs', () => {
  assert.match(describeCron('*/5 * * * *', 'en'), /5 minutes/);
  assert.match(describeCron('*/5 * * * *', 'zh_CN'), /5 分钟/);
  assert.throws(() => describeCron('not a cron'), /./);
  const runs = nextRuns('0 * * * *', 3, new Date('2026-01-01T00:30:00Z'));
  assert.equal(runs.length, 3);
  assert.equal(runs[0].toISOString(), '2026-01-01T01:00:00.000Z');
  assert.equal(runs[1].toISOString(), '2026-01-01T02:00:00.000Z');
});

test('qr: module matrix, svg and wifi payload', () => {
  const qr = createQr('hello', { ecc: 'M' });
  assert.equal(qr.getModuleCount(), 21);
  const svg = qrSvg(qr);
  assert.match(svg, /^<svg /);
  assert.match(svg, /<path d="M/);
  assert.equal(wifiPayload({ ssid: 'My;Wifi', password: 'p"ass', encryption: 'WPA', hidden: true }), 'WIFI:T:WPA;S:My\\;Wifi;P:p\\"ass;H:true;;');
});

test('docker: tokenize and convert', () => {
  assert.deepEqual(tokenizeShell('docker run -e "A=b c" --name x \\\n nginx'), ['docker', 'run', '-e', 'A=b c', '--name', 'x', 'nginx']);
  const { compose, warnings, serviceName } = dockerRunToCompose('docker run -d --name web -p 8080:80 -v /data:/data -e TZ=Asia/Shanghai --restart always --privileged nginx:1.27 nginx -g "daemon off;"');
  assert.equal(serviceName, 'web');
  assert.match(compose, /image: nginx:1.27/);
  assert.match(compose, /container_name: web/);
  assert.match(compose, /- 8080:80/);
  assert.match(compose, /TZ: Asia\/Shanghai/);
  assert.match(compose, /restart: always/);
  assert.match(compose, /privileged: true/);
  assert.match(compose, /daemon off;/);
  assert.equal(warnings.length, 0);
  const bundled = dockerRunToCompose('docker run -dit --rm -p 80:80 nginx');
  assert.match(bundled.compose, /stdin_open: true/);
  assert.match(bundled.warnings.join(' '), /--rm/);
  assert.throws(() => dockerRunToCompose('kubectl run x'), /docker run/);
});

test('chmod: octal and symbolic round trips', () => {
  const perms = octalToPerms('755');
  assert.equal(permsToOctal(perms), '755');
  assert.equal(permsToSymbolic(perms), 'rwxr-xr-x');
  assert.equal(permsToSymbolic(octalToPerms('4755')), 'rwsr-xr-x');
  assert.equal(permsToSymbolic(octalToPerms('1777')), 'rwxrwxrwt');
  assert.equal(permsToOctal(symbolicToPerms('rwxr-xr-x')), '755');
  assert.equal(permsToOctal(symbolicToPerms('u=rwx,g=rx,o=')), '750');
  assert.throws(() => octalToPerms('99'), /八进制/);
  assert.throws(() => symbolicToPerms('nonsense!'), /支持/);
});

test('otp: RFC 6238 test vectors', () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
  assert.equal(hotp({ secret, counter: 0, digits: 6 }), '755224');
  assert.equal(hotp({ secret, counter: 1, digits: 6 }), '287082');
  assert.equal(totp({ secret, digits: 8, timestamp: 59 * 1000 }).code, '94287082');
  assert.equal(totp({ secret, digits: 8, timestamp: 1111111109 * 1000 }).code, '07081804');
  assert.equal(verifyTotp({ secret, code: '94287082', digits: 8, timestamp: 59 * 1000 }).valid, true);
  assert.equal(verifyTotp({ secret, code: '00000000', digits: 8, timestamp: 59 * 1000 }).valid, false);
});

test('uuid and ulid', () => {
  assert.match(uuidV4(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.match(uuidV1(new Date('2026-01-01T00:00:00Z')), /^[0-9a-f]{8}-[0-9a-f]{4}-1[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(uuidV3('example.com', '6ba7b810-9dad-11d1-80b4-00c04fd430c8'), '9073926b-929f-31c2-abc9-fad77ae3e8eb');
  assert.equal(uuidV5('example.com', '6ba7b810-9dad-11d1-80b4-00c04fd430c8'), 'cfbff0d1-9375-5685-968c-48ce8b15ae17');
  assert.equal(NIL_UUID, '00000000-0000-0000-0000-000000000000');
  const id = ulid(1735689600000);
  assert.equal(id.length, 26);
  assert.match(id, /^[0-9A-HJKMNP-TV-Z]{26}$/);
  assert.ok(ulid(1) < ulid(2));
});

test('hash, hmac and ciphers', () => {
  assert.equal(hashText('MD5', 'abc'), '900150983cd24fb0d6963f7d28e17f72');
  assert.equal(hashText('SHA1', 'abc'), 'a9993e364706816aba3e25717850c26c9cd0d89d');
  assert.equal(hashText('SHA256', 'abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(hmacText('SHA1', 'what do ya want for nothing?', 'Jefe'), 'effcdf6ae5eb2fa2d27416d5f184df9c259a7c79');
  const cipher = encrypt('AES', 'hello', 'secret');
  assert.equal(decrypt('AES', cipher, 'secret'), 'hello');
  assert.throws(() => decrypt('AES', cipher, 'wrong'), /解密失败/);
});

test('format: json, yaml, toml, xml, sql and csv', () => {
  assert.equal(prettifyJson('{"a":1}'), '{\n  "a": 1\n}');
  assert.equal(minifyJson('{\n  "a": 1\n}'), '{"a":1}');
  assert.equal(sortJson('{"b":1,"a":2}'), '{\n  "a": 2,\n  "b": 1\n}');
  assert.throws(() => prettifyJson('{'), /JSON/);
  assert.equal(yamlToJson('a: 1'), '{\n  "a": 1\n}');
  assert.equal(jsonToYaml('{"a":1}'), 'a: 1\n');
  assert.equal(tomlToJson('a = 1'), '{\n  "a": 1\n}');
  assert.match(jsonToToml('{"a":1,"b":{"c":2}}'), /\[b\]/);
  assert.match(tomlToYaml('a = 1'), /a: 1/);
  assert.match(yamlToToml('a: 1'), /a = 1/);
  assert.throws(() => jsonToToml('[1,2]'), /顶层/);
  assert.match(yamlPrettify('a:   1'), /a: 1/);
  assert.match(formatXmlText('<a><b/></a>'), /<a>\n {2}<b\/>\n<\/a>/);
  assert.match(formatSqlText('select a from t'), /SELECT\n {2}a\nFROM\n {2}t/);
  assert.equal(jsonToCsv('[{"a":1,"b":{"c":2}}]'), 'a,b.c\r\n1,2');
});

test('ascii art renders with the bundled fonts', () => {
  assert.ok(FONT_NAMES.length >= 20);
  for (const font of ['Standard', 'Slant', 'Big']) {
    const art = asciiArt('Hi', font);
    assert.ok(art.split('\n').length > 1, font);
  }
});

test('rsa: key pair, PEM and JWK', () => {
  const pair = generateRsaKeyPair(512);
  assert.match(pair.publicPem, /^-----BEGIN PUBLIC KEY-----/);
  assert.match(pair.privatePem, /^-----BEGIN RSA PRIVATE KEY-----/);
  assert.equal(pair.publicJwk.kty, 'RSA');
  assert.equal(pair.publicJwk.e, 'AQAB');
  assert.ok(pair.privateJwk.d.length > 20);
});
