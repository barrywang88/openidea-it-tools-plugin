// IPv4 / IPv6 helpers: parsing, subnet maths, range expansion and ULA generation.

import { randomBytes } from './bytes.js';

const MAX_IPV4 = 0xffffffff;

export function parseIpv4(text) {
  const parts = String(text).trim().split('.');
  if (parts.length !== 4) throw new Error('不是合法的 IPv4 地址');
  const octets = parts.map((part) => {
    if (!/^\d{1,3}$/.test(part)) throw new Error('不是合法的 IPv4 地址');
    const value = Number(part);
    if (value > 255) throw new Error('不是合法的 IPv4 地址');
    return value;
  });
  return octets;
}

export function octetsToInt(octets) {
  return (((octets[0] << 24) >>> 0) + (octets[1] << 16) + (octets[2] << 8) + octets[3]) >>> 0;
}

export function intToOctets(value) {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

export function formatIpv4(value) {
  return intToOctets(value >>> 0).join('.');
}

export function ipv4Info(text) {
  const octets = parseIpv4(text);
  const value = octetsToInt(octets);
  const hex = octets.map((o) => o.toString(16).padStart(2, '0')).join('');
  return {
    octets,
    decimal: value,
    hexadecimal: '0x' + hex.toUpperCase(),
    binary: octets.map((o) => o.toString(2).padStart(8, '0')).join('.'),
    ipv6: `::ffff:${octets.join('.')}`,
    ipv6Expanded: `0000:0000:0000:0000:0000:ffff:${hex.slice(0, 4)}:${hex.slice(4)}`,
    integer: value,
  };
}

export function parseMask(text) {
  const value = String(text).trim();
  if (/^\/?\d{1,2}$/.test(value)) {
    const bits = Number(value.replace('/', ''));
    if (bits < 0 || bits > 32) throw new Error('掩码位数必须在 0 到 32 之间');
    return bits === 0 ? 0 : (MAX_IPV4 << (32 - bits)) >>> 0;
  }
  return octetsToInt(parseIpv4(value));
}

export function maskToBits(mask) {
  let bits = 0;
  let value = mask >>> 0;
  while (value & 0x80000000) {
    bits++;
    value = (value << 1) >>> 0;
  }
  return bits;
}

export function subnetInfo(ip, maskText) {
  const address = octetsToInt(parseIpv4(ip));
  const mask = parseMask(maskText);
  const bits = maskToBits(mask);
  const network = (address & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const size = bits === 32 ? 1 : 2 ** (32 - bits);
  const first = bits >= 31 ? network : network + 1;
  const last = bits >= 31 ? broadcast : broadcast - 1;
  return {
    address: formatIpv4(address),
    netmask: formatIpv4(mask),
    wildcard: formatIpv4(~mask >>> 0),
    network: formatIpv4(network),
    broadcast: formatIpv4(broadcast),
    firstHost: formatIpv4(first),
    lastHost: formatIpv4(last),
    hosts: bits >= 31 ? size : Math.max(0, size - 2),
    size,
    cidr: `${formatIpv4(network)}/${bits}`,
    bits,
    maskBinary: intToOctets(mask).map((o) => o.toString(2).padStart(8, '0')).join('.'),
    networkBinary: intToOctets(network).map((o) => o.toString(2).padStart(8, '0')).join('.'),
    isPrivate: isPrivateIpv4(address),
  };
}

export function isPrivateIpv4(value) {
  const first = (value >>> 24) & 255;
  const second = (value >>> 16) & 255;
  if (first === 10) return true;
  if (first === 172 && second >= 16 && second <= 31) return true;
  if (first === 192 && second === 168) return true;
  if (first === 127) return true;
  if (first === 169 && second === 254) return true;
  return false;
}

export function expandRange(startText, endText, limit = 1024) {
  const start = octetsToInt(parseIpv4(startText));
  const end = octetsToInt(parseIpv4(endText));
  if (end < start) throw new Error('结束地址不能小于起始地址');
  const total = end - start + 1;
  if (total > limit) throw new Error(`范围内有 ${total} 个地址，超过上限 ${limit}，请缩小范围`);
  const out = [];
  for (let value = start; value <= end; value++) out.push(formatIpv4(value));
  return out;
}

export function expandCidr(cidr, limit = 1024) {
  const [ip, bitsText] = String(cidr).trim().split('/');
  if (bitsText === undefined) throw new Error('请使用 CIDR 形式，例如 192.168.0.0/24');
  const bits = Number(bitsText);
  if (!Number.isInteger(bits) || bits < 0 || bits > 32) throw new Error('掩码位数必须在 0 到 32 之间');
  const info = subnetInfo(ip, bits);
  return expandRange(info.network, info.broadcast, limit);
}

/** RFC 4193 unique local address: fd00::/8 with a random 40-bit global id. */
export function generateUla({ globalId, subnetId = '0001' } = {}) {
  const id = globalId
    ? globalId.replace(/[^0-9a-fA-F]/g, '').toLowerCase().padEnd(10, '0').slice(0, 10)
    : [...randomBytes(5)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const subnet = subnetId.replace(/[^0-9a-fA-F]/g, '').toLowerCase().padStart(4, '0').slice(0, 4);
  const prefix = `fd${id.slice(0, 2)}:${id.slice(2, 6)}:${id.slice(6, 10)}::/48`;
  const network = `fd${id.slice(0, 2)}:${id.slice(2, 6)}:${id.slice(6, 10)}:${subnet}::/64`;
  return { globalId: id, subnetId: subnet, prefix, network, firstAddress: `fd${id.slice(0, 2)}:${id.slice(2, 6)}:${id.slice(6, 10)}:${subnet}::1` };
}
