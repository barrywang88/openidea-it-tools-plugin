// The plugin sandbox has no Node `crypto`; browser bundles that still reach for it
// get the Web Crypto API instead.

const webcrypto = globalThis.crypto;

export const randomBytes = (size) => webcrypto.getRandomValues(new Uint8Array(size));
export const randomFillSync = (buffer) => webcrypto.getRandomValues(buffer);
export const webcryptoShim = webcrypto;

export default {
  ...webcrypto,
  randomBytes,
  randomFillSync,
  webcrypto,
};
