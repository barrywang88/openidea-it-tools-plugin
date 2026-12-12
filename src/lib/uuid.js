// UUID (v1/v3/v4/v5/nil) and ULID generation.

import CryptoJS from 'crypto-js';
import { bytesToHex, hexToBytes, randomBytes } from './bytes.js';

export const NIL_UUID = '00000000-0000-0000-0000-000000000000';

export const NAMESPACES = {
  DNS: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
  URL: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
  OID: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
  X500: '6ba7b814-9dad-11d1-80b4-00c04fd430c8',
};

function formatUuid(bytes) {
  const hex = bytesToHex(bytes);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function uuidV4() {
  const bytes = randomBytes(16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return formatUuid(bytes);
}

const GREGORIAN_OFFSET = 0x01b21dd213814000n;

export function uuidV1(date = new Date()) {
  const time = BigInt(date.getTime()) * 10000n + GREGORIAN_OFFSET;
  const timeLow = Number(time & 0xffffffffn);
  const timeMid = Number((time >> 32n) & 0xffffn);
  const timeHigh = Number((time >> 48n) & 0x0fffn) | 0x1000;
  const bytes = randomBytes(16);
  bytes[0] = (timeLow >>> 24) & 0xff;
  bytes[1] = (timeLow >>> 16) & 0xff;
  bytes[2] = (timeLow >>> 8) & 0xff;
  bytes[3] = timeLow & 0xff;
  bytes[4] = (timeMid >>> 8) & 0xff;
  bytes[5] = timeMid & 0xff;
  bytes[6] = (timeHigh >>> 8) & 0xff;
  bytes[7] = timeHigh & 0xff;
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // clock sequence, variant 1
  return formatUuid(bytes);
}

function hashUuid(algorithm, name, namespace, version) {
  const namespaceBytes = hexToBytes(namespace.replace(/-/g, ''));
  const nameBytes = new TextEncoder().encode(String(name));
  const data = new Uint8Array(namespaceBytes.length + nameBytes.length);
  data.set(namespaceBytes);
  data.set(nameBytes, namespaceBytes.length);
  const words = [];
  for (let i = 0; i < data.length; i++) words[i >>> 2] |= data[i] << (24 - (i % 4) * 8);
  const digest = CryptoJS[algorithm](CryptoJS.lib.WordArray.create(words, data.length));
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i++) bytes[i] = (digest.words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
  bytes[6] = (bytes[6] & 0x0f) | (version << 4);
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return formatUuid(bytes);
}

export function uuidV3(name, namespace = NAMESPACES.DNS) {
  return hashUuid('MD5', name, namespace, 3);
}

export function uuidV5(name, namespace = NAMESPACES.DNS) {
  return hashUuid('SHA1', name, namespace, 5);
}

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function ulid(date = Date.now()) {
  let time = BigInt(date);
  let timePart = '';
  for (let i = 0; i < 10; i++) {
    timePart = CROCKFORD[Number(time % 32n)] + timePart;
    time /= 32n;
  }
  let random = 0n;
  for (const byte of randomBytes(10)) random = (random << 8n) | BigInt(byte);
  let randomPart = '';
  for (let i = 0; i < 16; i++) {
    randomPart = CROCKFORD[Number(random % 32n)] + randomPart;
    random /= 32n;
  }
  return timePart + randomPart;
}
