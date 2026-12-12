// HOTP (RFC 4226) and TOTP (RFC 6238).

import { base32ToBytes } from './bytes.js';
import { hmacBytes } from './hash.js';

export const OTP_ALGORITHMS = ['SHA1', 'SHA256', 'SHA512'];

export function hotp({ secret, counter, digits = 6, algorithm = 'SHA1' }) {
  const key = base32ToBytes(String(secret));
  if (!key.length) throw new Error('密钥不能为空');
  if (!Number.isInteger(counter) || counter < 0) throw new Error('计数器必须是非负整数');
  const message = new Uint8Array(8);
  let value = BigInt(counter);
  for (let i = 7; i >= 0; i--) {
    message[i] = Number(value & 0xffn);
    value >>= 8n;
  }
  const hash = hmacBytes(algorithm, message, key);
  const offset = hash[hash.length - 1] & 0x0f;
  const binary =
    ((hash[offset] & 0x7f) << 24) |
    ((hash[offset + 1] & 0xff) << 16) |
    ((hash[offset + 2] & 0xff) << 8) |
    (hash[offset + 3] & 0xff);
  return String(binary % 10 ** digits).padStart(digits, '0');
}

export function totp({ secret, digits = 6, period = 30, algorithm = 'SHA1', timestamp = Date.now() }) {
  const seconds = Math.floor(timestamp / 1000);
  const counter = Math.floor(seconds / period);
  return {
    code: hotp({ secret, counter, digits, algorithm }),
    counter,
    remaining: period - (seconds % period),
  };
}

export function verifyTotp({ secret, code, digits = 6, period = 30, algorithm = 'SHA1', window = 1, timestamp = Date.now() }) {
  const expected = String(code).trim();
  const seconds = Math.floor(timestamp / 1000);
  const counter = Math.floor(seconds / period);
  for (let drift = -window; drift <= window; drift++) {
    const candidate = hotp({ secret, counter: counter + drift, digits, algorithm });
    if (candidate === expected) return { valid: true, drift };
  }
  return { valid: false, drift: null };
}
