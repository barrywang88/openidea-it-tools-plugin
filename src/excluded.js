// Tools that cannot work inside the plugin's sandboxed page (no camera, no network,
// no PDF parser) and are therefore left out of the plugin.
export const EXCLUDED = ['camera-recorder', 'mac-address-lookup', 'pdf-signature-checker'];
