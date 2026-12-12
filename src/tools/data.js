// Data conversion tools: JSON <-> YAML <-> TOML and JSON -> CSV.

import { tool } from '../core/registry.js';
import { t } from '../core/i18n.js';
import { converter } from '../core/patterns.js';
import { jsonToCsv, jsonToToml, jsonToYaml, tomlToJson, tomlToYaml, yamlToJson, yamlToToml } from '../lib/format.js';

const JSON_SAMPLE = '{\n  "name": "demo",\n  "port": 8080,\n  "tags": ["a", "b"],\n  "nested": { "enabled": true }\n}';
const YAML_SAMPLE = 'name: demo\nport: 8080\ntags:\n  - a\n  - b\nnested:\n  enabled: true\n';
const TOML_SAMPLE = 'name = "demo"\nport = 8080\ntags = ["a", "b"]\n\n[nested]\nenabled = true\n';

tool('json-to-yaml-converter', 'data', '🔁', (root) => {
  converter(root, { from: 'JSON', to: 'YAML', convert: jsonToYaml, sample: JSON_SAMPLE });
});

tool('yaml-to-json-converter', 'data', '🔁', (root) => {
  converter(root, { from: 'YAML', to: 'JSON', convert: yamlToJson, sample: YAML_SAMPLE });
});

tool('json-to-toml', 'data', '🔁', (root) => {
  converter(root, { from: 'JSON', to: 'TOML', convert: jsonToToml, sample: JSON_SAMPLE });
});

tool('toml-to-json', 'data', '🔁', (root) => {
  converter(root, { from: 'TOML', to: 'JSON', convert: tomlToJson, sample: TOML_SAMPLE });
});

tool('toml-to-yaml', 'data', '🔁', (root) => {
  converter(root, { from: 'TOML', to: 'YAML', convert: tomlToYaml, sample: TOML_SAMPLE });
});

tool('yaml-to-toml', 'data', '🔁', (root) => {
  converter(root, { from: 'YAML', to: 'TOML', convert: yamlToToml, sample: YAML_SAMPLE });
});

tool('json-to-csv', 'data', '📊', (root) => {
  converter(root, {
    from: 'JSON（对象数组或单个对象）',
    to: 'CSV',
    convert: jsonToCsv,
    sample: '[\n  { "id": 1, "name": "demo", "tags": ["a"] },\n  { "id": 2, "name": "other", "tags": [] }\n]',
    note: '嵌套对象会展开为 a.b 形式的列，数组会序列化为 JSON 字符串。',
  });
});
