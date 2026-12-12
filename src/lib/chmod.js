// Unix permission bits: octal <-> symbolic <-> checkbox state.

export function emptyPerms() {
  return { u: [0, 0, 0], g: [0, 0, 0], o: [0, 0, 0], suid: false, sgid: false, sticky: false };
}

const tripleToDigit = (triple) => (triple[0] ? 4 : 0) + (triple[1] ? 2 : 0) + (triple[2] ? 1 : 0);
const digitToTriple = (digit) => [(digit >> 2) & 1, (digit >> 1) & 1, digit & 1];

export function permsToOctal(perms) {
  const special = (perms.suid ? 4 : 0) + (perms.sgid ? 2 : 0) + (perms.sticky ? 1 : 0);
  const digits = [tripleToDigit(perms.u), tripleToDigit(perms.g), tripleToDigit(perms.o)].join('');
  return (special ? String(special) : '') + digits;
}

export function permsToSymbolic(perms) {
  const group = (triple, special, specialChar) => {
    let out = (triple[0] ? 'r' : '-') + (triple[1] ? 'w' : '-');
    if (special) out += triple[2] ? specialChar.toLowerCase() : specialChar.toUpperCase();
    else out += triple[2] ? 'x' : '-';
    return out;
  };
  return group(perms.u, perms.suid, 's') + group(perms.g, perms.sgid, 's') + group(perms.o, perms.sticky, 't');
}

export function octalToPerms(text) {
  const clean = String(text).trim().replace(/^0o/i, '');
  if (!/^[0-7]{3,4}$/.test(clean)) throw new Error('八进制权限应为 3 或 4 位数字，例如 755 或 4755');
  const value = parseInt(clean, 8);
  const special = clean.length === 4 ? parseInt(clean[0], 8) : 0;
  return {
    u: digitToTriple((value >> 6) & 7),
    g: digitToTriple((value >> 3) & 7),
    o: digitToTriple(value & 7),
    suid: Boolean(special & 4),
    sgid: Boolean(special & 2),
    sticky: Boolean(special & 1),
  };
}

export function symbolicToPerms(text) {
  const value = String(text).trim();
  if (/^[0-7]{3,4}$/.test(value)) return octalToPerms(value);
  if (/^[rwxstST-]{9}$/.test(value)) {
    const read = (part, special, specialChar) => ({
      triple: [part[0] === 'r' ? 1 : 0, part[1] === 'w' ? 1 : 0, part[2] === 'x' || part[2].toLowerCase() === specialChar ? 1 : 0],
      special: part[2].toLowerCase() === specialChar,
    });
    const u = read(value.slice(0, 3), 's', 's');
    const g = read(value.slice(3, 6), 's', 's');
    const o = read(value.slice(6, 9), 't', 't');
    return { u: u.triple, g: g.triple, o: o.triple, suid: u.special, sgid: g.special, sticky: o.special };
  }
  if (/^[ugoa]*[+-=][rwxst]*$/.test(value) || value.includes(',')) {
    const perms = emptyPerms();
    for (const clause of value.split(',')) {
      const match = clause.trim().match(/^([ugoa]*)([+-=])([rwxst]*)$/);
      if (!match) throw new Error(`无法解析权限表达式：${clause}`);
      const [, who, op, what] = match;
      const targets = who === '' || who.includes('a') ? ['u', 'g', 'o'] : [...who];
      for (const target of targets) {
        const triple = [...perms[target]];
        if (op === '=') triple.fill(0);
        if (what.includes('r')) triple[0] = op === '-' ? 0 : 1;
        if (what.includes('w')) triple[1] = op === '-' ? 0 : 1;
        if (what.includes('x')) triple[2] = op === '-' ? 0 : 1;
        perms[target] = triple;
      }
      if (what.includes('s')) {
        if (targets.includes('u')) perms.suid = op !== '-';
        if (targets.includes('g')) perms.sgid = op !== '-';
      }
      if (what.includes('t') && targets.includes('o')) perms.sticky = op !== '-';
    }
    return perms;
  }
  throw new Error('支持 755、rwxr-xr-x 或 u=rwx,g=rx,o= 形式');
}
