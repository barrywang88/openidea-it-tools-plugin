# IT Tools for OpenIDEA

A handy toolbox of 77 developer utilities — JSON/YAML/SQL formatting, hashing, encoding, JWT, TOTP, IP/subnet math, QR codes and more — running entirely offline inside your IDE.

It ports [it-tools](https://it-tools.tech) into a single OpenIDEA tool window: a sidebar with categories and search on the left, the selected tool on the right, with a 中/EN toggle in the header.

The plugin is a **pure web view** (`web/index.html` + `web/app.js` + `web/app.css`) with no wasm component. Every computation happens locally inside the plugin's sandboxed page — nothing is sent anywhere, nothing is persisted.

## Tools

| Category | Tools |
| --- | --- |
| Crypto (13) | hash text, HMAC generator, encrypt/decrypt text (AES / TripleDES / Rabbit / RC4), bcrypt, RSA key pair generator, BIP39 mnemonic, OTP code generator (TOTP/HOTP), password strength analyser, token generator, UUID generator (v1/v3/v4/v5/nil), ULID generator, basic auth generator, JWT parser |
| Converter (16) | integer base converter, Base64 string/file converter, case converter, color converter, date-time converter, roman numeral converter, temperature converter, text to binary, text to NATO alphabet, text to Unicode, escape HTML entities, slugify, string obfuscator, list converter, URL encoder/decoder |
| Web (10) | URL parser, user agent parser, open graph meta generator, HTTP status codes, mime types, keycode info, HTML WYSIWYG editor, Outlook safelink decoder, emoji picker, device information |
| Images and videos (4) | QR code generator, Wi-Fi QR code generator, SVG placeholder generator, ASCII art text generator (31 bundled figlet fonts) |
| Development (12) | JSON prettify / minify / diff, XML formatter, YAML prettify, SQL prettify (several dialects), crontab generator, chmod calculator, docker run → docker-compose, git cheatsheet, benchmark builder, text diff |
| Data (7) | JSON ↔ YAML, JSON ↔ TOML, TOML ↔ YAML, JSON → CSV |
| Network (8) | IPv4 address converter, IPv4 subnet calculator, IPv4 range expander, IPv6 ULA generator, MAC address generator, random port generator, IBAN validator/parser, phone number parser and formatter |
| Math (3) | math evaluator, percentage calculator, ETA calculator |
| Measurement (1) | chronometer |
| Text (3) | text statistics, lorem ipsum generator, numeronym generator |

### Not included

Of the 83 pages on the original site, 6 are not implemented:

- `camera-recorder`, `mac-address-lookup`, `pdf-signature-checker` — a plugin page is a sandboxed frame: no camera, no network, no PDF parsing.
- `about`, `c-lib` — pages of the site itself, not tools.

## Install

Install `io.github.barrywang.ittools-<version>.oiplugin` from **Settings › Plugins › Install from file**, then open the **IT Tools** tool window on the right.

## Capabilities

The plugin declares exactly one capability:

- `clipboard` (required, medium risk) — every tool has a copy button, and some tools (hash text, token generator, encrypt) exist only to hand a value to the clipboard. The web view reads and writes the clipboard only when you press copy, and runs no other privileged operation.

No `network:`, `process:`, `fileSystem:` or any other capability is requested, and there is no wasm component or `postMessage` channel to plugin code.

The only host API the page calls beyond the clipboard is `openidea.openFile` — the IDE's own open dialog, used by the Base64 file converter when you click "Pick a file with the IDE dialog". It is user-initiated, returns just the chosen file's name and bytes to the page, needs no declared capability, and falls back to a plain `<input type="file">` when the host does not provide it. The page never enumerates or writes files: the download path goes through the sandbox's own `<a download>` link.

## Build from source

```bash
npm ci                # esbuild + runtime libraries + jsdom
npm run build         # src/ → web/app.js, and verifies every tool in the metadata is implemented
npm test              # 28 tests: logic libraries, tool completeness, render + interaction smoke of all 77 tools
openidea-plugin check .
openidea-plugin pack . --key <publisher key> --publisher io
```

`web/app.js` in this repository is the esbuild output of `npm run build` — the only generated file that ships in the package. Everything else in `web/` and all of `src/`, `scripts/`, `tests/` are hand-written sources.

### Layout

```
plugin.toml             manifest: one web view + the clipboard capability
web/                    shipped assets: index.html / app.js (build output) / app.css
src/core/               DOM and widget helpers, registry, i18n, clipboard bridge
src/lib/                pure logic, unit-tested in Node
src/tools/              tool UIs, grouped by category
src/data/               static data: bilingual tool titles, HTTP status codes, emoji, git cheatsheet
tests/                  node --test
```

Adding a tool: register it in `src/tools/*.js` with `tool(id, category, icon, render)` and add an entry to `src/data/tools-meta.json`; `npm run build` fails if a metadata entry has no implementation.

## Known limitations

- Favourites last for the current session only: the sandboxed page has no storage.
- The benchmark builder needs `eval`; if the IDE sandbox forbids dynamic code it reports that it cannot compile.
- RSA key generation is pure JS: 2048 bits takes a few seconds of blocked UI.
- Tool UIs follow the 中/EN toggle in the header, but labels inside an already-open tool do not retranslate live.

## License

Apache-2.0 (see [LICENSE](LICENSE)).

Third-party:

- Tool list, titles/descriptions, HTTP status codes, emoji data and the git cheatsheet come from [it-tools](https://github.com/CorentinTh/it-tools) (MIT).
- `icon.svg` is the Noto Emoji toolbox (U+1F9F0) from [googlefonts/noto-emoji](https://github.com/googlefonts/noto-emoji) (Apache-2.0).
- Runtime libraries: crypto-js, js-yaml, smol-toml, bcryptjs, node-forge, mathjs, sql-formatter, qrcode-generator, diff, cron-parser, cronstrue, libphonenumber-js, ibantools, ua-parser-js, zxcvbn, @scure/bip39, papaparse, xml-formatter, figlet, mime-db.
