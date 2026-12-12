// `docker run …` -> docker-compose service definition.

import { dump } from 'js-yaml';

const VALUE_FLAGS = new Map([
  ['--name', 'container_name'],
  ['-p', 'ports'], ['--publish', 'ports'],
  ['-e', 'environment'], ['--env', 'environment'],
  ['-v', 'volumes'], ['--volume', 'volumes'],
  ['--mount', 'mounts'],
  ['--restart', 'restart'],
  ['--network', 'networks'], ['--net', 'networks'],
  ['-u', 'user'], ['--user', 'user'],
  ['-w', 'working_dir'], ['--workdir', 'working_dir'],
  ['--entrypoint', 'entrypoint'],
  ['--link', 'links'],
  ['--env-file', 'env_file'],
  ['-l', 'labels'], ['--label', 'labels'],
  ['--add-host', 'extra_hosts'],
  ['--cap-add', 'cap_add'],
  ['--cap-drop', 'cap_drop'],
  ['--dns', 'dns'],
  ['--log-driver', 'logging.driver'],
  ['--log-opt', 'logging.options'],
  ['-m', 'mem_limit'], ['--memory', 'mem_limit'],
  ['--cpus', 'cpus'],
  ['--shm-size', 'shm_size'],
  ['--health-cmd', 'healthcheck.test'],
  ['--health-interval', 'healthcheck.interval'],
  ['--expose', 'expose'],
  ['--device', 'devices'],
  ['--pid', 'pid'],
  ['--ipc', 'ipc'],
  ['--ulimit', 'ulimits'],
  ['--sysctl', 'sysctls'],
  ['--security-opt', 'security_opt'],
  ['--stop-signal', 'stop_signal'],
  ['--stop-timeout', 'stop_grace_period'],
  ['--platform', 'platform'],
  ['--runtime', 'runtime'],
  ['--hostname', 'hostname'], ['-h', 'hostname'],
  ['--domainname', 'domainname'],
  ['--mac-address', 'mac_address'],
  ['--ip', 'ipv4_address'],
  ['--network-alias', 'network_alias'],
  ['--volumes-from', 'volumes_from'],
  ['--tmpfs', 'tmpfs'],
  ['--gpus', 'gpus'],
  ['--pull', 'pull_policy'],
  ['--storage-opt', 'storage_opt'],
  ['--cgroup-parent', 'cgroup_parent'],
  ['--userns', 'userns_mode'],
]);

const BOOLEAN_FLAGS = new Map([
  ['-d', 'detach'], ['--detach', 'detach'],
  ['--rm', 'rm'],
  ['-i', 'interactive'], ['--interactive', 'interactive'],
  ['-t', 'tty'], ['--tty', 'tty'],
  ['-it', 'interactive+tty'], ['-ti', 'interactive+tty'],
  ['--privileged', 'privileged'],
  ['--init', 'init'],
  ['--read-only', 'read_only'],
  ['--no-healthcheck', 'no_healthcheck'],
  ['-P', 'publish_all'], ['--publish-all', 'publish_all'],
  ['-q', 'quiet'], ['--quiet', 'quiet'],
  ['--sig-proxy', 'sig_proxy'],
]);

export function tokenizeShell(command) {
  const tokens = [];
  let current = '';
  let has = false;
  let quote = null;
  const text = String(command).replace(/\\\r?\n/g, ' ');
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote) {
      if (char === quote) quote = null;
      else if (char === '\\' && quote === '"' && i + 1 < text.length) current += text[++i];
      else current += char;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      has = true;
      continue;
    }
    if (char === '\\' && i + 1 < text.length) {
      current += text[++i];
      has = true;
      continue;
    }
    if (/\s/.test(char)) {
      if (has || current) tokens.push(current);
      current = '';
      has = false;
      continue;
    }
    current += char;
    has = true;
  }
  if (has || current) tokens.push(current);
  return tokens;
}

function setPath(target, path, value) {
  const keys = path.split('.');
  let node = target;
  for (let i = 0; i < keys.length - 1; i++) {
    node[keys[i]] = node[keys[i]] || {};
    node = node[keys[i]];
  }
  const last = keys[keys.length - 1];
  const existing = node[last];
  if (existing === undefined) node[last] = value;
  else if (Array.isArray(existing)) existing.push(value);
  else node[last] = [existing, value];
}

export function dockerRunToCompose(command) {
  const tokens = tokenizeShell(command).filter((token) => token !== 'sudo');
  if (tokens[0] !== 'docker' || tokens[1] !== 'run') throw new Error('命令必须以 docker run 开头');
  const service = {};
  const warnings = [];
  const unknown = [];
  let image = null;
  let i = 2;
  for (; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === '--') continue;
    if (!token.startsWith('-')) break;

    let flag = token;
    let inlineValue = null;
    const eq = token.indexOf('=');
    if (eq > 0 && token.startsWith('--')) {
      flag = token.slice(0, eq);
      inlineValue = token.slice(eq + 1);
    }
    if (BOOLEAN_FLAGS.has(flag)) {
      setPath(service, BOOLEAN_FLAGS.get(flag), true);
      continue;
    }
    if (VALUE_FLAGS.has(flag)) {
      const value = inlineValue ?? tokens[++i];
      if (value === undefined) throw new Error(`选项 ${flag} 缺少参数`);
      setPath(service, VALUE_FLAGS.get(flag), value);
      continue;
    }
    // Short flags can be bundled, e.g. -it, -dp 8080:80.
    if (/^-[a-zA-Z]{2,}$/.test(flag)) {
      let handled = true;
      for (const char of flag.slice(1)) {
        const short = '-' + char;
        if (BOOLEAN_FLAGS.has(short)) setPath(service, BOOLEAN_FLAGS.get(short), true);
        else if (VALUE_FLAGS.has(short)) {
          const value = inlineValue ?? tokens[++i];
          if (value === undefined) throw new Error(`选项 ${short} 缺少参数`);
          setPath(service, VALUE_FLAGS.get(short), value);
        } else handled = false;
      }
      if (handled) continue;
    }
    unknown.push(token);
    if (inlineValue === null && i + 1 < tokens.length && !tokens[i + 1].startsWith('-')) i++;
  }
  image = tokens[i];
  if (!image) throw new Error('未找到镜像名称');
  const commandArgs = tokens.slice(i + 1);

  if (unknown.length) warnings.push(`compose 不支持的选项，已忽略：${unknown.join(' ')}`);
  if (service.detach) delete service.detach;
  if (service.rm) {
    delete service.rm;
    warnings.push('--rm 在 compose 中没有对应项，已忽略');
  }
  if (service.interactive || service.tty || service['interactive+tty']) {
    delete service.interactive;
    delete service.tty;
    delete service['interactive+tty'];
    service.stdin_open = true;
    service.tty = true;
  }
  if (service.quiet) delete service.quiet;
  if (service.sig_proxy) delete service.sig_proxy;
  if (service.publish_all) delete service.publish_all;
  if (service.no_healthcheck) {
    service.healthcheck = { disable: true };
    delete service.no_healthcheck;
  }
  if (service.mounts) {
    warnings.push('--mount 已原样保留为 x-mounts，请按需改写为 volumes 或 configs');
    service['x-mounts'] = service.mounts;
    delete service.mounts;
  }
  // Compose expects sequences for these keys even when the flag was given once.
  const listFields = [
    'ports', 'volumes', 'environment', 'labels', 'links', 'extra_hosts', 'cap_add', 'cap_drop', 'dns',
    'expose', 'devices', 'ulimits', 'sysctls', 'security_opt', 'tmpfs', 'volumes_from', 'network_alias',
    'env_file', 'networks',
  ];
  for (const field of listFields) {
    if (service[field] !== undefined && !Array.isArray(service[field])) service[field] = [service[field]];
  }
  if (Array.isArray(service.environment)) {
    const map = {};
    let allPairs = true;
    for (const entry of service.environment) {
      const eqIndex = entry.indexOf('=');
      if (eqIndex < 0) allPairs = false;
      else map[entry.slice(0, eqIndex)] = entry.slice(eqIndex + 1);
    }
    if (allPairs) service.environment = map;
  }
  if (commandArgs.length) service.command = commandArgs;


  const name = service.container_name || 'app';
  const compose = { services: { [name]: { image, ...service } } };
  return { compose: dump(compose, { noRefs: true, lineWidth: 160 }), warnings, serviceName: name };
}
