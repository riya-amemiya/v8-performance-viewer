export function readSettings(config, { locale = 'en', retries = 3 } = {}) {
  const timeout = config?.network?.timeout ?? 1000;
  const host = config?.network?.hosts?.[0]?.name ?? 'localhost';
  const theme = config?.ui?.theme?.toUpperCase?.() ?? 'LIGHT';
  const cache = { size: config?.cache?.size };
  cache.size ??= 64;
  return timeout + host.length + theme.length + cache.size + locale.length + retries;
}
