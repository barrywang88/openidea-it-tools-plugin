// Clipboard access. `navigator.clipboard` works in the web view once the plugin
// declares the `clipboard` capability; the execCommand path covers older hosts
// and the standalone preview.

import { h } from './dom.js';
import { toast } from './ui.js';
import { t } from './i18n.js';

export async function copy(text) {
  const value = String(text ?? '');
  let ok = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (!ok) ok = legacyCopy(value);
  toast(ok ? t('copied') : t('copyFailed'), ok ? 'info' : 'error');
  return ok;
}

function legacyCopy(value) {
  const area = h('textarea', { style: { position: 'fixed', top: '-1000px', opacity: '0' }, readOnly: true });
  area.value = value;
  document.body.append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}
