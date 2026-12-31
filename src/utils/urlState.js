// What a shared link remembers: the date, the selected body and any layers that differ from the defaults.
export const DEFAULT_LAYERS = { orbits: true, labels: true, trails: false, asteroids: true, kuiper: true, minor: true, probes: true };

export function parseState(hash) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const state = { date: null, body: null, layers: {} };

  const date = params.get('d');
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) state.date = parsed;
  }
  const body = params.get('b');
  if (body && /^[a-z0-9]{1,16}$/.test(body)) state.body = body;

  const rawLayers = hash.replace(/^#/, '').split('&').find((part) => part.startsWith('l='))?.slice(2) ?? '';
  for (const token of decodeURIComponent(rawLayers).split(',')) {
    const name = token.slice(1);
    if ((token[0] === '+' || token[0] === '-') && name in DEFAULT_LAYERS) state.layers[name] = token[0] === '+';
  }
  return state;
}

export function buildLink({ date, body, layers }) {
  const params = new URLSearchParams();
  params.set('d', date.toISOString().slice(0, 10));
  if (body) params.set('b', body);
  const changed = Object.keys(DEFAULT_LAYERS).filter((key) => layers[key] !== DEFAULT_LAYERS[key]);
  if (changed.length) params.set('l', changed.map((key) => `${layers[key] ? '+' : '-'}${key}`).join(','));
  return `${window.location.href.split('#')[0]}#${params.toString().replace(/%2C/g, ',').replace(/%2B/g, '+')}`;
}
