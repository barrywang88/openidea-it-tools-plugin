// RSA key pair generation with PEM and JWK output (node-forge, pure JS).

import forge from 'node-forge';
import { bytesToBase64Url, hexToBytes } from './bytes.js';

const toBytes = (big) => {
  let hex = big.toString(16);
  if (hex.length % 2) hex = '0' + hex;
  return hexToBytes(hex);
};

const b64 = (big) => bytesToBase64Url(toBytes(big));

export function generateRsaKeyPair(bits = 2048) {
  const { publicKey, privateKey } = forge.pki.rsa.generateKeyPair({ bits, e: 0x10001 });
  return {
    bits,
    publicPem: forge.pki.publicKeyToPem(publicKey),
    privatePem: forge.pki.privateKeyToPem(privateKey),
    publicJwk: {
      kty: 'RSA',
      n: b64(publicKey.n),
      e: b64(publicKey.e),
      alg: 'RS256',
      ext: true,
    },
    privateJwk: {
      kty: 'RSA',
      n: b64(privateKey.n),
      e: b64(privateKey.e),
      d: b64(privateKey.d),
      p: b64(privateKey.p),
      q: b64(privateKey.q),
      dp: b64(privateKey.dP),
      dq: b64(privateKey.dQ),
      qi: b64(privateKey.qInv),
      alg: 'RS256',
      ext: true,
    },
  };
}
