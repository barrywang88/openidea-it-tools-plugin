// Digest and MAC helpers on top of crypto-js (pure JS, so it works in the sandbox).

import CryptoJS from 'crypto-js';

export const ALGORITHMS = ['MD5', 'SHA1', 'SHA224', 'SHA256', 'SHA384', 'SHA512', 'SHA3', 'RIPEMD160'];

export function hashText(algorithm, text) {
  const fn = CryptoJS[algorithm];
  if (typeof fn !== 'function') throw new Error(`不支持的算法：${algorithm}`);
  return fn(text).toString(CryptoJS.enc.Hex);
}

export function hmacText(algorithm, message, key) {
  const fn = CryptoJS['Hmac' + algorithm];
  if (typeof fn !== 'function') throw new Error(`不支持的算法：${algorithm}`);
  return fn(message, key).toString(CryptoJS.enc.Hex);
}

export function bytesToWordArray(bytes) {
  const words = [];
  for (let i = 0; i < bytes.length; i++) words[i >>> 2] |= bytes[i] << (24 - (i % 4) * 8);
  return CryptoJS.lib.WordArray.create(words, bytes.length);
}

export function wordArrayToBytes(wordArray) {
  const out = new Uint8Array(wordArray.sigBytes);
  for (let i = 0; i < wordArray.sigBytes; i++) {
    out[i] = (wordArray.words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
  }
  return out;
}

/** HMAC over raw bytes, for TOTP. */
export function hmacBytes(algorithm, messageBytes, keyBytes) {
  const fn = CryptoJS['Hmac' + algorithm];
  if (typeof fn !== 'function') throw new Error(`不支持的算法：${algorithm}`);
  return wordArrayToBytes(fn(bytesToWordArray(messageBytes), bytesToWordArray(keyBytes)));
}

export const CIPHERS = ['AES', 'TripleDES', 'Rabbit', 'RC4'];

function cipherOf(name) {
  const cipher = CryptoJS[name];
  if (!cipher || typeof cipher.encrypt !== 'function') throw new Error(`不支持的算法：${name}`);
  return cipher;
}

export function encrypt(cipher, text, key) {
  return cipherOf(cipher).encrypt(text, key).toString();
}

export function decrypt(cipher, ciphertext, key) {
  const plain = cipherOf(cipher).decrypt(ciphertext, key).toString(CryptoJS.enc.Utf8);
  if (!plain) throw new Error('解密失败：密钥不正确或密文已损坏');
  return plain;
}
