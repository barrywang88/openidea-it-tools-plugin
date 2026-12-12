// Formatting and format conversion: JSON, YAML, TOML, XML, SQL and CSV.

import { dump, load } from 'js-yaml';
import Papa from 'papaparse';
import { parse as parseToml, stringify as stringifyToml } from 'smol-toml';
import { format as formatSql, supportedDialects } from 'sql-formatter';
import xmlFormatter from 'xml-formatter';

const formatXml = xmlFormatter;

const YAML_OPTIONS = { noRefs: true, lineWidth: 120 };

export function prettifyJson(text, indent = 2) {
  return JSON.stringify(JSON.parse(text), null, indent);
}

export function minifyJson(text) {
  return JSON.stringify(JSON.parse(text));
}

export function sortJson(text, indent = 2) {
  const sortValue = (value) => {
    if (Array.isArray(value)) return value.map(sortValue);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortValue(value[key])]));
    }
    return value;
  };
  return JSON.stringify(sortValue(JSON.parse(text)), null, indent);
}

export function formatXmlText(text, { indentation = '  ', collapseContent = false } = {}) {
  return formatXml(text, { indentation, collapseContent, lineSeparator: '\n' });
}

export function formatSqlText(text, { language = 'sql', tabWidth = 2, keywordCase = 'upper' } = {}) {
  return formatSql(text, { language, tabWidth, keywordCase });
}

export const SQL_DIALECTS = supportedDialects;

export function yamlPrettify(text) {
  return dump(load(text), YAML_OPTIONS);
}

export function yamlToJson(text, indent = 2) {
  return JSON.stringify(load(text), null, indent);
}

export function jsonToYaml(text) {
  return dump(JSON.parse(text), YAML_OPTIONS);
}

export function tomlToJson(text, indent = 2) {
  return JSON.stringify(parseToml(text), null, indent);
}

export function jsonToToml(text) {
  const value = JSON.parse(text);
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('TOML 的顶层必须是键值对对象');
  }
  return stringifyToml(value);
}

export function tomlToYaml(text) {
  return dump(parseToml(text), YAML_OPTIONS);
}

export function yamlToToml(text) {
  const value = load(text);
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('TOML 的顶层必须是键值对对象');
  }
  return stringifyToml(value);
}

function flatten(value, prefix = '', out = {}) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    out[prefix || 'value'] = Array.isArray(value) ? JSON.stringify(value) : value;
    return out;
  }
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child !== null && typeof child === 'object' && !Array.isArray(child)) flatten(child, path, out);
    else out[path] = Array.isArray(child) ? JSON.stringify(child) : child;
  }
  return out;
}

export function jsonToCsv(text) {
  const data = JSON.parse(text);
  const rows = Array.isArray(data) ? data : [data];
  if (!rows.length) throw new Error('JSON 中没有数据');
  if (rows.every((row) => Array.isArray(row))) return Papa.unparse(rows);
  return Papa.unparse(rows.map((row) => (row && typeof row === 'object' ? flatten(row) : { value: row })));
}

export function parseJsonOrThrow(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`JSON 解析失败：${error.message}`);
  }
}
